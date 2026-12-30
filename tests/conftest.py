"""Testes da API. Gravam no banco: usam somente a cópia descartável.

A cópia é criada por ferramentas/dev/copia_teste.py. Antes de qualquer
teste, conferimos as variáveis E o servidor de verdade: nome do banco,
porta informada pelo próprio MySQL e a tabela-marcador que só existe na
cópia. Assim, nem uma variável errada nem um redirecionamento de porta
levam os testes ao gv5_analytics ou ao gv5_demo.
"""
import os

import pytest

PROTEGIDOS = {"gv5_analytics", "gv5_demo"}
COMO_PREPARAR = (
    "Prepare a cópia com ferramentas/dev/copia_teste.py e defina "
    "GV5_TESTE=1, GV5_DB_HOST=127.0.0.1, GV5_DB_PORT=3307, "
    "GV5_DB_NAME=gv5_teste e GV5_DB_PASSWORD."
)


def recusar(motivo):
    pytest.exit(f"Testes bloqueados: {motivo}\n{COMO_PREPARAR}", returncode=2)


nome = os.getenv("GV5_DB_NAME", "")
if os.getenv("GV5_TESTE") != "1":
    recusar("GV5_TESTE=1 não foi definido.")
if os.getenv("GV5_DB_PORT", "3306") == "3306":
    recusar("a porta 3306 é a do servidor com os bancos preservados.")
if not nome.startswith("gv5_teste") or nome in PROTEGIDOS:
    recusar(f"o banco '{nome or 'padrão'}' não é uma cópia de teste.")
if not os.getenv("GV5_DB_PASSWORD"):
    recusar("GV5_DB_PASSWORD não foi definido.")

from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import text  # noqa: E402

from backend.database import engine  # noqa: E402
from backend.main import app  # noqa: E402
from backend.seguranca import gerar_hash_token, gerar_token  # noqa: E402

ORIGEM = {"origin": "http://localhost:5173"}


def conferir_servidor():
    """Pergunta ao próprio MySQL onde estamos conectados."""
    try:
        with engine.connect() as conexao:
            banco, porta = conexao.execute(
                text("SELECT DATABASE(), @@port")).one()
            marcador = conexao.execute(text(
                "SELECT COUNT(*) FROM information_schema.tables "
                "WHERE table_schema = DATABASE() "
                "AND table_name = 'copia_de_teste'")).scalar_one()
    except Exception as erro:  # noqa: BLE001 - qualquer falha bloqueia
        recusar(f"não foi possível conferir o servidor ({type(erro).__name__}).")
    if banco in PROTEGIDOS or not str(banco).startswith("gv5_teste"):
        recusar(f"o servidor respondeu com o banco '{banco}'.")
    if int(porta) == 3306:
        recusar("o servidor conectado usa a porta 3306.")
    if marcador != 1:
        recusar("falta a tabela-marcador copia_de_teste.")


conferir_servidor()


@pytest.fixture
def sql():
    def executar(consulta, **parametros):
        with engine.begin() as conexao:
            resultado = conexao.execute(text(consulta), parametros)
            return resultado.mappings().all() if resultado.returns_rows else None

    return executar


@pytest.fixture(autouse=True)
def limpar_limites(sql):
    sql("DELETE FROM auth_limites")


@pytest.fixture
def anonimo():
    return TestClient(app, headers=ORIGEM)


@pytest.fixture
def entrar(sql):
    """Abre uma sessão como o primeiro usuário ativo do perfil."""

    def abrir(papel):
        usuario = sql(
            "SELECT id FROM usuarios WHERE papel = :p AND ativo = 1 "
            "ORDER BY id LIMIT 1", p=papel)[0]["id"]
        sql("INSERT IGNORE INTO auth_credenciais (usuario_id, email_login, "
            "senha_hash) VALUES (:u, :e, 'x')", u=usuario, e=f"u{usuario}@teste.local")
        token = gerar_token()
        sql("INSERT INTO auth_sessoes (usuario_id, token_hash, expira_em) VALUES "
            "(:u, :t, UTC_TIMESTAMP() + INTERVAL 1 HOUR)",
            u=usuario, t=gerar_hash_token(token))
        cliente = TestClient(app, headers=ORIGEM, cookies={"gv5_sessao": token})
        cliente.usuario_id = usuario
        return cliente

    return abrir


@pytest.fixture
def admin(entrar):
    return entrar("Administrador")
