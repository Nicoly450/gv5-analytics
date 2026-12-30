"""Configuração da API para o ambiente de hospedagem.

Ativada somente com GV5_NUVEM=1. Sem essa variável, a aplicação
mantém o comportamento local.
"""

import os
import time
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from pymysql.err import OperationalError
from sqlalchemy import event
from sqlalchemy.pool import NullPool
from starlette.middleware.gzip import GZipMiddleware


NUVEM = os.getenv("GV5_NUVEM", "0") == "1"

PASTA_TELA = (
    Path(__file__).resolve().parent.parent / "frontend" / "dist"
)


# Verificação das variáveis obrigatórias

OBRIGATORIAS = (
    "GV5_DB_HOST",
    "GV5_DB_USER",
    "GV5_DB_PASSWORD",
    "GV5_DB_NAME",
    "GV5_ORIGENS"
)


def conferir_ambiente(ambiente=os.environ):
    """Impede a inicialização com uma configuração insegura."""

    problemas = [
        f"{nome} não definida"
        for nome in OBRIGATORIAS
        if not ambiente.get(nome, "").strip()
    ]

    if ambiente.get("GV5_DB_USER", "").strip().lower() == "root":
        problemas.append("GV5_DB_USER não pode ser root")

    if ambiente.get("GV5_COOKIE_SECURE") != "1":
        problemas.append("GV5_COOKIE_SECURE deve ser 1")

    origens = [
        origem.strip()
        for origem in ambiente.get("GV5_ORIGENS", "").split(",")
        if origem.strip()
    ]

    if any(
        not origem.startswith("https://") or origem.endswith("/")
        for origem in origens
    ):
        problemas.append(
            "GV5_ORIGENS deve conter endereços https, sem barra final"
        )

    if problemas:
        raise RuntimeError(
            "Configuração de hospedagem inválida: "
            + "; ".join(problemas)
        )


# Conexão com o banco de dados

# Sem conexões ociosas: elas impedem a suspensão automática.
# O deslocamento fixo dispensa as tabelas de fuso do MySQL.

OPCOES_BANCO = {
    "poolclass": NullPool,
    "connect_args": {
        "connect_timeout": 5,
        "init_command": "SET time_zone = '-03:00'"
    }
}

# Servidor inacessível ou conexão perdida durante a inicialização

CODIGOS_TEMPORARIOS = {2003, 2006, 2013}

ESPERA_BANCO = 40
INTERVALO_BANCO = 1


def ativar_reconexao(engine):
    """Aguarda o banco voltar da suspensão ao abrir uma conexão."""

    @event.listens_for(engine, "do_connect")
    def conectar(dialeto, _registro, argumentos, parametros):

        limite = time.monotonic() + ESPERA_BANCO

        while True:

            try:
                return dialeto.connect(*argumentos, **parametros)

            except OperationalError as erro:

                codigo = erro.args[0] if erro.args else None

                if (
                    codigo not in CODIGOS_TEMPORARIOS
                    or time.monotonic() >= limite
                ):
                    raise

                time.sleep(INTERVALO_BANCO)


# Identificação do visitante

def endereco_visitante(request: Request) -> str:
    """Na nuvem, o cliente direto é o proxy da hospedagem."""

    if NUVEM:

        endereco = request.headers.get("x-real-ip", "").strip()

        if endereco:
            return endereco

    return request.client.host if request.client else "desconhecida"


# Publicação da interface no mesmo endereço da API

CABECALHOS = {
    "Strict-Transport-Security": "max-age=31536000",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "same-origin"
}


def publicar_tela(app: FastAPI, pasta: Path = PASTA_TELA):

    app.add_middleware(
        GZipMiddleware,
        minimum_size=1000,
        compresslevel=6
    )

    @app.middleware("http")
    async def definir_cabecalhos(request: Request, call_next):

        resposta = await call_next(request)

        for nome, valor in CABECALHOS.items():
            resposta.headers[nome] = valor

        caminho = request.url.path

        if caminho.startswith("/api"):
            cache = "no-store"

        elif (
            caminho.startswith("/assets/")
            and resposta.status_code in (200, 304)
        ):
            # Os nomes dos arquivos mudam a cada build
            cache = "public, max-age=31536000, immutable"

        else:
            cache = "no-cache"

        resposta.headers["Cache-Control"] = cache

        return resposta

    # Montada por último: as rotas da API têm prioridade
    app.mount("/", StaticFiles(directory=pasta, html=True))
