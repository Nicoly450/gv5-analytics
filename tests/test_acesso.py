import uuid

import pytest

SENHA = "senha-de-teste-123"


def novo(admin, papel="Designer"):
    email = f"{uuid.uuid4().hex}@teste.local"
    r = admin.post("/api/usuarios/", json={
        "nome": "Pessoa Teste", "email": email, "papel": papel, "senha": SENHA})
    assert r.status_code == 201, r.text
    return r.json()["usuario_id"], email


def login(cliente, email, senha=SENHA):
    return cliente.post("/api/auth/login", json={"email": email, "senha": senha})


def test_ct01_ct04_login_e_logout(admin, anonimo):
    _, email = novo(admin)
    r = login(anonimo, email.upper())
    assert r.status_code == 200 and r.json()["papel"] == "Designer"
    token = anonimo.cookies["gv5_sessao"]
    assert anonimo.get("/api/auth/me").status_code == 200
    assert anonimo.post("/api/auth/logout").status_code == 200
    anonimo.cookies.set("gv5_sessao", token)
    assert anonimo.get("/api/auth/me").status_code == 401


def test_ct02_login_invalido_tem_mensagem_generica(admin, anonimo):
    _, email = novo(admin)
    errada = login(anonimo, email, "outra-senha-qualquer")
    inexistente = login(anonimo, "ninguem@teste.local")
    assert errada.status_code == inexistente.status_code == 401
    assert errada.json() == inexistente.json()


def test_ct03_limite_de_tentativas(anonimo):
    respostas = [login(anonimo, "limite@teste.local").status_code for _ in range(9)]
    assert respostas == [401] * 8 + [429]


def test_ct48_login_correto_nao_acumula_tentativas(admin, anonimo):
    _, email = novo(admin)
    respostas = [login(anonimo, email).status_code for _ in range(10)]
    assert respostas == [200] * 10


PERMISSOES = {
    "/api/dashboard/resumo": set(),
    "/api/financeiro/painel": set(),
    "/api/estrategia/previsao": set(),
    "/api/clientes/": {"SDR", "Closer", "Gestor de delivery"},
    "/api/comercial/funil": {"SDR", "Closer"},
    "/api/marketing/filtros": {"Gestor de tráfego", "Social media"},
    "/api/tarefas/opcoes": {"SDR", "Closer", "Gestor de tráfego", "Social media",
                            "Designer", "Gestor de delivery"},
}


@pytest.mark.parametrize("papel", [
    "Administrador", "Gestor", "SDR", "Closer", "Gestor de tráfego",
    "Social media", "Designer", "Gestor de delivery"])
def test_ct05_ct06_permissoes(entrar, papel):
    cliente = entrar(papel)
    for rota, perfis in PERMISSOES.items():
        esperado = 200 if papel in perfis | {"Administrador", "Gestor"} else 403
        assert cliente.get(rota).status_code == esperado, rota
    for rota in ("/api/auth/acessos", "/api/usuarios/"):
        esperado = 200 if papel == "Administrador" else 403
        assert cliente.get(rota).status_code == esperado, rota


def test_sem_sessao(anonimo):
    for rota in [*PERMISSOES, "/api/usuarios/", "/api/auth/acessos"]:
        assert anonimo.get(rota).status_code == 401


def test_ct37_origem_nao_permitida(admin):
    r = admin.post("/api/tarefas/", json={}, headers={"origin": "http://site-falso.com"})
    assert r.status_code == 403


def test_ct07_ct40_validacoes_do_cadastro(admin):
    _, email = novo(admin)
    base = {"nome": "Pessoa", "email": "x@teste.local", "papel": "SDR", "senha": SENHA}
    enviar = lambda **k: admin.post("/api/usuarios/", json={**base, **k}).status_code
    assert enviar(senha="x" * 14) == 400
    assert enviar(email="sem-arroba") == 400
    assert enviar(email=email) == 409
    assert enviar(papel="Chefe") == 422


def test_ct41_redefinir_senha_derruba_sessao(admin, anonimo):
    uid, email = novo(admin)
    login(anonimo, email)
    r = admin.put(f"/api/usuarios/{uid}/acesso",
                  json={"email": email, "senha": "outra-senha-segura"})
    assert r.status_code == 200
    assert anonimo.get("/api/auth/me").status_code == 401
    assert login(anonimo, email).status_code == 401
    assert login(anonimo, email, "outra-senha-segura").status_code == 200


def test_ct42_desativar_bloqueia(admin, anonimo):
    uid, email = novo(admin)
    login(anonimo, email)
    dados = {"nome": "Pessoa Teste", "papel": "Designer", "ativo": False}
    assert admin.put(f"/api/usuarios/{uid}", json=dados).status_code == 200
    assert anonimo.get("/api/auth/me").status_code == 401
    assert login(anonimo, email).status_code == 401
    # Reativar não ressuscita a sessão antiga.
    admin.put(f"/api/usuarios/{uid}", json={**dados, "ativo": True})
    assert anonimo.get("/api/auth/me").status_code == 401


def test_ct43_admin_nao_se_tranca_para_fora(admin):
    rota = f"/api/usuarios/{admin.usuario_id}"
    for papel, ativo in (("Administrador", False), ("Gestor", True)):
        r = admin.put(rota, json={"nome": "Adm", "papel": papel, "ativo": ativo})
        assert r.status_code == 400
    assert admin.put("/api/usuarios/999999", json={
        "nome": "Xx", "papel": "SDR", "ativo": True}).status_code == 404


def test_alteracoes_ficam_na_auditoria(admin):
    uid, _ = novo(admin)
    eventos = [a["evento"] for a in admin.get("/api/auth/acessos").json()]
    assert f"usuario_criado:{uid}" in eventos


def test_ct58_verificacao_publica_da_api(anonimo):
    resposta = anonimo.get("/api/health")
    assert resposta.status_code == 200
    assert resposta.json() == {"api": "online", "banco_de_dados": "conectado"}
    assert anonimo.get("/health").status_code == 404
