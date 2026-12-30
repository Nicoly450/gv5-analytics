"""Teste de conexão com o MySQL.

Usa a mesma configuração do sistema (backend/database.py): o banco vem
de GV5_DB_NAME, o servidor de GV5_DB_HOST e GV5_DB_PORT. Mostra onde
conectou, sem alterar nada.
"""
import sys

from sqlalchemy import text
from sqlalchemy.exc import OperationalError

from backend.database import engine

try:
    with engine.connect() as conexao:
        banco, versao = conexao.execute(
            text("SELECT DATABASE(), VERSION()")
        ).one()
except OperationalError as erro:
    codigo = erro.orig.args[0] if erro.orig.args else None
    motivos = {
        1045: "usuário ou senha do MySQL incorretos.",
        1049: "o banco informado não existe.",
        2003: "o MySQL não está ligado ou a porta está errada.",
    }
    print("Falha na conexão:", motivos.get(codigo, f"erro {codigo}."))
    sys.exit(1)

print(f"Conexão realizada: banco {banco}, servidor "
      f"{engine.url.host}:{engine.url.port or 3306}, MySQL {versao}.")
