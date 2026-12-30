from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, SecretStr
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from backend.database import engine, proximo_id
from backend.routers.auth import exigir_administrador, registrar_acesso
from backend.seguranca import gerar_hash_senha, validar_email, validar_senha


router = APIRouter(
    prefix="/api/usuarios",
    tags=["Usuários"]
)


Perfil = Literal[
    "Administrador",
    "Gestor",
    "SDR",
    "Closer",
    "Gestor de tráfego",
    "Social media",
    "Designer",
    "Gestor de delivery"
]


class NovoUsuario(BaseModel):
    nome: str = Field(min_length=2, max_length=150)
    email: str
    papel: Perfil
    senha: SecretStr


class EdicaoUsuario(BaseModel):
    nome: str = Field(min_length=2, max_length=150)
    papel: Perfil
    ativo: bool


class NovoAcesso(BaseModel):
    email: str
    senha: SecretStr


# Validações comuns

def conferir_nome(nome):

    nome = nome.strip()

    if len(nome) < 2:
        raise HTTPException(400, "Informe o nome do usuário.")

    return nome


def conferir_credencial(email, senha):

    try:
        return validar_email(email), validar_senha(
            senha.get_secret_value()
        )
    except ValueError as erro:
        raise HTTPException(400, str(erro))


def conferir_email_livre(conexao, email, usuario_id=None):

    ocupado = conexao.execute(text("""
        SELECT id FROM usuarios
        WHERE LOWER(TRIM(email)) = :email
        AND (:id IS NULL OR id <> :id)

        UNION

        SELECT usuario_id FROM auth_credenciais
        WHERE email_login = :email
        AND (:id IS NULL OR usuario_id <> :id)
    """), {"email": email, "id": usuario_id}).first()

    if ocupado:
        raise HTTPException(409, "E-mail já utilizado por outro usuário.")


def localizar_usuario(conexao, usuario_id):

    usuario = conexao.execute(text("""
        SELECT id, papel, ativo
        FROM usuarios
        WHERE id = :id
        FOR UPDATE
    """), {"id": usuario_id}).mappings().first()

    if usuario is None:
        raise HTTPException(404, "Usuário não encontrado.")

    return usuario


def conferir_ultimo_administrador(conexao, usuario_id, papel, ativo):
    """Garante que sempre reste um administrador ativo com acesso.

    Trava as linhas dos administradores válidos: duas alterações ao mesmo
    tempo esperam uma pela outra, e a segunda já vê o resultado da primeira.
    """
    administradores = conexao.execute(text("""
        SELECT u.id
        FROM usuarios u
        JOIN auth_credenciais c ON c.usuario_id = u.id
        WHERE u.papel = 'Administrador'
        AND u.ativo = 1
        FOR UPDATE
    """)).scalars().all()

    deixa_de_ser = papel != "Administrador" or not ativo
    if (
        deixa_de_ser
        and usuario_id in administradores
        and len(administradores) == 1
    ):
        raise HTTPException(
            409,
            "É preciso manter pelo menos um administrador ativo com acesso."
        )


def encerrar_sessoes(conexao, usuario_id):

    conexao.execute(text("""
        UPDATE auth_sessoes
        SET revogada_em = UTC_TIMESTAMP()
        WHERE usuario_id = :id
        AND revogada_em IS NULL
    """), {"id": usuario_id})


# Listagem de usuários

@router.get("/")
def listar_usuarios():

    with engine.connect() as conexao:

        resultado = conexao.execute(text("""
            SELECT
                u.id,
                u.nome,
                u.papel,
                COALESCE(ac.email_login, u.email) AS email,
                u.ativo = 1 AS ativo,
                ac.usuario_id IS NOT NULL AS tem_acesso,
                (
                    SELECT MAX(a.data_hora)
                    FROM auth_acessos a
                    WHERE a.usuario_id = u.id
                    AND a.evento = 'login_sucesso'
                ) AS ultimo_acesso

            FROM usuarios u

            LEFT JOIN auth_credenciais ac
                ON ac.usuario_id = u.id

            ORDER BY u.nome
        """)).mappings().all()

    return [
        {
            **linha,
            "ativo": bool(linha["ativo"]),
            "tem_acesso": bool(linha["tem_acesso"])
        }
        for linha in resultado
    ]


# Cadastro de usuário com acesso

@router.post("/", status_code=201)
def cadastrar_usuario(
    dados: NovoUsuario,
    administrador: dict = Depends(exigir_administrador)
):

    nome = conferir_nome(dados.nome)
    email, senha = conferir_credencial(dados.email, dados.senha)
    senha_hash = gerar_hash_senha(senha)

    try:

        with engine.begin() as conexao:

            usuario_id = proximo_id(conexao, "usuarios")

            conferir_email_livre(conexao, email)

            conexao.execute(text("""
                INSERT INTO usuarios (id, nome, papel, email, ativo)
                VALUES (:id, :nome, :papel, :email, 1)
            """), {
                "id": usuario_id,
                "nome": nome,
                "papel": dados.papel,
                "email": email
            })

            conexao.execute(text("""
                INSERT INTO auth_credenciais
                (usuario_id, email_login, senha_hash)
                VALUES (:id, :email, :senha_hash)
            """), {
                "id": usuario_id,
                "email": email,
                "senha_hash": senha_hash
            })

            registrar_acesso(
                conexao,
                administrador["id"],
                f"usuario_criado:{usuario_id}"
            )

    except IntegrityError:
        raise HTTPException(409, "E-mail já utilizado por outro usuário.")

    return {
        "mensagem": "Usuário cadastrado com sucesso!",
        "usuario_id": usuario_id
    }


# Edição de nome, perfil e situação

@router.put("/{usuario_id}")
def editar_usuario(
    usuario_id: int,
    dados: EdicaoUsuario,
    administrador: dict = Depends(exigir_administrador)
):

    nome = conferir_nome(dados.nome)

    # O administrador não pode se trancar para fora do sistema.
    # Isso também garante que sempre reste um administrador ativo.
    if usuario_id == administrador["id"] and (
        not dados.ativo or dados.papel != "Administrador"
    ):
        raise HTTPException(
            400,
            "Você não pode desativar ou rebaixar a própria conta."
        )

    with engine.begin() as conexao:

        localizar_usuario(conexao, usuario_id)
        conferir_ultimo_administrador(
            conexao, usuario_id, dados.papel, dados.ativo
        )

        conexao.execute(text("""
            UPDATE usuarios
            SET nome = :nome, papel = :papel, ativo = :ativo
            WHERE id = :id
        """), {
            "id": usuario_id,
            "nome": nome,
            "papel": dados.papel,
            "ativo": int(dados.ativo)
        })

        if not dados.ativo:
            encerrar_sessoes(conexao, usuario_id)

        registrar_acesso(
            conexao,
            administrador["id"],
            f"usuario_alterado:{usuario_id}"
        )

    return {"mensagem": "Usuário atualizado com sucesso!"}


# Liberação de acesso ou redefinição de senha

@router.put("/{usuario_id}/acesso")
def definir_acesso(
    usuario_id: int,
    dados: NovoAcesso,
    administrador: dict = Depends(exigir_administrador)
):

    email, senha = conferir_credencial(dados.email, dados.senha)
    senha_hash = gerar_hash_senha(senha)

    try:

        with engine.begin() as conexao:

            localizar_usuario(conexao, usuario_id)
            conferir_email_livre(conexao, email, usuario_id)

            # Só a credencial desta pessoa pode mudar. Se o e-mail já for
            # de outra conta, o índice único recusa e a resposta é 409;
            # nunca há gravação por cima da credencial de outra pessoa.
            possui = conexao.execute(text("""
                SELECT usuario_id FROM auth_credenciais
                WHERE usuario_id = :id
                FOR UPDATE
            """), {"id": usuario_id}).first()

            conexao.execute(text(
                """
                UPDATE auth_credenciais
                SET email_login = :email, senha_hash = :senha_hash
                WHERE usuario_id = :id
                """ if possui else """
                INSERT INTO auth_credenciais
                (usuario_id, email_login, senha_hash)
                VALUES (:id, :email, :senha_hash)
                """
            ), {
                "id": usuario_id,
                "email": email,
                "senha_hash": senha_hash
            })

            conexao.execute(text("""
                UPDATE usuarios SET email = :email WHERE id = :id
            """), {"id": usuario_id, "email": email})

            # A senha nova derruba as sessões abertas com a antiga.
            encerrar_sessoes(conexao, usuario_id)

            registrar_acesso(
                conexao,
                administrador["id"],
                f"acesso_definido:{usuario_id}"
            )

    except IntegrityError:
        raise HTTPException(409, "E-mail já utilizado por outro usuário.")

    # Quem redefine a própria senha também sai: a tela avisa antes
    return {
        "mensagem": "Acesso definido com sucesso!",
        "sessao_encerrada": usuario_id == administrador["id"]
    }
