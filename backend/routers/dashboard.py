from fastapi import APIRouter
from sqlalchemy import text
from backend.database import engine
from backend.regras import status_atual, status_campanha

router = APIRouter(
    prefix="/api/dashboard",
    tags=["Dashboard"]
)


@router.get("/resumo")
def resumo_dashboard():

    consulta = text(f"""
        SELECT
            (SELECT COUNT(*) FROM clientes) AS total_clientes,

            (SELECT COUNT(*) FROM clientes
             WHERE status = 'ativo') AS clientes_ativos,

            (SELECT COUNT(*) FROM campanhas
             WHERE {status_campanha()} = 'ativa') AS campanhas_ativas,

            (SELECT COALESCE(SUM(total), 0) FROM mensalidades
             WHERE status = 'pago') AS receita_recebida,

            COALESCE(SUM(investimento), 0) AS investimento,

            COALESCE(SUM(impressoes), 0) AS impressoes,

            COALESCE(SUM(cliques), 0) AS cliques,

            COALESCE(SUM(conversoes), 0) AS conversoes,

            COALESCE(
                ROUND(SUM(cliques) * 100.0 /
                NULLIF(SUM(impressoes), 0), 2), 0
            ) AS ctr,

            COALESCE(
                ROUND(SUM(conversoes) * 100.0 /
                NULLIF(SUM(cliques), 0), 2), 0
            ) AS taxa_conversao

        FROM metricas_anuncios
    """)

    with engine.connect() as conexao:
        resultado = conexao.execute(consulta).mappings().one()

    return dict(resultado)

# Evolução mensal do faturamento

@router.get("/faturamento-mensal")
def faturamento_mensal():

    consulta = text(f"""
        SELECT
            competencia AS mes,
            SUM(total) AS faturamento,

            SUM(CASE
                WHEN status = 'pago' THEN total
                ELSE 0
            END) AS recebido,

            SUM(CASE
                WHEN {status_atual()} = 'pendente' THEN total
                ELSE 0
            END) AS pendente,

            SUM(CASE
                WHEN {status_atual()} = 'atrasado' THEN total
                ELSE 0
            END) AS atrasado

        FROM mensalidades

        GROUP BY competencia
        ORDER BY competencia
    """)

    with engine.connect() as conexao:
        resultado = conexao.execute(consulta).mappings().all()

    return [dict(linha) for linha in resultado]