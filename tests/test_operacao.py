import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta

import pytest

HOJE = date.today()


def dia(n):
    return (HOJE + timedelta(days=n)).isoformat()


def cnpj():
    return str(uuid.uuid4().int)[:14]


def cadastrar(admin, **k):
    return admin.post("/api/clientes/", json={"empresa": "Empresa Teste", "inicio_em": dia(0), "plano_id": 1, **k})


def test_ct10_ct11_ct12_cliente(admin, sql):
    numero = cnpj()
    r = cadastrar(admin, cnpj=numero)
    assert r.status_code == 201
    ficha = admin.get(f"/api/clientes/{r.json()['cliente_id']}").json()
    assert ficha["cliente"]["status"] == "ativo"
    antes = sql("SELECT COUNT(*) n FROM empresas")[0]["n"]
    assert cadastrar(admin, cnpj=numero).status_code == 409
    assert cadastrar(admin, cnpj="1234567890123").status_code == 400
    assert sql("SELECT COUNT(*) n FROM empresas")[0]["n"] == antes


def test_ct54_cliente_novo_entra_com_contrato(admin, sql):
    assert cadastrar(admin, plano_id=None).status_code == 400
    assert cadastrar(admin, plano_id=999999).status_code == 400
    novo = cadastrar(admin, cnpj=cnpj(), plano_id=2, dia_vencimento=15)
    assert novo.status_code == 201
    contrato = sql(
        "SELECT k.*, p.valor_fixo fixo_plano, p.percentual_variavel perc_plano "
        "FROM contratos k JOIN planos p ON p.id = k.plano_id "
        "WHERE k.cliente_id = :c", c=novo.json()["cliente_id"])
    assert len(contrato) == 1
    k = contrato[0]
    assert (k["status"], k["dia_vencimento"], k["plano_id"]) == ("ativo", 15, 2)
    assert k["valor_fixo"] == k["fixo_plano"]
    assert k["percentual_variavel"] == k["perc_plano"]
    assert admin.get("/api/clientes/planos").status_code == 200


def test_ct13_cnpj_de_outra_empresa(admin):
    ocupado = cnpj()
    cadastrar(admin, cnpj=ocupado)
    outro = cadastrar(admin, cnpj=cnpj()).json()["cliente_id"]
    r = admin.put(f"/api/clientes/{outro}", json={
        "empresa": "Empresa", "cnpj": ocupado, "inicio_em": dia(0)})
    assert r.status_code == 409


def test_ct14_gestor_atual_inativo(admin, sql):
    uid, outro = 900001, 900002
    for u in (uid, outro):
        sql("INSERT INTO usuarios (id, nome, papel, email, ativo) VALUES (:u, 'G', 'Gestor', :e, 1) "
            "ON DUPLICATE KEY UPDATE ativo = 1", u=u, e=f"{u}@teste.local")
    cid = cadastrar(admin, gestor_id=uid).json()["cliente_id"]
    sql("UPDATE usuarios SET ativo = 0 WHERE id IN (:a, :b)", a=uid, b=outro)
    dados = {"empresa": "Empresa", "cidade": "Santo André", "inicio_em": dia(0)}
    assert admin.put(f"/api/clientes/{cid}", json={**dados, "gestor_id": uid}).status_code == 200
    assert admin.put(f"/api/clientes/{cid}", json={**dados, "gestor_id": outro}).status_code == 400


def test_ct15_inexistentes(admin):
    assert admin.get("/api/clientes/99999999").status_code == 404
    assert admin.get("/api/marketing/campanhas/99999999").status_code == 404


def test_ct16_a_ct19_funil(entrar, sql):
    sdr = entrar("SDR")
    r = sdr.post("/api/comercial/negocios", json={"empresa_id": 1, "valor_mensal_proposto": 1500})
    assert r.status_code == 201 and r.json()["coluna_id"] == 1
    nid = r.json()["negocio_id"]
    mover = lambda **k: sdr.patch(f"/api/comercial/negocios/{nid}/etapa", json=k).status_code
    assert mover(coluna_id=2) == 200
    assert mover(coluna_id=7) == 400
    assert mover(coluna_id=6) == 400
    assert mover(coluna_id=6, motivo_perda="Preço") == 200
    assert mover(coluna_id=1) == 409
    historico = sql("SELECT usuario_id FROM negocio_movimentos WHERE negocio_id = :n", n=nid)
    assert [h["usuario_id"] for h in historico] == [sdr.usuario_id] * 3
    assert sql("SELECT fechado_em f FROM negocios WHERE id = :n", n=nid)[0]["f"] == HOJE


def test_ct20_periodos_invertidos(admin):
    assert admin.get("/api/marketing/painel?inicio=2026-05-02&fim=2026-05-01").status_code == 400
    assert admin.get("/api/financeiro/painel?inicio=2026-05&fim=2026-04").status_code == 400
    assert admin.get("/api/financeiro/painel?inicio=maio").status_code == 400


def despesa(admin, vencimento, valor=100):
    return admin.post("/api/financeiro/despesas", json={
        "categoria": "Teste", "descricao": "Despesa", "valor": valor, "tipo": "fixa",
        "data_competencia": dia(0), "vencimento": vencimento})


def test_ct24_ct26_despesa(admin):
    assert despesa(admin, dia(1), 0).status_code == 422
    did = despesa(admin, dia(-1)).json()["despesa_id"]
    lista = admin.get("/api/financeiro/painel").json()["despesas"]
    assert next(d for d in lista if d["id"] == did)["status"] == "atrasado"
    pagar = lambda d: admin.patch(f"/api/financeiro/despesas/{did}/pagamento",
                                  json={"data_pagamento": d}).status_code
    assert [pagar(dia(1)), pagar(dia(0)), pagar(dia(0))] == [400, 200, 409]


def test_ct25_ct44_mensalidade_vence_sozinha(admin, sql):
    m = sql("SELECT id, cliente_id, total FROM mensalidades WHERE status = 'pendente' AND vencimento >= CURRENT_DATE LIMIT 1")[0]
    antes = admin.get("/api/financeiro/painel").json()["resumo"]
    sql("UPDATE mensalidades SET vencimento = CURRENT_DATE - INTERVAL 1 DAY WHERE id = :i", i=m["id"])
    painel = admin.get("/api/financeiro/painel").json()
    depois = painel["resumo"]
    total = float(m["total"])
    assert depois["receitas_atrasadas"] == pytest.approx(antes["receitas_atrasadas"] + total)
    assert depois["a_receber"] == pytest.approx(antes["a_receber"])
    assert depois["inadimplencia"] > antes["inadimplencia"]
    assert next(x for x in painel["mensalidades"] if x["id"] == m["id"])["status"] == "atrasado"
    ficha = admin.get(f"/api/clientes/{m['cliente_id']}").json()["mensalidades"]
    assert next(x for x in ficha if x["id"] == m["id"])["status"] == "atrasado"
    mensal = admin.get("/api/dashboard/faturamento-mensal").json()
    assert sum(x["atrasado"] for x in mensal) == pytest.approx(depois["receitas_atrasadas"])
    receber = lambda: admin.patch(f"/api/financeiro/mensalidades/{m['id']}/pagamento", json={
        "data_pagamento": dia(0), "forma_pagamento": "Pix"}).status_code
    assert [receber(), receber()] == [200, 409]


def test_ct39_baixa_simultanea(admin):
    did = despesa(admin, dia(5)).json()["despesa_id"]
    pagar = lambda _: admin.patch(f"/api/financeiro/despesas/{did}/pagamento",
                                  json={"data_pagamento": dia(0)}).status_code
    with ThreadPoolExecutor(4) as grupo:
        assert sorted(grupo.map(pagar, range(4))) == [200, 409, 409, 409]


def test_ct27_ct28_tarefas(entrar, sql):
    pessoa = entrar("Designer")
    ativo = sql("SELECT id FROM clientes WHERE status = 'ativo' LIMIT 1")[0]["id"]
    cancelado = sql("SELECT id FROM clientes WHERE status = 'cancelado' LIMIT 1")[0]["id"]
    dados = {"titulo": "Arte", "cliente_id": ativo, "responsavel_id": pessoa.usuario_id,
             "area": "Conteúdo", "prioridade": "alta", "prazo": dia(3)}
    assert pessoa.post("/api/tarefas/", json={**dados, "cliente_id": cancelado}).status_code == 400
    tid = pessoa.post("/api/tarefas/", json=dados).json()["tarefa_id"]
    fim = lambda: sql("SELECT concluida_em c FROM tarefas WHERE id = :t", t=tid)[0]["c"]
    pessoa.patch(f"/api/tarefas/{tid}/etapa", json={"coluna_id": 11})
    assert fim() is not None
    pessoa.patch(f"/api/tarefas/{tid}/etapa", json={"coluna_id": 8})
    assert fim() is None
    autores = sql("SELECT usuario_id u FROM tarefa_movimentos WHERE tarefa_id = :t", t=tid)
    assert [a["u"] for a in autores] == [pessoa.usuario_id] * 3


def test_ct29_produtividade(admin):
    for p in admin.get("/api/tarefas/responsaveis").json():
        assert p["concluidas"] + p["abertas"] == p["total"]


def test_ct30_reuniao(admin, sql):
    ativo = sql("SELECT id FROM clientes WHERE status = 'ativo' LIMIT 1")[0]["id"]
    agendar = lambda h: admin.post("/api/tarefas/reunioes", json={
        "cliente_id": ativo, "responsavel_id": admin.usuario_id, "assunto": "Alinhamento",
        "data_hora": (datetime.now() + timedelta(hours=h)).isoformat()}).status_code
    assert [agendar(-24), agendar(24)] == [400, 201]


def test_ct55_registrar_reuniao(admin, sql):
    passada = sql("SELECT id FROM reunioes WHERE status = 'agendada' AND data_hora < NOW() ORDER BY id LIMIT 2")
    assert len(passada) == 2, "a cópia precisa de reuniões agendadas no passado"
    rota = lambda i: f"/api/tarefas/reunioes/{i}/situacao"
    assert admin.patch(rota(passada[0]["id"]), json={"status": "cancelada", "resultado": "x"}).status_code == 400
    assert admin.patch(rota(passada[0]["id"]), json={"status": "realizada", "resultado": " Avançou para proposta "}).status_code == 200
    r = sql("SELECT status, resultado FROM reunioes WHERE id = :i", i=passada[0]["id"])[0]
    assert (r["status"], r["resultado"]) == ("realizada", "Avançou para proposta")
    assert admin.patch(rota(passada[0]["id"]), json={"status": "cancelada"}).status_code == 409
    assert admin.patch(rota(passada[1]["id"]), json={"status": "nao_compareceu"}).status_code == 200
    assert admin.patch(rota(999999), json={"status": "cancelada"}).status_code == 404
    assert admin.patch(rota(passada[1]["id"]), json={"status": "remarcada"}).status_code == 422
    cliente = sql("SELECT id FROM clientes WHERE status = 'ativo' ORDER BY id LIMIT 1")[0]["id"]
    resp = sql("SELECT id FROM usuarios WHERE ativo = 1 ORDER BY id LIMIT 1")[0]["id"]
    futura = admin.post("/api/tarefas/reunioes", json={"cliente_id": cliente, "responsavel_id": resp,
        "assunto": "Teste futuro", "data_hora": (datetime.now() + timedelta(days=3)).replace(microsecond=0).isoformat()})
    assert futura.status_code == 201
    novo = futura.json()["reuniao_id"]
    assert admin.patch(rota(novo), json={"status": "realizada"}).status_code == 400
    assert admin.patch(rota(novo), json={"status": "cancelada"}).status_code == 200
