"""Testes da configuração de hospedagem e da cópia para a nuvem."""

import os
import subprocess
import sys

import pytest

from fastapi import FastAPI
from fastapi.testclient import TestClient
from pymysql.err import OperationalError
from sqlalchemy import create_engine, text

from backend import nuvem
from backend.database import engine
from ferramentas import banco_nuvem


AMBIENTE = {
    "GV5_DB_HOST": "mysql.interno",
    "GV5_DB_USER": "gv5_app",
    "GV5_DB_PASSWORD": "valor-de-teste",
    "GV5_DB_NAME": "railway",
    "GV5_ORIGENS": "https://gv5.exemplo",
    "GV5_COOKIE_SECURE": "1"
}


# Configuração obrigatória

def test_ct71_configuracao_segura_e_exigida():

    nuvem.conferir_ambiente(AMBIENTE)

    invalidas = [
        {"GV5_DB_PASSWORD": ""},
        {"GV5_DB_USER": "root"},
        {"GV5_COOKIE_SECURE": "0"},
        {"GV5_ORIGENS": "http://gv5.exemplo"},
        {"GV5_ORIGENS": "https://gv5.exemplo/"}
    ]

    for alteracao in invalidas:

        with pytest.raises(RuntimeError) as erro:
            nuvem.conferir_ambiente({**AMBIENTE, **alteracao})

        assert AMBIENTE["GV5_DB_PASSWORD"] not in str(erro.value)


# Interface e API no mesmo endereço

def test_ct72_interface_e_api_no_mesmo_endereco(tmp_path):

    (tmp_path / "index.html").write_text("<p>tela</p>")
    (tmp_path / "assets").mkdir()
    (tmp_path / "assets" / "app.js").write_text("x" * 5000)

    app = FastAPI()

    @app.get("/api/exemplo")
    def exemplo():
        return {"ok": True}

    nuvem.publicar_tela(app, tmp_path)

    cliente = TestClient(app)

    tela = cliente.get("/")
    api = cliente.get("/api/exemplo")
    arquivo = cliente.get("/assets/app.js")

    assert "tela" in tela.text
    assert tela.headers["cache-control"] == "no-cache"
    assert tela.headers["x-frame-options"] == "DENY"
    assert "strict-transport-security" in tela.headers

    assert api.json() == {"ok": True}
    assert api.headers["cache-control"] == "no-store"

    assert arquivo.headers["content-encoding"] == "gzip"
    assert "immutable" in arquivo.headers["cache-control"]

    assert cliente.get("/api/inexistente").status_code == 404
    assert cliente.get("/../backend/main.py").status_code == 404

    ausente = cliente.get("/assets/ausente.js")

    assert ausente.status_code == 404
    assert "immutable" not in ausente.headers["cache-control"]


# Aplicação completa em modo de hospedagem

def test_ct73_aplicacao_em_modo_nuvem(tmp_path):

    (tmp_path / "index.html").write_text("tela")

    codigo = f"""
from pathlib import Path
from backend import nuvem
nuvem.publicar_tela.__defaults__ = (Path({str(tmp_path)!r}),)
from fastapi.testclient import TestClient
from sqlalchemy import text
from backend.database import engine
from backend.main import app
c = TestClient(app, base_url="https://gv5.exemplo")
assert c.get("/").text == "tela"
assert c.get("/api/health").status_code == 200
for rota in ("/docs", "/redoc", "/openapi.json"):
    assert c.get(rota).status_code == 404, rota
dados = {{"email": "ninguem@teste.local", "senha": "senha-qualquer-1"}}
r = c.post("/api/auth/login", json=dados)
assert r.status_code == 403
r = c.post("/api/auth/login", json=dados,
           headers={{"origin": "https://gv5.exemplo"}})
assert r.status_code == 401
with engine.connect() as conexao:
    fuso = conexao.execute(text(
        "SELECT TIMESTAMPDIFF(HOUR, UTC_TIMESTAMP(), NOW())"
    )).scalar_one()
assert fuso == -3
assert type(engine.pool).__name__ == "NullPool"
"""

    resultado = subprocess.run(
        [sys.executable, "-c", codigo],
        env={
            **os.environ,
            "GV5_NUVEM": "1",
            "GV5_DB_USER": "gv5",
            "GV5_COOKIE_SECURE": "1",
            "GV5_ORIGENS": "https://gv5.exemplo"
        },
        capture_output=True,
        text=True,
        timeout=60
    )

    assert resultado.returncode == 0, resultado.stderr


# Retorno do banco após a suspensão

def test_ct74_reconexao_apos_suspensao(monkeypatch):

    motor = create_engine(engine.url, **nuvem.OPCOES_BANCO)

    nuvem.ativar_reconexao(motor)
    monkeypatch.setattr(nuvem, "INTERVALO_BANCO", 0)

    conectar = motor.dialect.connect
    falhas = [2003, 2013]

    def instavel(*argumentos, **parametros):

        if falhas:
            raise OperationalError(falhas.pop(0), "suspenso")

        return conectar(*argumentos, **parametros)

    monkeypatch.setattr(motor.dialect, "connect", instavel)

    with motor.connect() as conexao:
        assert conexao.execute(text("SELECT 1")).scalar_one() == 1

    # Senha recusada não é repetida
    tentativas = []

    def recusado(*argumentos, **parametros):
        tentativas.append(1)
        raise OperationalError(1045, "acesso negado")

    monkeypatch.setattr(motor.dialect, "connect", recusado)

    with pytest.raises(Exception):
        motor.connect()

    assert len(tentativas) == 1


# Limite de tentativas por visitante

def test_ct75_endereco_do_visitante(monkeypatch):

    app = FastAPI()

    @app.get("/")
    def endereco(request: nuvem.Request):
        return nuvem.endereco_visitante(request)

    cliente = TestClient(app, headers={"x-real-ip": "203.0.113.7"})

    # Fora da nuvem, o cabeçalho pode ser forjado e é ignorado
    monkeypatch.setattr(nuvem, "NUVEM", False)
    assert cliente.get("/").json() == "testclient"

    monkeypatch.setattr(nuvem, "NUVEM", True)
    assert cliente.get("/").json() == "203.0.113.7"


# Cópia com nomes fictícios

EXPORTACAO = """-- MySQL dump
DROP TABLE IF EXISTS `usuarios`;
CREATE TABLE `usuarios` (
  `id` bigint NOT NULL
);
LOCK TABLES `usuarios` WRITE;
INSERT INTO `usuarios` VALUES (1,'Fulana Exemplo','SDR','f@x.example',1),(2,'Beltrano','Gestor',NULL,1);
UNLOCK TABLES;
CREATE TABLE `despesas` (
  `id` bigint NOT NULL,
  `descricao` text,
  `valor` decimal(20,6)
);
INSERT INTO `despesas` VALUES (1,'Salário - Fulana Exemplo (SDR)',10.50),(2,'Retirada; Beltrano',NULL),(3,'It\\'s, ok (x)',1);
CREATE TABLE `clientes` (
  `id` bigint NOT NULL,
  `contato_nome` text,
  `contato_whatsapp` text,
  KEY `ix_clientes` (`id`)
);
INSERT INTO `clientes` VALUES (1,'Aurora','5500912345678'),(2,'Sicrana Digitada',NULL),(3,NULL,NULL);
"""


def test_ct76_copia_com_nomes_ficticios():

    saida, totais = banco_nuvem.preparar(EXPORTACAO)

    texto = "\n".join(saida)

    assert totais == {"usuarios": 2, "despesas": 3, "clientes": 3}

    for nome in (
        "Fulana", "Exemplo", "Beltrano", "f@x.example", "Sicrana"
    ):
        assert nome not in texto

    # Salário sem nome nem cargo, com o valor preservado
    assert "(1,'Salário de colaborador',10.50)" in texto
    assert "(2,'Retirada; Ariel Campos',NULL)" in texto

    # Contato digitado no sistema recebe um nome da lista fictícia
    assert "(1,'Aurora','5500912345678')" in texto
    assert "(2,'Aurora',NULL),(3,NULL,NULL)" in texto

    assert "'It\\'s, ok (x)',1" in texto
    assert "DROP TABLE" not in texto

    # Um nome fictício igual a um original é descartado
    coincidente, _ = banco_nuvem.preparar(
        EXPORTACAO.replace("Beltrano", "Moura")
    )

    assert "Moura" not in "\n".join(coincidente)

    # Um nome parcial em texto livre impede a geração
    with pytest.raises(ValueError):
        banco_nuvem.preparar(
            EXPORTACAO.replace("Retirada; Beltrano", "Vale da Fulana")
        )


# Dados que impedem a geração da cópia

def test_ct78_copia_recusa_acessos_e_telefones_reais():

    acessos = (
        "INSERT INTO `auth_credenciais` VALUES (1,'a@b.example','hash');",
        "INSERT INTO `auth_sessoes` VALUES (1,1,'token');"
    )

    for comando in acessos:

        with pytest.raises(ValueError, match="dados de acesso"):
            banco_nuvem.preparar(EXPORTACAO + comando + "\n")

    with pytest.raises(ValueError, match="Telefone"):
        banco_nuvem.preparar(
            EXPORTACAO.replace("5500912345678", "5511912345678")
        )


# Proteção dos bancos locais

def test_ct77_importacao_recusa_bancos_locais(monkeypatch):

    remoto = {
        "banco": "railway",
        "versao": "9.4.0",
        "sistema": "Linux",
        "computador": "servidor-remoto",
        "bancos": ["railway", "mysql"]
    }

    conferir = banco_nuvem.problemas_destino

    assert conferir(13306, remoto) == []

    for porta in (3306, 3307, 33060):
        assert conferir(porta, remoto)

    for alteracao in (
        {"banco": "gv5_demo"},
        {"sistema": "Win64"},
        {"versao": "8.0.45"},
        {"bancos": ["railway", "gv5_analytics"]}
    ):
        assert conferir(13306, {**remoto, **alteracao}), alteracao

    # A porta local é recusada antes de pedir a senha
    def proibido(*_argumentos, **_parametros):
        pytest.fail("Não deveria pedir senha nem conectar.")

    monkeypatch.setenv("GV5_TUNEL_PORTA", "3306")
    monkeypatch.setattr(banco_nuvem, "getpass", proibido)
    monkeypatch.setattr(banco_nuvem.pymysql, "connect", proibido)

    with pytest.raises(SystemExit):
        banco_nuvem.conectar()
