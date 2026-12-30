import os
from getpass import getpass

from sqlalchemy import URL, create_engine, text

from backend.nuvem import (
    NUVEM,
    OPCOES_BANCO,
    ativar_reconexao,
    conferir_ambiente
)


if NUVEM:
    conferir_ambiente()


# Credenciais do banco de dados
senha = os.getenv("GV5_DB_PASSWORD") or getpass(
    "Digite sua senha do MySQL: "
)


# Configuração da conexão
url = URL.create(
    drivername="mysql+pymysql",
    username=os.getenv("GV5_DB_USER", "gv5"),
    password=senha,
    host=os.getenv("GV5_DB_HOST", "localhost"),
    port=int(os.getenv("GV5_DB_PORT", "3306")),
    database=os.getenv("GV5_DB_NAME", "gv5_analytics")
)

if NUVEM:
    engine = create_engine(url, **OPCOES_BANCO)
    ativar_reconexao(engine)
else:
    engine = create_engine(url, pool_pre_ping=True)


# Geração automática de identificadores
def proximo_id(conexao, tabela):

    resultado = conexao.execute(
        text("""
            UPDATE controle_ids
            SET ultimo_id = ultimo_id + 1
            WHERE tabela = :tabela
        """),
        {"tabela": tabela}
    )

    if resultado.rowcount != 1:
        raise ValueError(f"Tabela sem controle de ID: {tabela}")

    return conexao.execute(
        text("""
            SELECT ultimo_id
            FROM controle_ids
            WHERE tabela = :tabela
        """),
        {"tabela": tabela}
    ).scalar_one()