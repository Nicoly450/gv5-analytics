from datetime import date
from decimal import Decimal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text

from backend.database import engine, proximo_id
from backend.regras import status_atual


router = APIRouter(
    prefix="/api/financeiro",
    tags=["Financeiro"]
)


# ==========================================
# FUNÇÕES AUXILIARES
# ==========================================

def linhas(conexao, consulta, parametros=None):

    resultado = conexao.execute(
        text(consulta),
        parametros or {}
    ).mappings().all()

    return [dict(linha) for linha in resultado]


def converter_mes(mes):

    if mes is None:
        return None

    try:
        if len(mes) != 7:
            raise ValueError()

        return date.fromisoformat(f"{mes}-01")

    except ValueError:
        raise HTTPException(
            400,
            "Informe o mês no formato AAAA-MM."
        )


def proximo_mes(data):

    if data.month == 12:
        return date(data.year + 1, 1, 1)

    return date(data.year, data.month + 1, 1)


# ==========================================
# PAINEL FINANCEIRO
# ==========================================

@router.get("/painel")
def painel_financeiro(
    inicio: str | None = None,
    fim: str | None = None
):

    data_inicio = converter_mes(inicio)
    data_fim = converter_mes(fim)

    if data_inicio and data_fim and data_inicio > data_fim:
        raise HTTPException(400, "Período inválido.")

    parametros = {
        "inicio": inicio,
        "fim": fim,
        "data_inicio": data_inicio,
        "data_fim": proximo_mes(data_fim) if data_fim else None
    }

    filtro_mensalidades = """
        WHERE (:inicio IS NULL OR competencia >= :inicio)
        AND (:fim IS NULL OR competencia <= :fim)
    """

    filtro_despesas = """
        WHERE (:data_inicio IS NULL
            OR data_competencia >= :data_inicio)
        AND (:data_fim IS NULL
            OR data_competencia < :data_fim)
    """

    filtro_pagamentos = """
        WHERE status = 'pago'
        AND pago_em IS NOT NULL
        AND (:data_inicio IS NULL
            OR pago_em >= :data_inicio)
        AND (:data_fim IS NULL
            OR pago_em < :data_fim)
    """

    with engine.connect() as conexao:

        # Receitas por competência
        receitas = linhas(conexao, f"""
            SELECT
                COALESCE(SUM(total), 0) AS faturamento,
                COALESCE(SUM(
                    CASE WHEN status = 'pago'
                    THEN total ELSE 0 END
                ), 0) AS recebido,
                COALESCE(SUM(
                    CASE WHEN {status_atual()} = 'pendente'
                    THEN total ELSE 0 END
                ), 0) AS pendente,
                COALESCE(SUM(
                    CASE WHEN {status_atual()} = 'atrasado'
                    THEN total ELSE 0 END
                ), 0) AS atrasado,
                COUNT(*) AS quantidade,
                COALESCE(AVG(total), 0) AS ticket_medio
            FROM mensalidades
            {filtro_mensalidades}
        """, parametros)[0]

        # Despesas por competência
        despesas = linhas(conexao, f"""
            SELECT
                COALESCE(SUM(valor), 0) AS total,
                COALESCE(SUM(
                    CASE WHEN status = 'pago'
                    THEN valor ELSE 0 END
                ), 0) AS pago,
                COALESCE(SUM(
                    CASE WHEN {status_atual()} = 'pendente'
                    THEN valor ELSE 0 END
                ), 0) AS pendente,
                COALESCE(SUM(
                    CASE WHEN {status_atual()} = 'atrasado'
                    THEN valor ELSE 0 END
                ), 0) AS atrasado
            FROM despesas
            {filtro_despesas}
        """, parametros)[0]

        # Entradas efetivas de caixa
        entradas = linhas(conexao, f"""
            SELECT COALESCE(SUM(total), 0) AS valor
            FROM mensalidades
            {filtro_pagamentos}
        """, parametros)[0]["valor"]

        # Saídas efetivas de caixa
        saidas = linhas(conexao, f"""
            SELECT COALESCE(SUM(valor), 0) AS valor
            FROM despesas
            {filtro_pagamentos}
        """, parametros)[0]["valor"]

        # Evolução mensal do faturamento
        faturamento_mensal = linhas(conexao, f"""
            SELECT
                competencia AS mes,
                SUM(total) AS valor
            FROM mensalidades
            {filtro_mensalidades}
            GROUP BY competencia
        """, parametros)

        # Evolução mensal das despesas
        despesas_mensais = linhas(conexao, f"""
            SELECT
                DATE_FORMAT(
                    data_competencia, '%Y-%m'
                ) AS mes,
                SUM(valor) AS valor
            FROM despesas
            {filtro_despesas}
            GROUP BY mes
        """, parametros)

        # Recebimentos por data de pagamento
        recebimentos_mensais = linhas(conexao, f"""
            SELECT
                DATE_FORMAT(pago_em, '%Y-%m') AS mes,
                SUM(total) AS valor
            FROM mensalidades
            {filtro_pagamentos}
            GROUP BY mes
        """, parametros)

        # Pagamentos por data efetiva
        pagamentos_mensais = linhas(conexao, f"""
            SELECT
                DATE_FORMAT(pago_em, '%Y-%m') AS mes,
                SUM(valor) AS valor
            FROM despesas
            {filtro_pagamentos}
            GROUP BY mes
        """, parametros)

        # Despesas por categoria
        categorias = linhas(conexao, f"""
            SELECT
                categoria,
                SUM(valor) AS total
            FROM despesas
            {filtro_despesas}
            GROUP BY categoria
            ORDER BY total DESC
        """, parametros)

        # Listagem das mensalidades
        mensalidades = linhas(conexao, f"""
            SELECT
                m.id,
                e.nome AS cliente,
                m.competencia,
                m.valor_fixo,
                m.valor_variavel,
                m.desconto,
                m.total,
                m.vencimento,
                m.pago_em,
                m.forma_pagamento,
                {status_atual("m.")} AS status
            FROM mensalidades m
            LEFT JOIN clientes c ON c.id = m.cliente_id
            LEFT JOIN empresas e ON e.id = c.empresa_id
            WHERE
                (:inicio IS NULL OR m.competencia >= :inicio)
                AND (:fim IS NULL OR m.competencia <= :fim)
            ORDER BY m.vencimento DESC
        """, parametros)

        # Listagem das despesas
        lista_despesas = linhas(conexao, f"""
            SELECT
                id,
                categoria,
                descricao,
                data_competencia,
                valor,
                tipo,
                vencimento,
                pago_em,
                {status_atual()} AS status
            FROM despesas
            {filtro_despesas}
            ORDER BY vencimento DESC
        """, parametros)

    # Consolidação dos indicadores mensais
    evolucao = {}

    series = {
        "faturamento": faturamento_mensal,
        "despesas": despesas_mensais,
        "entradas": recebimentos_mensais,
        "saidas": pagamentos_mensais
    }

    for campo, registros in series.items():

        for registro in registros:

            mes = registro["mes"]

            if mes is None:
                continue

            if mes not in evolucao:
                evolucao[mes] = {
                    "mes": mes,
                    "faturamento": 0,
                    "despesas": 0,
                    "entradas": 0,
                    "saidas": 0
                }

            evolucao[mes][campo] = registro["valor"] or 0

    for registro in evolucao.values():

        registro["resultado"] = (
            registro["faturamento"] - registro["despesas"]
        )

        registro["caixa_liquido"] = (
            registro["entradas"] - registro["saidas"]
        )

    faturamento = receitas["faturamento"]

    inadimplencia = (
        round(float(receitas["atrasado"] / faturamento) * 100, 2)
        if faturamento > 0 else None
    )

    return {
        "resumo": {
            "faturamento": faturamento,
            "recebido": receitas["recebido"],
            "a_receber": receitas["pendente"] + receitas["atrasado"],
            "receitas_pendentes": receitas["pendente"],
            "receitas_atrasadas": receitas["atrasado"],
            "despesas": despesas["total"],
            "despesas_pagas": despesas["pago"],
            "a_pagar": despesas["pendente"] + despesas["atrasado"],
            "despesas_atrasadas": despesas["atrasado"],
            "resultado_competencia": faturamento - despesas["total"],
            "entradas_caixa": entradas,
            "saidas_caixa": saidas,
            "caixa_liquido": entradas - saidas,
            "ticket_medio": receitas["ticket_medio"],
            "inadimplencia": inadimplencia
        },
        "evolucao_mensal": [
            evolucao[mes]
            for mes in sorted(evolucao.keys())
        ],
        "categorias": categorias,
        "mensalidades": mensalidades,
        "despesas": lista_despesas
    }


# ==========================================
# CADASTRO DE DESPESAS
# ==========================================

class NovaDespesa(BaseModel):

    categoria: str = Field(min_length=2, max_length=150)
    descricao: str = Field(min_length=2, max_length=500)
    valor: Decimal = Field(
        gt=0,
        max_digits=14,
        decimal_places=2
    )
    tipo: str = Field(min_length=2, max_length=100)
    data_competencia: date
    vencimento: date


@router.post("/despesas", status_code=201)
def cadastrar_despesa(despesa: NovaDespesa):

    status = (
        "atrasado"
        if despesa.vencimento < date.today()
        else "pendente"
    )

    with engine.begin() as conexao:

        despesa_id = proximo_id(conexao, "despesas")

        conexao.execute(text("""
            INSERT INTO despesas (
                id,
                categoria,
                descricao,
                data_competencia,
                valor,
                tipo,
                vencimento,
                status
            )
            VALUES (
                :id,
                :categoria,
                :descricao,
                :data_competencia,
                :valor,
                :tipo,
                :vencimento,
                :status
            )
        """), {
            "id": despesa_id,
            "categoria": despesa.categoria,
            "descricao": despesa.descricao,
            "data_competencia": despesa.data_competencia,
            "valor": despesa.valor,
            "tipo": despesa.tipo,
            "vencimento": despesa.vencimento,
            "status": status
        })

    return {
        "mensagem": "Despesa cadastrada com sucesso!",
        "despesa_id": despesa_id
    }


# ==========================================
# REGISTRO DE RECEBIMENTOS
# ==========================================

class Recebimento(BaseModel):

    data_pagamento: date
    forma_pagamento: str = Field(
        min_length=2,
        max_length=100
    )


@router.patch("/mensalidades/{mensalidade_id}/pagamento")
def registrar_recebimento(
    mensalidade_id: int,
    dados: Recebimento
):

    if dados.data_pagamento > date.today():
        raise HTTPException(400, "Data futura não permitida.")

    with engine.begin() as conexao:

        registro = conexao.execute(text("""
            SELECT status
            FROM mensalidades
            WHERE id = :id
            FOR UPDATE
        """), {"id": mensalidade_id}).mappings().first()

        if registro is None:
            raise HTTPException(404, "Mensalidade não encontrada.")

        if registro["status"] == "pago":
            raise HTTPException(409, "Mensalidade já recebida.")

        conexao.execute(text("""
            UPDATE mensalidades
            SET
                status = 'pago',
                pago_em = :data_pagamento,
                forma_pagamento = :forma_pagamento
            WHERE id = :id
        """), {
            "id": mensalidade_id,
            "data_pagamento": dados.data_pagamento,
            "forma_pagamento": dados.forma_pagamento
        })

    return {"mensagem": "Recebimento registrado com sucesso!"}


# ==========================================
# PAGAMENTO DE DESPESAS
# ==========================================

class PagamentoDespesa(BaseModel):
    data_pagamento: date


@router.patch("/despesas/{despesa_id}/pagamento")
def registrar_pagamento(
    despesa_id: int,
    dados: PagamentoDespesa
):

    if dados.data_pagamento > date.today():
        raise HTTPException(400, "Data futura não permitida.")

    with engine.begin() as conexao:

        registro = conexao.execute(text("""
            SELECT status
            FROM despesas
            WHERE id = :id
            FOR UPDATE
        """), {"id": despesa_id}).mappings().first()

        if registro is None:
            raise HTTPException(404, "Despesa não encontrada.")

        if registro["status"] == "pago":
            raise HTTPException(409, "Despesa já paga.")

        conexao.execute(text("""
            UPDATE despesas
            SET
                status = 'pago',
                pago_em = :data_pagamento
            WHERE id = :id
        """), {
            "id": despesa_id,
            "data_pagamento": dados.data_pagamento
        })

    return {"mensagem": "Pagamento registrado com sucesso!"}