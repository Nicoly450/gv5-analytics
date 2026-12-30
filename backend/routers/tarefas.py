from datetime import date, datetime
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text

from backend.database import engine, proximo_id
from backend.routers.auth import usuario_atual


router = APIRouter(
    prefix="/api/tarefas",
    tags=["Tarefas"]
)


# ==========================================
# LISTAGEM DE TAREFAS
# ==========================================

@router.get("/")
def listar_tarefas():

    consulta = text("""
        SELECT
            t.id,
            t.titulo,
            t.area,
            t.prioridade,
            t.criada_em,
            t.prazo,
            t.concluida_em,
            t.cliente_id,
            t.coluna_id,
            t.responsavel_id,
            t.servico_id,
            e.nome AS cliente,
            u.nome AS responsavel,
            s.nome AS servico,
            c.nome AS status,

            CASE
                WHEN t.concluida_em IS NOT NULL THEN 'Concluída'
                WHEN t.prazo < CURRENT_DATE THEN 'Atrasada'
                ELSE 'Em aberto'
            END AS situacao

        FROM tarefas t

        JOIN clientes cl ON t.cliente_id = cl.id
        JOIN empresas e ON cl.empresa_id = e.id
        JOIN colunas c ON t.coluna_id = c.id
        LEFT JOIN usuarios u ON t.responsavel_id = u.id
        LEFT JOIN servicos s ON t.servico_id = s.id

        ORDER BY t.prazo
    """)

    with engine.connect() as conexao:
        resultado = conexao.execute(consulta).mappings().all()

    return [dict(linha) for linha in resultado]


# ==========================================
# PRODUTIVIDADE POR RESPONSÁVEL
# ==========================================

@router.get("/responsaveis")
def tarefas_responsaveis():

    consulta = text("""
        SELECT
            u.nome AS responsavel,
            COUNT(t.id) AS total,

            COUNT(CASE
                WHEN t.concluida_em IS NOT NULL THEN 1
            END) AS concluidas,

            COUNT(CASE
                WHEN t.concluida_em IS NULL THEN 1
            END) AS abertas,

            COUNT(CASE
                WHEN t.concluida_em IS NULL
                AND t.prazo < CURRENT_DATE THEN 1
            END) AS atrasadas

        FROM usuarios u
        JOIN tarefas t ON u.id = t.responsavel_id

        GROUP BY u.id, u.nome
        ORDER BY total DESC
    """)

    with engine.connect() as conexao:
        resultado = conexao.execute(consulta).mappings().all()

    resposta = []

    for linha in resultado:

        dados = dict(linha)

        dados["taxa_conclusao"] = round(
            dados["concluidas"] / dados["total"] * 100, 2
        ) if dados["total"] else 0

        resposta.append(dados)

    return resposta


# ==========================================
# OPÇÕES PARA CADASTRO E FILTROS
# ==========================================

@router.get("/opcoes")
def opcoes_tarefas():

    consultas = {

        "etapas": """
            SELECT id, nome, ordem, tipo
            FROM colunas
            WHERE quadro = 'Entrega'
            ORDER BY ordem
        """,

        "clientes": """
            SELECT
                c.id,
                e.nome AS empresa
            FROM clientes c
            JOIN empresas e ON e.id = c.empresa_id
            WHERE c.status = 'ativo'
            ORDER BY e.nome
        """,

        "usuarios": """
            SELECT id, nome
            FROM usuarios
            WHERE ativo = 1
            ORDER BY nome
        """,

        "servicos": """
            SELECT id, nome, area
            FROM servicos
            ORDER BY nome
        """,

        "prioridades": """
            SELECT DISTINCT prioridade
            FROM tarefas
            WHERE prioridade IS NOT NULL
            ORDER BY prioridade
        """,

        "areas": """
            SELECT DISTINCT area
            FROM tarefas
            WHERE area IS NOT NULL
            ORDER BY area
        """
    }

    resposta = {}

    with engine.connect() as conexao:

        for chave, consulta in consultas.items():

            resultado = conexao.execute(
                text(consulta)
            ).mappings().all()

            resposta[chave] = [
                dict(linha) for linha in resultado
            ]

    return resposta


# ==========================================
# CADASTRO DE TAREFAS
# ==========================================

class NovaTarefa(BaseModel):

    titulo: str = Field(min_length=2, max_length=250)
    cliente_id: int
    responsavel_id: int
    servico_id: int | None = None
    area: str
    prioridade: str
    prazo: date


@router.post("/", status_code=201)
def cadastrar_tarefa(
    dados: NovaTarefa,
    usuario: dict = Depends(usuario_atual)
):

    with engine.begin() as conexao:

        cliente = conexao.execute(text("""
            SELECT id
            FROM clientes
            WHERE id = :id
            AND status = 'ativo'
        """), {"id": dados.cliente_id}).scalar()

        if cliente is None:
            raise HTTPException(400, "Cliente inválido.")

        responsavel = conexao.execute(text("""
            SELECT id
            FROM usuarios
            WHERE id = :id
            AND ativo = 1
        """), {"id": dados.responsavel_id}).scalar()

        if responsavel is None:
            raise HTTPException(400, "Responsável inválido.")

        if dados.servico_id is not None:

            servico = conexao.execute(text("""
                SELECT id
                FROM servicos
                WHERE id = :id
            """), {"id": dados.servico_id}).scalar()

            if servico is None:
                raise HTTPException(400, "Serviço inválido.")

        coluna_id = conexao.execute(text("""
            SELECT id
            FROM colunas
            WHERE quadro = 'Entrega'
            AND tipo = 'aberta'
            ORDER BY ordem
            LIMIT 1
        """)).scalar()

        if coluna_id is None:
            raise HTTPException(400, "Quadro não configurado.")

        tarefa_id = proximo_id(conexao, "tarefas")

        conexao.execute(text("""
            INSERT INTO tarefas (
                id,
                cliente_id,
                coluna_id,
                titulo,
                area,
                servico_id,
                responsavel_id,
                competencia,
                prioridade,
                criada_em,
                prazo
            )
            VALUES (
                :id,
                :cliente_id,
                :coluna_id,
                :titulo,
                :area,
                :servico_id,
                :responsavel_id,
                :competencia,
                :prioridade,
                NOW(),
                :prazo
            )
        """), {
            "id": tarefa_id,
            "cliente_id": dados.cliente_id,
            "coluna_id": coluna_id,
            "titulo": dados.titulo,
            "area": dados.area,
            "servico_id": dados.servico_id,
            "responsavel_id": dados.responsavel_id,
            "competencia": dados.prazo.strftime("%Y-%m"),
            "prioridade": dados.prioridade,
            "prazo": dados.prazo
        })

        movimento_id = proximo_id(
            conexao, "tarefa_movimentos"
        )

        conexao.execute(text("""
            INSERT INTO tarefa_movimentos (
                id,
                tarefa_id,
                de_coluna_id,
                para_coluna_id,
                usuario_id,
                movido_em
            )
            VALUES (
                :id,
                :tarefa_id,
                NULL,
                :coluna_id,
                :usuario_id,
                NOW()
            )
        """), {
            "id": movimento_id,
            "usuario_id": usuario["id"],
            "tarefa_id": tarefa_id,
            "coluna_id": coluna_id
        })

    return {
        "mensagem": "Tarefa cadastrada com sucesso!",
        "tarefa_id": tarefa_id
    }


# ==========================================
# MOVIMENTAÇÃO DE TAREFAS
# ==========================================

class MovimentacaoTarefa(BaseModel):
    coluna_id: int


@router.patch("/{tarefa_id}/etapa")
def movimentar_tarefa(
    tarefa_id: int,
    dados: MovimentacaoTarefa,
    usuario: dict = Depends(usuario_atual)
):

    with engine.begin() as conexao:

        tarefa = conexao.execute(text("""
            SELECT t.id, t.coluna_id
            FROM tarefas t
            JOIN colunas c ON c.id = t.coluna_id
            WHERE t.id = :id
            AND c.quadro = 'Entrega'
            FOR UPDATE
        """), {"id": tarefa_id}).mappings().first()

        if tarefa is None:
            raise HTTPException(404, "Tarefa não encontrada.")

        destino = conexao.execute(text("""
            SELECT id, nome, tipo
            FROM colunas
            WHERE id = :id
            AND quadro = 'Entrega'
        """), {"id": dados.coluna_id}).mappings().first()

        if destino is None:
            raise HTTPException(400, "Etapa inválida.")

        coluna_anterior = tarefa["coluna_id"]

        if coluna_anterior == dados.coluna_id:
            return {"mensagem": "A tarefa já está nesta etapa."}

        conexao.execute(text("""
            UPDATE tarefas
            SET
                coluna_id = :coluna_id,
                concluida_em = CASE
                    WHEN :tipo = 'ganha' THEN NOW()
                    ELSE NULL
                END
            WHERE id = :tarefa_id
        """), {
            "coluna_id": dados.coluna_id,
            "tipo": destino["tipo"],
            "tarefa_id": tarefa_id
        })

        movimento_id = proximo_id(
            conexao, "tarefa_movimentos"
        )

        conexao.execute(text("""
            INSERT INTO tarefa_movimentos (
                id,
                tarefa_id,
                de_coluna_id,
                para_coluna_id,
                usuario_id,
                movido_em
            )
            VALUES (
                :id,
                :tarefa_id,
                :coluna_anterior,
                :coluna_nova,
                :usuario_id,
                NOW()
            )
        """), {
            "id": movimento_id,
            "usuario_id": usuario["id"],
            "tarefa_id": tarefa_id,
            "coluna_anterior": coluna_anterior,
            "coluna_nova": dados.coluna_id
        })

    return {
        "mensagem": "Tarefa movimentada com sucesso!",
        "etapa": destino["nome"]
    }


# ==========================================
# AGENDA DE REUNIÕES
# ==========================================

@router.get("/reunioes")
def listar_reunioes():

    with engine.connect() as conexao:

        resultado = conexao.execute(text("""
            SELECT
                r.id,
                r.assunto,
                r.data_hora,
                r.status,
                r.resultado,
                COALESCE(e.nome, en.nome) AS empresa,
                u.nome AS responsavel
            FROM reunioes r
            LEFT JOIN clientes c ON c.id = r.cliente_id
            LEFT JOIN empresas e ON e.id = c.empresa_id
            LEFT JOIN negocios n ON n.id = r.negocio_id
            LEFT JOIN empresas en ON en.id = n.empresa_id
            LEFT JOIN usuarios u ON u.id = r.responsavel_id
            ORDER BY r.data_hora DESC
        """)).mappings().all()

    return [dict(linha) for linha in resultado]


# ==========================================
# AGENDAMENTO DE REUNIÕES
# ==========================================

class NovaReuniao(BaseModel):

    cliente_id: int
    responsavel_id: int
    assunto: str = Field(min_length=2, max_length=250)
    data_hora: datetime


class SituacaoReuniao(BaseModel):

    status: Literal["realizada", "cancelada", "nao_compareceu"]
    resultado: str | None = Field(default=None, max_length=250)


@router.patch("/reunioes/{reuniao_id}/situacao")
def registrar_reuniao(reuniao_id: int, dados: SituacaoReuniao):
    """Registra o que aconteceu em uma reunião agendada.

    Realizada ou não compareceu só depois do horário marcado;
    resultado só vale para reunião realizada.
    """

    resultado = (dados.resultado or "").strip() or None

    if dados.status != "realizada" and resultado:
        raise HTTPException(
            400, "Resultado só pode ser informado em reunião realizada."
        )

    with engine.begin() as conexao:

        reuniao = conexao.execute(text("""
            SELECT status, data_hora <= NOW() AS ja_passou
            FROM reunioes
            WHERE id = :id
            FOR UPDATE
        """), {"id": reuniao_id}).mappings().first()

        if reuniao is None:
            raise HTTPException(404, "Reunião não encontrada.")

        if reuniao["status"] != "agendada":
            raise HTTPException(409, "Esta reunião já foi registrada.")

        if dados.status != "cancelada" and not reuniao["ja_passou"]:
            raise HTTPException(
                400, "A reunião ainda não aconteceu; só pode ser cancelada."
            )

        conexao.execute(text("""
            UPDATE reunioes
            SET status = :status, resultado = :resultado
            WHERE id = :id
        """), {
            "id": reuniao_id,
            "status": dados.status,
            "resultado": resultado
        })

    return {"mensagem": "Reunião registrada."}


@router.post("/reunioes", status_code=201)
def agendar_reuniao(dados: NovaReuniao):

    if dados.data_hora.tzinfo is not None:
        raise HTTPException(
            400, "Informe a data e o horário local."
        )

    if dados.data_hora < datetime.now():
        raise HTTPException(400, "Informe uma data futura.")

    with engine.begin() as conexao:

        cliente = conexao.execute(text("""
            SELECT id FROM clientes
            WHERE id = :id
            AND status = 'ativo'
        """), {"id": dados.cliente_id}).scalar()

        if cliente is None:
            raise HTTPException(400, "Cliente inválido.")

        responsavel = conexao.execute(text("""
            SELECT id FROM usuarios
            WHERE id = :id AND ativo = 1
        """), {"id": dados.responsavel_id}).scalar()

        if responsavel is None:
            raise HTTPException(400, "Responsável inválido.")

        reuniao_id = proximo_id(conexao, "reunioes")

        conexao.execute(text("""
            INSERT INTO reunioes (
                id,
                cliente_id,
                responsavel_id,
                assunto,
                data_hora,
                status
            )
            VALUES (
                :id,
                :cliente_id,
                :responsavel_id,
                :assunto,
                :data_hora,
                'agendada'
            )
        """), {
            "id": reuniao_id,
            "cliente_id": dados.cliente_id,
            "responsavel_id": dados.responsavel_id,
            "assunto": dados.assunto,
            "data_hora": dados.data_hora
        })

    return {
        "mensagem": "Reunião agendada com sucesso!",
        "reuniao_id": reuniao_id
    }