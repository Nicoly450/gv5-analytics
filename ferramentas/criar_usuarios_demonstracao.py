"""Libera o acesso local dos usuários fictícios da base de demonstração.

Define uma única senha, escolhida na hora, para os usuários da planilha.
Funciona somente no banco gv5_demo em um servidor local. Acessos que já
existem são mantidos.

Execução, na raiz do projeto:
    python ferramentas/criar_usuarios_demonstracao.py
"""

import os
import sys

from getpass import getpass
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy import text  # noqa: E402

from backend.database import engine  # noqa: E402
from backend.seguranca import (  # noqa: E402
    gerar_hash_senha,
    validar_email,
    validar_senha
)


DOMINIO = "@demonstracao.example"
SERVIDORES_LOCAIS = {"localhost", "127.0.0.1"}


def main():

    if (
        engine.url.database != "gv5_demo"
        or engine.url.host not in SERVIDORES_LOCAIS
    ):
        sys.exit("Permitido somente no banco gv5_demo local. Nada foi alterado.")

    senha = os.getenv("GV5_SENHA_DEMONSTRACAO")

    if not senha:

        senha = getpass("Senha para os usuários de demonstração: ")

        if senha != getpass("Confirme a senha: "):
            sys.exit("As senhas não coincidem. Nada foi alterado.")

    try:
        validar_senha(senha)
    except ValueError as erro:
        sys.exit(str(erro))

    with engine.begin() as conexao:

        usuarios = conexao.execute(text("""
            SELECT u.id, u.nome, u.papel, u.email
            FROM usuarios u
            LEFT JOIN auth_credenciais c ON c.usuario_id = u.id
            WHERE u.ativo = 1
            AND c.usuario_id IS NULL
            ORDER BY u.id
        """)).mappings().all()

        liberados = [
            usuario
            for usuario in usuarios
            if (usuario["email"] or "").endswith(DOMINIO)
        ]

        for usuario in liberados:

            conexao.execute(
                text("""
                    INSERT INTO auth_credenciais
                    (usuario_id, email_login, senha_hash)
                    VALUES (:id, :email, :senha_hash)
                """),
                {
                    "id": usuario["id"],
                    "email": validar_email(usuario["email"]),
                    "senha_hash": gerar_hash_senha(senha)
                }
            )

    if not liberados:
        print("Todos os usuários de demonstração já têm acesso.")
        return

    print(f"{len(liberados)} acessos liberados:")

    for usuario in liberados:
        print(f"- {usuario['papel']}: {usuario['email']}")


if __name__ == "__main__":
    main()
