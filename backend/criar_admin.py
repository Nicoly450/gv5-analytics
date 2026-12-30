from getpass import getpass

from sqlalchemy import text
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from backend.database import engine, proximo_id
from backend.seguranca import (
    gerar_hash_senha,
    validar_email,
    validar_senha
)


def criar_admin():

    print("\n================================")
    print("GV5 ANALYTICS - CRIAR ADMIN")
    print("================================\n")

    nome = input("Seu nome: ").strip()

    email = input("E-mail de acesso: ")

    if not 2 <= len(nome) <= 150 or not nome.isprintable():
        print("Informe um nome com 2 a 150 caracteres.")
        return

    try:
        email = validar_email(email)
    except ValueError as erro:
        print(erro)
        return

    senha = getpass("Crie uma senha: ")

    confirmacao = getpass("Confirme a senha: ")

    try:
        validar_senha(senha)
    except ValueError as erro:
        print(erro)
        return

    if senha != confirmacao:
        print("As senhas não coincidem.")
        return

    senha_hash = gerar_hash_senha(senha)

    try:

        with engine.begin() as conexao:

            existente = conexao.execute(
                text("""
                    SELECT id
                    FROM usuarios
                    WHERE LOWER(TRIM(email)) = :email
                    UNION
                    SELECT usuario_id
                    FROM auth_credenciais
                    WHERE email_login = :email
                """),
                {"email": email}
            ).first()

            if existente:
                print("Este e-mail já é usado por outro usuário. "
                      "Use outro e-mail.")
                return

            ultimo_id = conexao.execute(
                text("""
                    SELECT COALESCE(MAX(id), 0)
                    FROM usuarios
                """)
            ).scalar_one()

            conexao.execute(
                text("""
                    INSERT INTO controle_ids (
                        tabela,
                        ultimo_id
                    )
                    VALUES (
                        'usuarios',
                        :ultimo_id
                    )
                    ON DUPLICATE KEY UPDATE
                        ultimo_id = GREATEST(
                            ultimo_id,
                            :ultimo_id
                        )
                """),
                {"ultimo_id": ultimo_id}
            )

            usuario_id = proximo_id(
                conexao,
                "usuarios"
            )

            conexao.execute(
                text("""
                    INSERT INTO usuarios (
                        id,
                        nome,
                        papel,
                        email,
                        ativo
                    )
                    VALUES (
                        :id,
                        :nome,
                        'Administrador',
                        :email,
                        1
                    )
                """),
                {
                    "id": usuario_id,
                    "nome": nome,
                    "email": email
                }
            )

            conexao.execute(
                text("""
                    INSERT INTO auth_credenciais (
                        usuario_id,
                        email_login,
                        senha_hash
                    )
                    VALUES (
                        :usuario_id,
                        :email,
                        :senha_hash
                    )
                """),
                {
                    "usuario_id": usuario_id,
                    "email": email,
                    "senha_hash": senha_hash
                }
            )

    except IntegrityError:

        print(
            "Não foi possível cadastrar: "
            "credencial ou identificador duplicado."
        )

        return

    except SQLAlchemyError:

        # Sem detalhes técnicos: podem conter dados da conexão
        print(
            "Não foi possível acessar o banco de dados. "
            "Confira se o MySQL está ligado e tente de novo."
        )

        return

    print("\nConta criada com sucesso!")
    print(f"Usuário: {nome}")
    print(f"Perfil: Administrador")
    print(f"ID: {usuario_id}")


if __name__ == "__main__":

    criar_admin()