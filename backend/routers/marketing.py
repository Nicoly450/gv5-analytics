from datetime import date

from fastapi import APIRouter, HTTPException
from sqlalchemy import text

from backend.database import engine
from backend.regras import status_campanha


router = APIRouter(
    prefix="/api/marketing",
    tags=["Marketing"]
)


# Consultas do dashboard

@router.get("/funil")
def funil_conversao():

    consulta = text("""
        SELECT
            SUM(impressoes) AS impressoes,
            SUM(cliques) AS cliques,
            SUM(contatos_iniciados) AS contatos,
            SUM(conversoes) AS conversoes
        FROM metricas_anuncios
    """)

    with engine.connect() as conexao:
        resultado = conexao.execute(consulta).mappings().one()

    return dict(resultado)


@router.get("/plataformas")
def desempenho_plataformas():

    consulta = text("""
        SELECT
            c.plataforma,
            SUM(m.investimento) AS investimento,
            SUM(m.cliques) AS cliques,
            SUM(m.conversoes) AS conversoes,
            SUM(m.receita_gerada) AS receita,
            ROUND(
                SUM(m.receita_gerada) /
                NULLIF(SUM(m.investimento), 0), 2
            ) AS roas
        FROM metricas_anuncios m
        JOIN anuncios a ON m.anuncio_id = a.id
        JOIN campanhas c ON a.campanha_id = c.id
        GROUP BY c.plataforma
        ORDER BY conversoes DESC
    """)

    with engine.connect() as conexao:
        resultado = conexao.execute(consulta).mappings().all()

    return [dict(linha) for linha in resultado]


@router.get("/conteudos")
def desempenho_conteudos():

    consulta = text("""
        SELECT
            a.tema_conteudo AS tema,
            a.tipo_conteudo AS tipo,
            SUM(m.cliques) AS cliques,
            SUM(m.conversoes) AS conversoes
        FROM metricas_anuncios m
        JOIN anuncios a ON m.anuncio_id = a.id
        GROUP BY a.tema_conteudo, a.tipo_conteudo
        ORDER BY cliques DESC
        LIMIT 10
    """)

    with engine.connect() as conexao:
        resultado = conexao.execute(consulta).mappings().all()

    return [dict(linha) for linha in resultado]


# Cálculo das métricas de desempenho

def calcular_metricas(registro):

    dados = dict(registro)

    investimento = float(dados.get("investimento") or 0)
    receita = float(dados.get("receita") or 0)
    impressoes = float(dados.get("impressoes") or 0)
    cliques = float(dados.get("cliques") or 0)
    conversoes = float(dados.get("conversoes") or 0)

    dados["roas"] = (
        round(receita / investimento, 2)
        if investimento > 0 else None
    )

    dados["ctr"] = (
        round(cliques / impressoes * 100, 2)
        if impressoes > 0 else None
    )

    dados["cpc"] = (
        round(investimento / cliques, 2)
        if cliques > 0 else None
    )

    dados["cpa"] = (
        round(investimento / conversoes, 2)
        if conversoes > 0 else None
    )

    dados["cpm"] = (
        round(investimento / impressoes * 1000, 2)
        if impressoes > 0 else None
    )

    dados["taxa_conversao"] = (
        round(conversoes / cliques * 100, 2)
        if cliques > 0 else None
    )

    return dados


# Campos utilizados nas análises

METRICAS = """
    COALESCE(SUM(m.investimento), 0) AS investimento,
    COALESCE(SUM(m.receita_gerada), 0) AS receita,
    COALESCE(SUM(m.impressoes), 0) AS impressoes,
    COALESCE(SUM(m.cliques), 0) AS cliques,
    COALESCE(SUM(m.contatos_iniciados), 0) AS contatos,
    COALESCE(SUM(m.conversoes), 0) AS conversoes
"""


# Relacionamentos e filtros das consultas

BASE_MARKETING = """
    FROM campanhas c
    LEFT JOIN clientes cl
        ON cl.id = c.cliente_id
    LEFT JOIN empresas e
        ON e.id = cl.empresa_id
    LEFT JOIN anuncios a
        ON a.campanha_id = c.id
    LEFT JOIN metricas_anuncios m
        ON m.anuncio_id = a.id
        AND (:inicio IS NULL OR m.data_referencia >= :inicio)
        AND (:fim IS NULL OR m.data_referencia <= :fim)

    WHERE
        (:cliente_id IS NULL OR c.cliente_id = :cliente_id)
        AND (:plataforma IS NULL OR c.plataforma = :plataforma)
        AND (:campanha_id IS NULL OR c.id = :campanha_id)
"""


def validar_periodo(inicio, fim):

    if inicio and fim and inicio > fim:
        raise HTTPException(
            400,
            "A data inicial não pode ser maior que a final."
        )


def consultar_metricas(conexao, sql, parametros):

    resultado = conexao.execute(
        text(sql),
        parametros
    ).mappings().all()

    return [
        calcular_metricas(linha)
        for linha in resultado
    ]


# Filtros disponíveis

@router.get("/filtros")
def filtros_marketing():

    with engine.connect() as conexao:

        clientes = conexao.execute(text("""
            SELECT DISTINCT
                cl.id,
                e.nome AS empresa
            FROM campanhas c
            JOIN clientes cl ON cl.id = c.cliente_id
            JOIN empresas e ON e.id = cl.empresa_id
            ORDER BY empresa
        """)).mappings().all()

        plataformas = conexao.execute(text("""
            SELECT DISTINCT plataforma
            FROM campanhas
            WHERE plataforma IS NOT NULL
            ORDER BY plataforma
        """)).scalars().all()

        periodo = conexao.execute(text("""
            SELECT
                MIN(data_referencia) AS inicio,
                MAX(data_referencia) AS fim
            FROM metricas_anuncios
        """)).mappings().one()

    return {
        "clientes": [dict(linha) for linha in clientes],
        "plataformas": list(plataformas),
        "periodo": dict(periodo)
    }


# Painel de inteligência de marketing

@router.get("/painel")
def painel_marketing(
    inicio: date | None = None,
    fim: date | None = None,
    cliente_id: int | None = None,
    plataforma: str | None = None
):

    validar_periodo(inicio, fim)

    parametros = {
        "inicio": inicio,
        "fim": fim,
        "cliente_id": cliente_id,
        "plataforma": plataforma,
        "campanha_id": None
    }

    with engine.connect() as conexao:

        # Indicadores gerais
        resumo = consultar_metricas(
            conexao,
            f"SELECT {METRICAS} {BASE_MARKETING}",
            parametros
        )[0]

        # Evolução diária
        diaria = consultar_metricas(
            conexao,
            f"""
                SELECT
                    m.data_referencia AS data,
                    {METRICAS}
                {BASE_MARKETING}
                AND m.data_referencia IS NOT NULL
                GROUP BY m.data_referencia
                ORDER BY m.data_referencia
            """,
            parametros
        )

        # Evolução mensal
        mensal = consultar_metricas(
            conexao,
            f"""
                SELECT
                    DATE_FORMAT(
                        m.data_referencia, '%Y-%m'
                    ) AS mes,
                    {METRICAS}
                {BASE_MARKETING}
                AND m.data_referencia IS NOT NULL
                GROUP BY mes
                ORDER BY mes
            """,
            parametros
        )

        # Comparação entre plataformas
        plataformas = consultar_metricas(
            conexao,
            f"""
                SELECT
                    c.plataforma,
                    {METRICAS}
                {BASE_MARKETING}
                GROUP BY c.plataforma
                ORDER BY investimento DESC
            """,
            parametros
        )

        # Desempenho individual das campanhas
        campanhas = consultar_metricas(
            conexao,
            f"""
                SELECT
                    c.id,
                    c.nome,
                    e.nome AS cliente,
                    c.plataforma,
                    c.objetivo,
                    {status_campanha("c.")} AS status,
                    c.data_inicio,
                    c.data_fim,
                    c.orcamento,
                    {METRICAS}
                {BASE_MARKETING}
                GROUP BY
                    c.id,
                    c.nome,
                    e.nome,
                    c.plataforma,
                    c.objetivo,
                    c.status,
                    c.data_inicio,
                    c.data_fim,
                    c.orcamento
                ORDER BY investimento DESC
            """,
            parametros
        )

        # Ranking de conteúdos
        conteudos = consultar_metricas(
            conexao,
            f"""
                SELECT
                    a.tema_conteudo AS tema,
                    a.tipo_conteudo AS tipo,
                    {METRICAS}
                {BASE_MARKETING}
                AND m.id IS NOT NULL
                GROUP BY
                    a.tema_conteudo,
                    a.tipo_conteudo
                ORDER BY cliques DESC
                LIMIT 10
            """,
            parametros
        )

    return {
        "resumo": resumo,
        "evolucao_diaria": diaria,
        "evolucao_mensal": mensal,
        "plataformas": plataformas,
        "campanhas": campanhas,
        "conteudos": conteudos
    }


# Detalhamento individual das campanhas

@router.get("/campanhas/{campanha_id}")
def detalhes_campanha(
    campanha_id: int,
    inicio: date | None = None,
    fim: date | None = None
):

    validar_periodo(inicio, fim)

    parametros = {
        "campanha_id": campanha_id,
        "inicio": inicio,
        "fim": fim,
        "cliente_id": None,
        "plataforma": None
    }

    with engine.connect() as conexao:

        campanha = conexao.execute(text(f"""
            SELECT
                c.*,
                {status_campanha("c.")} AS status_calculado,
                e.nome AS cliente
            FROM campanhas c
            LEFT JOIN clientes cl ON cl.id = c.cliente_id
            LEFT JOIN empresas e ON e.id = cl.empresa_id
            WHERE c.id = :campanha_id
        """), parametros).mappings().first()

        if campanha is None:
            raise HTTPException(
                404,
                "Campanha não encontrada."
            )

        resumo = consultar_metricas(
            conexao,
            f"SELECT {METRICAS} {BASE_MARKETING}",
            parametros
        )[0]

        # Desempenho dos anúncios
        anuncios = consultar_metricas(
            conexao,
            f"""
                SELECT
                    a.id,
                    a.nome,
                    a.tipo_conteudo AS tipo,
                    a.tema_conteudo AS tema,
                    a.status,
                    {METRICAS}
                {BASE_MARKETING}
                AND a.id IS NOT NULL
                GROUP BY
                    a.id,
                    a.nome,
                    a.tipo_conteudo,
                    a.tema_conteudo,
                    a.status
                ORDER BY conversoes DESC
            """,
            parametros
        )

        # Evolução diária da campanha
        evolucao = consultar_metricas(
            conexao,
            f"""
                SELECT
                    m.data_referencia AS data,
                    {METRICAS}
                {BASE_MARKETING}
                AND m.data_referencia IS NOT NULL
                GROUP BY m.data_referencia
                ORDER BY m.data_referencia
            """,
            parametros
        )

    campanha = dict(campanha)
    campanha["status"] = campanha.pop("status_calculado")

    return {
        "campanha": campanha,
        "resumo": resumo,
        "anuncios": anuncios,
        "evolucao": evolucao
    }