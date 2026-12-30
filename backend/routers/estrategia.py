from datetime import date

from fastapi import APIRouter, HTTPException
from sqlalchemy import text

from backend.database import engine
from backend.regras import DIAS_ESTAGNACAO, negocio_estagnado


router = APIRouter(
    prefix="/api/estrategia",
    tags=["Inteligência Estratégica"]
)


# Períodos disponíveis
@router.get("/periodos")
def listar_periodos():

    consulta = text("""
        SELECT DISTINCT
            DATE_FORMAT(data_inicio, '%Y-%m') AS mes
        FROM metas
        ORDER BY mes DESC
    """)

    with engine.connect() as conexao:
        resultado = conexao.execute(consulta).mappings().all()

    return [dict(linha) for linha in resultado]


# Metas e resultados
@router.get("/metas")
def acompanhar_metas(mes: str | None = None):

    if mes is None:
        mes = date.today().strftime("%Y-%m")

    try:
        date.fromisoformat(mes + "-01")
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Informe o mês no formato AAAA-MM."
        )

    consulta = text("""
        SELECT
            m.id,
            m.usuario_id,
            m.tipo_meta,
            m.periodicidade,
            m.data_inicio,
            m.data_fim,

            COALESCE(u.nome, 'Empresa') AS responsavel,
            u.papel,

            m.meta_faturamento,
            m.meta_vendas,
            m.meta_novos_clientes,
            m.meta_conversoes,
            m.meta_reunioes,

            CASE

                WHEN m.periodicidade = 'mensal'
                THEN (

                    SELECT SUM(ms.total)

                    FROM mensalidades ms

                    LEFT JOIN clientes cl
                        ON ms.cliente_id = cl.id

                    LEFT JOIN negocios n
                        ON cl.negocio_id = n.id

                    WHERE ms.competencia =
                        DATE_FORMAT(m.data_inicio, '%Y-%m')

                    AND (
                        m.tipo_meta = 'geral'
                        OR n.responsavel_id = m.usuario_id
                    )
                )

                ELSE NULL

            END AS realizado_faturamento,

            (
                SELECT COUNT(*)

                FROM negocios n

                JOIN colunas c ON n.coluna_id = c.id

                WHERE c.quadro = 'Comercial'
                AND c.tipo = 'ganha'

                AND n.fechado_em >= m.data_inicio
                AND n.fechado_em <
                    DATE_ADD(m.data_fim, INTERVAL 1 DAY)
                AND n.fechado_em <= NOW()

                AND (
                    m.tipo_meta = 'geral'
                    OR n.responsavel_id = m.usuario_id
                )

            ) AS realizado_vendas,

            (
                SELECT COUNT(*)

                FROM clientes cl

                LEFT JOIN negocios n
                    ON cl.negocio_id = n.id

                WHERE cl.inicio_em >= m.data_inicio
                AND cl.inicio_em <
                    DATE_ADD(m.data_fim, INTERVAL 1 DAY)
                AND cl.inicio_em <= CURRENT_DATE

                AND (
                    m.tipo_meta = 'geral'
                    OR n.responsavel_id = m.usuario_id
                )

            ) AS realizado_novos_clientes,

            (
                SELECT COUNT(*)

                FROM reunioes r

                WHERE r.status = 'realizada'

                AND r.data_hora >= m.data_inicio
                AND r.data_hora <
                    DATE_ADD(m.data_fim, INTERVAL 1 DAY)
                AND r.data_hora <= NOW()

                AND (
                    m.tipo_meta = 'geral'
                    OR r.responsavel_id = m.usuario_id
                )

            ) AS realizado_reunioes,

            NULL AS realizado_conversoes

        FROM metas m

        LEFT JOIN usuarios u ON m.usuario_id = u.id

        WHERE DATE_FORMAT(m.data_inicio, '%Y-%m') = :mes

        ORDER BY
            m.data_inicio,
            m.tipo_meta,
            m.usuario_id
    """)

    with engine.connect() as conexao:
        registros = conexao.execute(
            consulta,
            {"mes": mes}
        ).mappings().all()

    resultado = []

    indicadores = [
        "faturamento",
        "vendas",
        "novos_clientes",
        "conversoes",
        "reunioes"
    ]

    for registro in registros:

        linha = dict(registro)

        for indicador in indicadores:

            meta = linha.get(f"meta_{indicador}")
            realizado = linha.get(f"realizado_{indicador}")

            if meta is None or realizado is None:

                percentual = None
                restante = None

            else:

                meta = float(meta)
                realizado = float(realizado)

                percentual = (
                    round(realizado / meta * 100, 2)
                    if meta > 0 else None
                )

                restante = round(
                    max(meta - realizado, 0),
                    2
                )

            linha[f"percentual_{indicador}"] = percentual
            linha[f"restante_{indicador}"] = restante

        resultado.append(linha)

    return resultado


# Diagnóstico comercial
@router.get("/gargalos")
def analisar_gargalos():

    consulta = text(f"""
        SELECT
            c.id,
            c.nome AS etapa,
            c.tipo,
            c.ordem,

            COUNT(n.id) AS quantidade,

            COALESCE(
                SUM(n.valor_mensal_proposto), 0
            ) AS valor,

            COUNT(
                CASE
                    WHEN {negocio_estagnado("n.", "c.")}
                    THEN 1
                END
            ) AS estagnados

        FROM colunas c

        LEFT JOIN negocios n
            ON n.coluna_id = c.id

        WHERE c.quadro = 'Comercial'

        GROUP BY
            c.id,
            c.nome,
            c.tipo,
            c.ordem

        ORDER BY c.ordem
    """)

    with engine.connect() as conexao:

        registros = conexao.execute(
            consulta
        ).mappings().all()

    etapas = [dict(linha) for linha in registros]

    ganhos = sum(
        e["quantidade"]
        for e in etapas
        if e["tipo"] == "ganha"
    )

    perdidos = sum(
        e["quantidade"]
        for e in etapas
        if e["tipo"] == "perdida"
    )

    abertos = sum(
        e["quantidade"]
        for e in etapas
        if e["tipo"] == "aberta"
    )

    estagnados = sum(
        e["estagnados"]
        for e in etapas
    )

    encerrados = ganhos + perdidos

    return {
        "etapas": etapas,
        "total_abertos": abertos,
        "total_ganhos": ganhos,
        "total_perdidos": perdidos,
        "total_estagnados": estagnados,

        "taxa_sucesso": round(
            ganhos / encerrados * 100,
            2
        ) if encerrados else 0,

        "limite_estagnacao_dias": DIAS_ESTAGNACAO
    }


# Previsão de faturamento
@router.get("/previsao")
def prever_faturamento():

    mes_atual = date.today().strftime("%Y-%m")

    consulta = text("""
        SELECT
            competencia AS mes,
            SUM(total) AS faturamento

        FROM mensalidades

        WHERE competencia < :mes_atual

        GROUP BY competencia

        ORDER BY competencia
    """)

    with engine.connect() as conexao:

        registros = conexao.execute(
            consulta,
            {"mes_atual": mes_atual}
        ).mappings().all()

    historico = [
        {
            "mes": linha["mes"],
            "faturamento": float(
                linha["faturamento"]
            )
        }
        for linha in registros
        if linha["faturamento"] is not None
    ]

    ultimos_meses = historico[-3:]

    hoje = date.today()

    esperado = []

    for intervalo in range(3, 0, -1):

        indice = (
            hoje.year * 12
            + hoje.month
            - 1
            - intervalo
        )

        ano, mes = divmod(indice, 12)

        esperado.append(
            f"{ano:04d}-{mes + 1:02d}"
        )

    previsao = None

    if [m["mes"] for m in ultimos_meses] == esperado:

        previsao = round(
            sum(
                m["faturamento"]
                for m in ultimos_meses
            ) / 3,
            2
        )

    return {
        "historico": historico,
        "mes_projetado": mes_atual,
        "faturamento_previsto": previsao,
        "metodo": "Média móvel de três meses encerrados",
        "meses_base": ultimos_meses,
        "dados_suficientes": previsao is not None
    }