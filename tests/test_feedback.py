"""Melhorias do feedback de 28/12/2026: WhatsApp e oportunidades paradas."""

import pytest
from fastapi import HTTPException

from backend.regras import normalizar_whatsapp
from tests.test_operacao import cadastrar, cnpj, dia


@pytest.mark.parametrize("digitado", [
    "11912345678", "(11) 91234-5678", "+55 (11) 91234-5678",
    "55 11 91234 5678", "11.91234.5678"])
def test_ct79_whatsapp_aceito(digitado):
    assert normalizar_whatsapp(digitado) == "5511912345678"


def test_ct79_whatsapp_fixo_ficticio_e_vazio():
    assert normalizar_whatsapp("(11) 3123-4567") == "551131234567"
    assert normalizar_whatsapp("5500944341081") == "5500944341081"
    assert normalizar_whatsapp("(55) 99123-4567") == "5555991234567"
    assert normalizar_whatsapp("  ") is None and normalizar_whatsapp(None) is None


@pytest.mark.parametrize("digitado", [
    "abc", "11 9123a-5678", "912345678", "1191234567", "119123456789",
    "(10) 91234-5678", "(11) 81234-5678", "٠١٢٣٤٥٦٧٨٩٠"])
def test_ct79_whatsapp_recusado(digitado):
    with pytest.raises(HTTPException) as erro:
        normalizar_whatsapp(digitado)
    assert erro.value.status_code == 400


def test_ct80_whatsapp_no_cadastro_e_na_edicao(admin, sql):
    antes = sql("SELECT COUNT(*) n FROM clientes")[0]["n"]
    assert cadastrar(admin, contato_whatsapp="telefone").status_code == 400
    assert sql("SELECT COUNT(*) n FROM clientes")[0]["n"] == antes

    numero = cnpj()
    novo = cadastrar(admin, cnpj=numero, contato_whatsapp="(11) 91234-5678")
    assert novo.status_code == 201
    cid = novo.json()["cliente_id"]
    gravado = lambda: sql(
        "SELECT contato_whatsapp w FROM clientes WHERE id = :c", c=cid)[0]["w"]
    assert gravado() == "5511912345678"

    # Um valor antigo fora do padrão não impede editar os outros campos
    sql("UPDATE clientes SET contato_whatsapp = 'antigo' WHERE id = :c", c=cid)
    editar = lambda w: admin.put(f"/api/clientes/{cid}", json={
        "empresa": "Empresa", "cnpj": numero, "inicio_em": dia(0),
        "contato_whatsapp": w}).status_code
    assert editar("antigo") == 200 and gravado() == "antigo"
    assert editar("outro") == 400 and gravado() == "antigo"
    assert editar("11 3123-4567") == 200 and gravado() == "551131234567"


def test_ct81_whatsapp_invalido_nao_fecha_negocio(admin, sql):
    negocio = sql("SELECT n.id FROM negocios n JOIN colunas c ON c.id = n.coluna_id "
                  "WHERE c.tipo = 'aberta' ORDER BY n.id LIMIT 1")[0]["id"]
    etapa = lambda: sql(
        "SELECT coluna_id c FROM negocios WHERE id = :n", n=negocio)[0]["c"]
    antes = etapa()
    r = admin.post(f"/api/comercial/negocios/{negocio}/fechar", json={
        "plano_id": 1, "contato_whatsapp": "sem número"})
    assert r.status_code == 400 and etapa() == antes


def test_ct82_paradas_iguais_ao_alerta(admin):
    negocios = admin.get("/api/comercial/negocios").json()
    gargalos = admin.get("/api/estrategia/gargalos").json()
    assert gargalos["limite_estagnacao_dias"] == 7
    assert sum(n["estagnado"] for n in negocios) == gargalos["total_estagnados"]


def test_ct83_tarefas_atrasadas_iguais_ao_alerta(admin):
    tarefas = admin.get("/api/tarefas/").json()
    equipe = admin.get("/api/tarefas/responsaveis").json()
    assert sum(t["situacao"] == "Atrasada" for t in tarefas) == sum(
        p["atrasadas"] for p in equipe)
