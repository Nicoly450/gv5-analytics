import time
from datetime import date

import pytest


def aprox(valor):
    return pytest.approx(float(valor or 0), abs=0.01)


def consultar(admin, rota, **parametros):

    resposta = admin.get(rota, params=parametros)

    assert resposta.status_code == 200, resposta.text

    return resposta.json()


# Indicadores da visão geral

def test_ct08_visao_geral(admin, sql):

    resumo = consultar(admin, "/api/dashboard/resumo")

    metricas = sql("""
        SELECT
            COALESCE(SUM(investimento), 0) AS investimento,
            COALESCE(SUM(impressoes), 0) AS impressoes,
            COALESCE(SUM(cliques), 0) AS cliques,
            COALESCE(SUM(conversoes), 0) AS conversoes
        FROM metricas_anuncios
    """)[0]

    assert resumo["investimento"] == aprox(
        metricas["investimento"]
    )

    assert resumo["impressoes"] == metricas["impressoes"]
    assert resumo["cliques"] == metricas["cliques"]
    assert resumo["conversoes"] == metricas["conversoes"]

    ctr = (
        metricas["cliques"] / metricas["impressoes"] * 100
        if metricas["impressoes"]
        else 0
    )

    assert resumo["ctr"] == aprox(ctr)

    recebido = sql("""
        SELECT COALESCE(SUM(total), 0) AS total
        FROM mensalidades
        WHERE status = 'pago'
    """)[0]["total"]

    assert resumo["receita_recebida"] == aprox(recebido)


# Indicadores de marketing

def test_ct21_ct22_marketing(admin, sql):

    painel = consultar(
        admin,
        "/api/marketing/painel",
        plataforma="Meta Ads"
    )

    metricas = sql("""
        SELECT
            COALESCE(SUM(m.investimento), 0) AS investimento,
            COALESCE(SUM(m.receita_gerada), 0) AS receita
        FROM metricas_anuncios m

        JOIN anuncios a
            ON a.id = m.anuncio_id

        JOIN campanhas c
            ON c.id = a.campanha_id

        WHERE c.plataforma = 'Meta Ads'
    """)[0]

    resumo = painel["resumo"]

    assert resumo["investimento"] == aprox(
        metricas["investimento"]
    )

    if metricas["investimento"]:

        roas = (
            metricas["receita"]
            / metricas["investimento"]
        )

        assert resumo["roas"] == aprox(roas)

    else:
        assert resumo["roas"] is None

    plataformas = {
        item["plataforma"]
        for item in painel["plataformas"]
    }

    assert plataformas == {"Meta Ads"}

    assert painel["campanhas"], "Nenhuma campanha encontrada."

    campanha_id = painel["campanhas"][0]["id"]

    detalhes = consultar(
        admin,
        f"/api/marketing/campanhas/{campanha_id}"
    )

    for campo in (
        "investimento",
        "cliques",
        "conversoes",
        "receita"
    ):

        total = sum(
            anuncio[campo]
            for anuncio in detalhes["anuncios"]
        )

        assert total == aprox(
            detalhes["resumo"][campo]
        )


# Indicadores financeiros

def test_ct23_financeiro_do_mes(admin, sql):

    painel = consultar(
        admin,
        "/api/financeiro/painel",
        inicio="2026-10",
        fim="2026-10"
    )

    resumo = painel["resumo"]

    faturamento = sql("""
        SELECT
            COALESCE(SUM(total), 0) AS total,

            COALESCE(SUM(
                CASE
                    WHEN status = 'atrasado'
                    OR (
                        status = 'pendente'
                        AND vencimento < CURRENT_DATE
                    )
                    THEN total
                    ELSE 0
                END
            ), 0) AS atrasado

        FROM mensalidades
        WHERE competencia = '2026-10'
    """)[0]

    despesas = sql("""
        SELECT COALESCE(SUM(valor), 0) AS total
        FROM despesas
        WHERE data_competencia >= '2026-10-01'
        AND data_competencia < '2026-11-01'
    """)[0]["total"]

    entradas = sql("""
        SELECT COALESCE(SUM(total), 0) AS total
        FROM mensalidades
        WHERE status = 'pago'
        AND pago_em >= '2026-10-01'
        AND pago_em < '2026-11-01'
    """)[0]["total"]

    saidas = sql("""
        SELECT COALESCE(SUM(valor), 0) AS total
        FROM despesas
        WHERE status = 'pago'
        AND pago_em >= '2026-10-01'
        AND pago_em < '2026-11-01'
    """)[0]["total"]

    assert resumo["resultado_competencia"] == aprox(
        faturamento["total"] - despesas
    )

    assert resumo["caixa_liquido"] == aprox(
        entradas - saidas
    )

    if faturamento["total"]:

        inadimplencia = round(
            float(
                faturamento["atrasado"]
                / faturamento["total"]
            ) * 100,
            2
        )

        assert resumo["inadimplencia"] == aprox(
            inadimplencia
        )

    else:
        assert resumo["inadimplencia"] is None


# Metas comerciais

def test_ct31_metas_de_vendas(admin, sql):

    metas = consultar(
        admin,
        "/api/estrategia/metas",
        mes="2026-10"
    )

    geral = next(
        (
            meta for meta in metas
            if meta["tipo_meta"] == "geral"
            and meta["periodicidade"] == "mensal"
        ),
        None
    )

    assert geral is not None, "Meta mensal não encontrada."

    ganhos = sql("""
        SELECT COUNT(*) AS quantidade
        FROM negocios n

        JOIN colunas c
            ON c.id = n.coluna_id

        WHERE c.quadro = 'Comercial'
        AND c.tipo = 'ganha'
        AND n.fechado_em >= '2026-10-01'
        AND n.fechado_em < '2026-11-01'
        AND n.fechado_em <= NOW()
    """)[0]["quantidade"]

    assert geral["realizado_vendas"] == ganhos


# Estagnação de oportunidades

def test_ct32_estagnacao(admin, sql):

    negocios = sql("""
        SELECT
            n.id,
            n.atualizado_em

        FROM negocios n

        JOIN colunas c
            ON c.id = n.coluna_id

        WHERE c.quadro = 'Comercial'
        AND c.tipo = 'aberta'

        ORDER BY n.id
        LIMIT 1
    """)

    assert negocios, "Nenhuma oportunidade aberta encontrada."

    negocio = negocios[0]

    def consultar_estagnados():

        dados = consultar(
            admin,
            "/api/estrategia/gargalos"
        )

        return dados["total_estagnados"]

    def alterar_data(dias):

        sql(
            """
            UPDATE negocios
            SET atualizado_em = CURRENT_DATE - INTERVAL :dias DAY
            WHERE id = :id
            """,
            dias=dias,
            id=negocio["id"]
        )

    try:

        alterar_data(7)
        com_sete_dias = consultar_estagnados()

        alterar_data(8)
        com_oito_dias = consultar_estagnados()

        assert com_oito_dias == com_sete_dias + 1

    finally:

        sql(
            """
            UPDATE negocios
            SET atualizado_em = :data
            WHERE id = :id
            """,
            data=negocio["atualizado_em"],
            id=negocio["id"]
        )


# Previsão de faturamento

def test_ct33_previsao(admin, sql):

    previsao = consultar(
        admin,
        "/api/estrategia/previsao"
    )

    hoje = date.today()

    meses = []

    for intervalo in (3, 2, 1):

        indice = (
            hoje.year * 12
            + hoje.month
            - 1
            - intervalo
        )

        ano, mes = divmod(indice, 12)

        meses.append(f"{ano:04d}-{mes + 1:02d}")

    valores = []

    for mes in meses:

        total = sql(
            """
            SELECT SUM(total) AS faturamento
            FROM mensalidades
            WHERE competencia = :mes
            """,
            mes=mes
        )[0]["faturamento"]

        valores.append(total)

    if None in valores:

        assert previsao["faturamento_previsto"] is None
        assert previsao["dados_suficientes"] is False

    else:

        media = sum(valores) / 3

        assert previsao["faturamento_previsto"] == aprox(media)
        assert previsao["dados_suficientes"] is True


# Desempenho das consultas

@pytest.mark.parametrize("rota", [
    "/api/dashboard/resumo",
    "/api/dashboard/faturamento-mensal",
    "/api/marketing/painel",
    "/api/financeiro/painel",
    "/api/tarefas/",
    "/api/tarefas/reunioes",
    "/api/estrategia/metas?mes=2026-12",
    "/api/estrategia/gargalos",
    "/api/comercial/negocios",
    "/api/clientes/",
    "/api/usuarios/"
])
def test_ct38_tempo_de_resposta(admin, rota):

    tempos = []

    for _ in range(8):

        inicio = time.perf_counter()

        resposta = admin.get(rota)

        duracao = time.perf_counter() - inicio

        assert resposta.status_code == 200

        tempos.append(duracao)

    maior_tempo = max(tempos)

    print(
        f"{rota}: maior tempo de resposta "
        f"{maior_tempo * 1000:.0f} ms"
    )

    assert maior_tempo <= 2