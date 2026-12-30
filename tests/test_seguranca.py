"""Testes de segurança, credenciais e permissões de acesso."""

import pytest

from fastapi import HTTPException
from sqlalchemy import text

from backend.database import engine
from backend.routers.usuarios import conferir_ultimo_administrador
from tests.test_acesso import SENHA, login, novo


# Proteção das credenciais dos usuários

def test_ct61_credencial_de_outra_pessoa_nao_e_sobrescrita(
    admin,
    anonimo
):

    _, email_a = novo(admin)
    usuario_b, _ = novo(admin)

    resposta = admin.put(
        f"/api/usuarios/{usuario_b}/acesso",
        json={
            "email": email_a,
            "senha": "senha-nova-qualquer"
        }
    )

    assert resposta.status_code == 409

    assert login(
        anonimo,
        email_a
    ).status_code == 200


# Proteção do último administrador ativo

def test_ct62_ultimo_administrador_ativo(admin):

    usuario_id, _ = novo(admin, "Administrador")

    with engine.connect() as conexao:

        transacao = conexao.begin()

        try:

            conexao.execute(
                text("""
                    UPDATE usuarios
                    SET ativo = 0
                    WHERE papel = 'Administrador'
                    AND id <> :id
                """),
                {"id": usuario_id}
            )

            alteracoes = [
                ("Gestor", True),
                ("Administrador", False)
            ]

            for papel, ativo in alteracoes:

                with pytest.raises(HTTPException) as erro:

                    conferir_ultimo_administrador(
                        conexao,
                        usuario_id,
                        papel,
                        ativo
                    )

                assert erro.value.status_code == 409

            conferir_ultimo_administrador(
                conexao,
                usuario_id,
                "Administrador",
                True
            )

        finally:

            transacao.rollback()

    resposta = admin.put(
        f"/api/usuarios/{usuario_id}",
        json={
            "nome": "Pessoa Teste",
            "papel": "Gestor",
            "ativo": True
        }
    )

    assert resposta.status_code == 200


# Permissões de acesso aos dados financeiros

@pytest.mark.parametrize("papel,ve", [
    ("Administrador", True),
    ("Gestor", True),
    ("SDR", False),
    ("Closer", False),
    ("Gestor de delivery", False)
])
def test_ct63_ficha_sem_financeiro(
    entrar,
    sql,
    papel,
    ve
):

    clientes = sql("""
        SELECT DISTINCT c.cliente_id
        FROM contratos c

        JOIN mensalidades m
            ON m.cliente_id = c.cliente_id

        ORDER BY c.cliente_id
        LIMIT 1
    """)

    assert clientes, "Nenhum cliente com dados financeiros."

    cliente_id = clientes[0]["cliente_id"]

    resposta = entrar(papel).get(
        f"/api/clientes/{cliente_id}"
    )

    assert resposta.status_code == 200

    dados = resposta.json()

    assert dados["financeiro_visivel"] is ve

    if ve:
        assert dados["contratos"]
        assert dados["mensalidades"]

    else:
        assert dados["contratos"] == []
        assert dados["mensalidades"] == []


# Validação de e-mail e senha

def test_ct64_validacoes_de_email_e_senha(admin):

    base = {
        "nome": "Pessoa",
        "email": "nova@teste.local",
        "papel": "SDR",
        "senha": SENHA
    }

    def enviar(**campos):

        resposta = admin.post(
            "/api/usuarios/",
            json={**base, **campos}
        )

        return resposta.status_code

    emails_invalidos = [
        "x@dominio",
        "x@.com",
        "x@dominio.",
        "x@dom..com"
    ]

    for email in emails_invalidos:
        assert enviar(email=email) == 400, email

    assert enviar(senha=" " * 20) == 400


# Encerramento da sessão após alteração da própria senha

def test_ct65_redefinir_a_propria_senha_informa_saida(
    entrar
):

    cliente = entrar("Administrador")

    usuario_id = cliente.usuario_id

    resposta = cliente.put(
        f"/api/usuarios/{usuario_id}/acesso",
        json={
            "email": f"u{usuario_id}@teste.local",
            "senha": "senha-propria-nova-123"
        }
    )

    assert resposta.status_code == 200

    assert resposta.json()["sessao_encerrada"] is True

    assert cliente.get("/api/auth/me").status_code == 401