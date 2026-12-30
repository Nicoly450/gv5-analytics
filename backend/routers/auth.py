import os

from datetime import datetime, timedelta, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    Response
)

from pydantic import BaseModel, SecretStr
from sqlalchemy import text

from backend.database import engine
from backend.nuvem import endereco_visitante

from backend.seguranca import (
    gerar_hash_senha,
    verificar_senha,
    gerar_token,
    gerar_hash_token
)


router = APIRouter(
    prefix="/api/auth",
    tags=["Autenticação"]
)


COOKIE = "gv5_sessao"
DURACAO_SESSAO = 8 * 60 * 60

COOKIE_SEGURO = (
    os.getenv("GV5_COOKIE_SECURE", "0") == "1"
)

ORIGENS_PERMITIDAS = {
    origem.strip()
    for origem in os.getenv(
        "GV5_ORIGENS",
        "http://localhost:5173,"
        "http://127.0.0.1:5173,"
        "http://127.0.0.1:8000,"
        "http://localhost:8000"
    ).split(",")
    if origem.strip()
}

HASH_FICTICIO = gerar_hash_senha(gerar_token())


class Credenciais(BaseModel):

    email: str
    senha: SecretStr


# Proteção das operações de escrita

def validar_origem(request: Request):

    if request.method in {"GET", "HEAD", "OPTIONS"}:
        return

    origem = request.headers.get("origin")

    if origem not in ORIGENS_PERMITIDAS:

        raise HTTPException(
            status_code=403,
            detail="Origem da solicitação não permitida."
        )


# Limitação de tentativas

def limitar_tentativas(
    identificador: str,
    limite: int
):

    chave = gerar_hash_token(identificador)

    bloqueado = False

    with engine.begin() as conexao:

        conexao.execute(
            text("""
                INSERT INTO auth_limites (
                    chave,
                    janela_inicio,
                    tentativas
                )
                VALUES (
                    :chave,
                    UTC_TIMESTAMP(),
                    0
                )
                ON DUPLICATE KEY UPDATE
                    chave = chave
            """),
            {"chave": chave}
        )

        registro = conexao.execute(
            text("""
                SELECT
                    tentativas,
                    TIMESTAMPDIFF(
                        SECOND,
                        janela_inicio,
                        UTC_TIMESTAMP()
                    ) AS idade

                FROM auth_limites

                WHERE chave = :chave

                FOR UPDATE
            """),
            {"chave": chave}
        ).mappings().one()

        if registro["idade"] >= 900:

            conexao.execute(
                text("""
                    UPDATE auth_limites

                    SET janela_inicio = UTC_TIMESTAMP(),
                        tentativas = 1

                    WHERE chave = :chave
                """),
                {"chave": chave}
            )

        elif registro["tentativas"] >= limite:

            bloqueado = True

        else:

            conexao.execute(
                text("""
                    UPDATE auth_limites

                    SET tentativas = tentativas + 1

                    WHERE chave = :chave
                """),
                {"chave": chave}
            )

    if bloqueado:

        raise HTTPException(
            status_code=429,
            detail=(
                "Muitas tentativas. "
                "Aguarde alguns minutos."
            )
        )


# Registrar eventos de autenticação

def registrar_acesso(
    conexao,
    usuario_id,
    evento
):

    conexao.execute(
        text("""
            INSERT INTO auth_acessos (
                usuario_id,
                evento
            )
            VALUES (
                :usuario_id,
                :evento
            )
        """),
        {
            "usuario_id": usuario_id,
            "evento": evento
        }
    )


# Identificar usuário pela sessão

def usuario_atual(request: Request):

    validar_origem(request)

    token = request.cookies.get(COOKIE)

    if not token or len(token) != 43:

        raise HTTPException(
            status_code=401,
            detail="Autenticação necessária."
        )

    consulta = text("""
        SELECT
            u.id,
            u.nome,
            u.papel,
            ac.email_login AS email

        FROM auth_sessoes s

        JOIN usuarios u
            ON s.usuario_id = u.id

        JOIN auth_credenciais ac
            ON ac.usuario_id = u.id

        WHERE s.token_hash = :token_hash
        AND s.revogada_em IS NULL
        AND s.expira_em > UTC_TIMESTAMP()
        AND u.ativo = 1
    """)

    with engine.connect() as conexao:

        usuario = conexao.execute(
            consulta,
            {
                "token_hash": gerar_hash_token(token)
            }
        ).mappings().first()

    if not usuario:

        raise HTTPException(
            status_code=401,
            detail="Sessão inválida ou expirada."
        )

    return dict(usuario)


# Controle de permissões

def exigir_perfis(*perfis):

    def verificar(
        usuario: dict = Depends(usuario_atual)
    ):

        permitidos = {
            "Administrador",
            "Gestor",
            *perfis
        }

        if usuario["papel"] not in permitidos:

            raise HTTPException(
                status_code=403,
                detail="Você não possui permissão."
            )

        return usuario

    return verificar


# Acesso exclusivo do administrador

def exigir_administrador(
    usuario: dict = Depends(usuario_atual)
):

    if usuario["papel"] != "Administrador":

        raise HTTPException(
            status_code=403,
            detail="Acesso exclusivo do administrador."
        )

    return usuario


# Login

@router.post("/login")
def login(
    dados: Credenciais,
    request: Request,
    response: Response
):

    validar_origem(request)

    email = dados.email.strip().lower()
    senha = dados.senha.get_secret_value()

    origem = endereco_visitante(request)

    limitar_tentativas(
        f"origem:{origem}",
        50
    )

    if (
        len(email) > 254
        or len(senha) > 128
        or not email
        or not senha
    ):

        raise HTTPException(
            status_code=401,
            detail="E-mail ou senha inválidos."
        )

    limitar_tentativas(
        f"email:{email}",
        8
    )

    consulta = text("""
        SELECT
            u.id,
            u.nome,
            u.papel,
            u.ativo,
            ac.email_login AS email,
            ac.senha_hash

        FROM auth_credenciais ac

        JOIN usuarios u
            ON ac.usuario_id = u.id

        WHERE ac.email_login = :email
    """)

    with engine.connect() as conexao:

        usuario = conexao.execute(
            consulta,
            {"email": email}
        ).mappings().first()

    hash_verificacao = (
        usuario["senha_hash"]
        if usuario
        else HASH_FICTICIO
    )

    senha_valida = verificar_senha(
        senha,
        hash_verificacao
    )

    if (
        not usuario
        or not senha_valida
        or usuario["ativo"] != 1
    ):

        with engine.begin() as conexao:

            registrar_acesso(
                conexao,
                usuario["id"] if usuario else None,
                "login_falhou"
            )

        raise HTTPException(
            status_code=401,
            detail="E-mail ou senha inválidos."
        )

    token = gerar_token()

    expira_em = (
        datetime.now(timezone.utc)
        + timedelta(seconds=DURACAO_SESSAO)
    ).replace(tzinfo=None)

    with engine.begin() as conexao:

        conexao.execute(
            text("""
                INSERT INTO auth_sessoes (
                    usuario_id,
                    token_hash,
                    expira_em
                )
                VALUES (
                    :usuario_id,
                    :token_hash,
                    :expira_em
                )
            """),
            {
                "usuario_id": usuario["id"],
                "token_hash": gerar_hash_token(token),
                "expira_em": expira_em
            }
        )

        registrar_acesso(
            conexao,
            usuario["id"],
            "login_sucesso"
        )

        # Quem acerta a senha não acumula tentativas

        conexao.execute(
            text("""
                DELETE FROM auth_limites
                WHERE chave = :chave
            """),
            {"chave": gerar_hash_token(f"email:{email}")}
        )

    response.set_cookie(
        key=COOKIE,
        value=token,
        httponly=True,
        secure=COOKIE_SEGURO,
        samesite="strict",
        max_age=DURACAO_SESSAO,
        path="/api"
    )

    response.headers["Cache-Control"] = "no-store"

    return {
        "id": usuario["id"],
        "nome": usuario["nome"],
        "email": usuario["email"],
        "papel": usuario["papel"]
    }


# Consultar sessão atual

@router.get("/me")
def consultar_sessao(
    response: Response,
    usuario: dict = Depends(usuario_atual)
):

    response.headers["Cache-Control"] = "no-store"

    return usuario


# Logout

@router.post("/logout")
def logout(
    request: Request,
    response: Response
):

    validar_origem(request)

    token = request.cookies.get(COOKIE)

    if token and len(token) == 43:

        token_hash = gerar_hash_token(token)

        with engine.begin() as conexao:

            sessao = conexao.execute(
                text("""
                    SELECT usuario_id

                    FROM auth_sessoes

                    WHERE token_hash = :token_hash
                    AND revogada_em IS NULL

                    FOR UPDATE
                """),
                {"token_hash": token_hash}
            ).first()

            if sessao:

                conexao.execute(
                    text("""
                        UPDATE auth_sessoes

                        SET revogada_em = UTC_TIMESTAMP()

                        WHERE token_hash = :token_hash
                    """),
                    {"token_hash": token_hash}
                )

                registrar_acesso(
                    conexao,
                    sessao.usuario_id,
                    "logout"
                )

    response.delete_cookie(
        key=COOKIE,
        path="/api",
        httponly=True,
        secure=COOKIE_SEGURO,
        samesite="strict"
    )

    response.headers["Cache-Control"] = "no-store"

    return {
        "mensagem": "Sessão encerrada."
    }


# Auditoria de acessos

@router.get("/acessos")
def listar_acessos(
    usuario: dict = Depends(exigir_administrador)
):

    consulta = text("""
        SELECT
            a.id,
            u.nome AS usuario,
            u.papel,
            a.evento,
            a.data_hora

        FROM auth_acessos a

        LEFT JOIN usuarios u
            ON a.usuario_id = u.id

        ORDER BY a.data_hora DESC

        LIMIT 100
    """)

    with engine.connect() as conexao:

        resultado = conexao.execute(
            consulta
        ).mappings().all()

    return [dict(linha) for linha in resultado]