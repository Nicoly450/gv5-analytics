"""Verifica a conexão com o MySQL e a existência de administradores ativos.

Códigos de retorno:
    0  Conexão realizada com sucesso
    10 Credenciais inválidas
    11 Servidor indisponível
    12 Banco inexistente ou acesso negado
    13 Tabela necessária à consulta não encontrada
    14 Dependência não instalada
    15 Erro não identificado
"""

import sys
from pathlib import Path


# Configuração do diretório raiz do projeto

sys.path.insert(
    0,
    str(Path(__file__).resolve().parent.parent)
)


# Importação das dependências

try:
    from sqlalchemy import text
    from sqlalchemy.exc import DBAPIError

    from backend.database import engine

except ImportError as erro:
    print(erro.name or "dependência")
    sys.exit(14)


# Mapeamento dos erros do MySQL

CODIGOS_MYSQL = {
    1045: 10,
    2003: 11,
    1049: 12,
    1044: 12,
    1146: 13,
}


# Verificação da conexão e dos administradores ativos

try:

    with engine.connect() as conexao:

        administradores = conexao.execute(text("""
            SELECT COUNT(*)
            FROM auth_credenciais c

            JOIN usuarios u
                ON u.id = c.usuario_id

            WHERE u.papel = 'Administrador'
            AND u.ativo = 1
        """)).scalar_one()

except DBAPIError as erro:

    codigo = (
        erro.orig.args[0]
        if erro.orig and erro.orig.args
        else None
    )

    print(codigo)
    sys.exit(CODIGOS_MYSQL.get(codigo, 15))

except Exception as erro:

    print(type(erro).__name__)
    sys.exit(15)


print(administradores)