"""Integração vendas → cliente → contrato (RN-31, CT-66 a CT-70)."""

from concurrent.futures import ThreadPoolExecutor
from datetime import date

FECHAMENTO = {"plano_id": 1, "inicio_em": date.today().isoformat(),
              "dia_vencimento": 10}


def empresa_sem_cliente(sql):
    return sql("SELECT e.id FROM empresas e LEFT JOIN clientes c ON c.empresa_id = e.id "
               "WHERE c.id IS NULL ORDER BY e.id DESC LIMIT 1")[0]["id"]


def novo_negocio(cliente, empresa_id):
    r = cliente.post("/api/comercial/negocios", json={"empresa_id": empresa_id})
    assert r.status_code == 201, r.text
    return r.json()["negocio_id"]


def etapa(sql, nid):
    return sql("SELECT c.tipo FROM negocios n JOIN colunas c ON c.id = n.coluna_id "
               "WHERE n.id = :n", n=nid)[0]["tipo"]


def clientes_da_empresa(sql, empresa_id):
    return sql("SELECT id, negocio_id FROM clientes WHERE empresa_id = :e", e=empresa_id)


def test_ct66_fechamento_cria_cliente_e_contrato(entrar, sql):
    closer = entrar("Closer")
    empresa = empresa_sem_cliente(sql)
    nid = novo_negocio(closer, empresa)
    ganha = sql("SELECT id FROM colunas WHERE quadro = 'Comercial' AND tipo = 'ganha'")[0]["id"]

    # Arrastar direto para ganho não é mais aceito
    r = closer.patch(f"/api/comercial/negocios/{nid}/etapa", json={"coluna_id": ganha})
    assert r.status_code == 409
    assert etapa(sql, nid) == "aberta"

    r = closer.post(f"/api/comercial/negocios/{nid}/fechar",
                    json={**FECHAMENTO, "contato_nome": "Contato Teste"})
    assert r.status_code == 200, r.text
    assert r.json()["cliente_novo"] is True

    clientes = clientes_da_empresa(sql, empresa)
    assert len(clientes) == 1 and clientes[0]["negocio_id"] == nid
    contratos = sql("SELECT plano_id, valor_fixo, status FROM contratos WHERE cliente_id = :c",
                    c=clientes[0]["id"])
    assert len(contratos) == 1
    assert contratos[0]["plano_id"] == 1 and contratos[0]["status"] == "ativo"
    assert etapa(sql, nid) == "ganha"
    ultimo = sql("SELECT para_coluna_id, usuario_id FROM negocio_movimentos "
                 "WHERE negocio_id = :n ORDER BY id DESC LIMIT 1", n=nid)[0]
    assert ultimo == {"para_coluna_id": ganha, "usuario_id": closer.usuario_id}

    # Repetir o fechamento não duplica nada
    assert closer.post(f"/api/comercial/negocios/{nid}/fechar",
                       json=FECHAMENTO).status_code == 409
    assert len(clientes_da_empresa(sql, empresa)) == 1


def test_ct67_clique_duplo(entrar, sql):
    closer = entrar("Closer")
    empresa = empresa_sem_cliente(sql)
    nid = novo_negocio(closer, empresa)
    with ThreadPoolExecutor(2) as grupo:
        codigos = sorted(grupo.map(
            lambda _: closer.post(f"/api/comercial/negocios/{nid}/fechar",
                                  json=FECHAMENTO).status_code, range(2)))
    assert codigos == [200, 409]
    assert len(clientes_da_empresa(sql, empresa)) == 1


def test_ct68_empresa_que_ja_e_cliente_ativo(entrar, sql):
    closer = entrar("Closer")
    cliente = sql("SELECT id, empresa_id FROM clientes WHERE status = 'ativo' LIMIT 1")[0]
    contratos_antes = sql("SELECT COUNT(*) n FROM contratos WHERE cliente_id = :c",
                          c=cliente["id"])[0]["n"]
    nid = novo_negocio(closer, cliente["empresa_id"])
    r = closer.post(f"/api/comercial/negocios/{nid}/fechar", json=FECHAMENTO)
    assert r.status_code == 200 and r.json()["cliente_novo"] is False
    assert etapa(sql, nid) == "ganha"
    assert sql("SELECT COUNT(*) n FROM contratos WHERE cliente_id = :c",
               c=cliente["id"])[0]["n"] == contratos_antes
    assert len(clientes_da_empresa(sql, cliente["empresa_id"])) == 1


def test_ct69_empresa_com_cliente_cancelado(entrar, sql):
    closer = entrar("Closer")
    cliente = sql("SELECT empresa_id FROM clientes WHERE status <> 'ativo' LIMIT 1")[0]
    nid = novo_negocio(closer, cliente["empresa_id"])
    r = closer.post(f"/api/comercial/negocios/{nid}/fechar", json=FECHAMENTO)
    assert r.status_code == 409
    assert etapa(sql, nid) == "aberta"


def test_ct70_plano_invalido_desfaz_tudo(entrar, sql):
    closer = entrar("Closer")
    empresa = empresa_sem_cliente(sql)
    nid = novo_negocio(closer, empresa)
    r = closer.post(f"/api/comercial/negocios/{nid}/fechar",
                    json={**FECHAMENTO, "plano_id": 999999})
    assert r.status_code == 400
    assert etapa(sql, nid) == "aberta"
    assert clientes_da_empresa(sql, empresa) == []
