import re
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text

from backend.database import engine, proximo_id
from backend.regras import (
    normalizar_whatsapp,
    status_atual,
    status_campanha
)
from backend.routers.auth import usuario_atual
router = APIRouter(
    prefix="/api/clientes",
    tags=["Clientes"]
)


# Listagem de clientes
@router.get("/")
def listar_clientes():

    consulta = text("""
        SELECT
            c.id,
            e.nome AS empresa,
            e.cidade,
            e.porte,
            c.status,
            c.inicio_em,
            c.cancelado_em,
            c.motivo_cancelamento,
            u.nome AS gestor

        FROM clientes c

        JOIN empresas e ON c.empresa_id = e.id
        LEFT JOIN usuarios u ON c.gestor_id = u.id

        ORDER BY e.nome
    """)

    with engine.connect() as conexao:
        resultado = conexao.execute(consulta).mappings().all()

    return [dict(linha) for linha in resultado]


# Distribuição de clientes por status
@router.get("/status")
def status_clientes():

    consulta = text("""
        SELECT
            status,
            COUNT(*) AS quantidade
        FROM clientes
        GROUP BY status
    """)

    with engine.connect() as conexao:
        resultado = conexao.execute(consulta).mappings().all()

    return [dict(linha) for linha in resultado]

    # Estrutura do cadastro de clientes
class NovoCliente(BaseModel):
    empresa: str = Field(min_length=2, max_length=150)
    cnpj: str | None = None
    segmento: str | None = None
    cidade: str | None = None
    contato_nome: str | None = None
    contato_whatsapp: str | None = None
    gestor_id: int | None = None
    inicio_em: date = Field(default_factory=date.today)
    # Só no cadastro: todo cliente novo entra com contrato
    plano_id: int | None = None
    dia_vencimento: int = Field(default=10, ge=1, le=28)


# Listagem de gestores ativos
@router.get("/gestores")
def listar_gestores():
    with engine.connect() as conexao:
        resultado = conexao.execute(text("""
            SELECT id, nome
            FROM usuarios
            WHERE ativo = 1
            ORDER BY nome
        """)).mappings().all()

    return [dict(linha) for linha in resultado]


# Cadastro de novos clientes
@router.get("/planos")
def listar_planos():
    with engine.connect() as conexao:
        resultado = conexao.execute(text("""
            SELECT id, nome, valor_fixo, percentual_variavel
            FROM planos
            ORDER BY valor_fixo
        """)).mappings().all()
    return [dict(linha) for linha in resultado]


def inserir_cliente_com_contrato(
    conexao, *, empresa_id, gestor_id, inicio_em, contato_nome,
    contato_whatsapp, plano_id, dia_vencimento, negocio_id=None
):
    """Cria o cliente e o contrato do plano na transação recebida.

    Usada no cadastro manual (RN-30) e no fechamento de uma
    oportunidade (RN-31), que informa o negocio_id de origem.
    """
    plano = conexao.execute(text("""
        SELECT valor_fixo, percentual_variavel
        FROM planos
        WHERE id = :id
    """), {"id": plano_id}).mappings().first()

    if plano is None:
        raise HTTPException(400, "Plano inválido.")

    cliente_id = proximo_id(conexao, "clientes")

    conexao.execute(text("""
        INSERT INTO clientes
        (id, empresa_id, negocio_id, gestor_id, status,
         inicio_em, contato_nome, contato_whatsapp)
        VALUES
        (:id, :empresa_id, :negocio_id, :gestor_id, 'ativo',
         :inicio_em, :contato_nome, :contato_whatsapp)
    """), {
        "id": cliente_id,
        "empresa_id": empresa_id,
        "negocio_id": negocio_id,
        "gestor_id": gestor_id,
        "inicio_em": inicio_em,
        "contato_nome": contato_nome,
        "contato_whatsapp": contato_whatsapp
    })

    # Contrato com os valores do plano, como nos contratos da base
    conexao.execute(text("""
        INSERT INTO controle_ids (tabela, ultimo_id)
        SELECT 'contratos', COALESCE(MAX(id), 0) FROM contratos
        ON DUPLICATE KEY UPDATE ultimo_id = ultimo_id
    """))

    contrato_id = proximo_id(conexao, "contratos")

    conexao.execute(text("""
        INSERT INTO contratos
        (id, cliente_id, plano_id, valor_fixo, percentual_variavel,
         dia_vencimento, inicio_em, fim_em, status)
        VALUES
        (:id, :cliente_id, :plano_id, :valor_fixo, :percentual,
         :dia, :inicio_em, NULL, 'ativo')
    """), {
        "id": contrato_id,
        "cliente_id": cliente_id,
        "plano_id": plano_id,
        "valor_fixo": plano["valor_fixo"],
        "percentual": plano["percentual_variavel"],
        "dia": dia_vencimento,
        "inicio_em": inicio_em
    })

    return cliente_id


def conferir_gestor(conexao, gestor_id):
    if gestor_id is None:
        return
    gestor = conexao.execute(text("""
        SELECT id FROM usuarios
        WHERE id = :id AND ativo = 1
    """), {"id": gestor_id}).scalar()
    if gestor is None:
        raise HTTPException(400, "Gestor inválido.")


@router.post("/", status_code=201)
def cadastrar_cliente(cliente: NovoCliente):

    nome = cliente.empresa.strip()
    cnpj = re.sub(r"\D", "", cliente.cnpj or "")

    if len(nome) < 2:
        raise HTTPException(400, "Informe o nome da empresa.")

    if cnpj and len(cnpj) != 14:
        raise HTTPException(400, "O CNPJ deve conter 14 dígitos.")

    if cliente.plano_id is None:
        raise HTTPException(400, "Escolha o plano do contrato.")

    whatsapp = normalizar_whatsapp(cliente.contato_whatsapp)

    with engine.begin() as conexao:

        # Controle de cadastros simultâneos
        conexao.execute(text("""
            SELECT ultimo_id
            FROM controle_ids
            WHERE tabela = 'empresas'
            FOR UPDATE
        """)).scalar_one()

        # Verificação do gestor
        if cliente.gestor_id is not None:
            gestor = conexao.execute(text("""
                SELECT id FROM usuarios
                WHERE id = :id AND ativo = 1
            """), {"id": cliente.gestor_id}).scalar()

            if gestor is None:
                raise HTTPException(400, "Gestor inválido.")

        empresa_id = None

        # Verificação de empresas já cadastradas
        if cnpj:
            empresas = conexao.execute(text("""
                SELECT id
                FROM empresas
                WHERE REPLACE(REPLACE(REPLACE(REPLACE(
                    cnpj, '.', ''), '/', ''), '-', ''), ' ', '') = :cnpj
            """), {"cnpj": cnpj}).scalars().all()

            if len(empresas) > 1:
                raise HTTPException(409, "CNPJ duplicado na base.")

            if empresas:
                empresa_id = empresas[0]

        # Cadastro da empresa, caso ainda não exista
        if empresa_id is None:
            empresa_id = proximo_id(conexao, "empresas")

            conexao.execute(text("""
                INSERT INTO empresas
                (id, nome, cnpj, atividade, cidade)
                VALUES
                (:id, :nome, :cnpj, :atividade, :cidade)
            """), {
                "id": empresa_id,
                "nome": nome,
                "cnpj": cnpj or None,
                "atividade": cliente.segmento,
                "cidade": cliente.cidade
            })

        # Proteção contra cadastro duplicado
        existente = conexao.execute(text("""
            SELECT id
            FROM clientes
            WHERE empresa_id = :empresa_id
            LIMIT 1
        """), {"empresa_id": empresa_id}).scalar()

        if existente is not None:
            raise HTTPException(409, "Empresa já cadastrada como cliente.")

        cliente_id = inserir_cliente_com_contrato(
            conexao,
            empresa_id=empresa_id,
            gestor_id=cliente.gestor_id,
            inicio_em=cliente.inicio_em,
            contato_nome=cliente.contato_nome,
            contato_whatsapp=whatsapp,
            plano_id=cliente.plano_id,
            dia_vencimento=cliente.dia_vencimento
        )

    return {
        "mensagem": "Cliente cadastrado com sucesso!",
        "cliente_id": cliente_id,
        "empresa_id": empresa_id
    }

    # Ficha individual do cliente
# Perfis que veem contratos e mensalidades na ficha. SDR, Closer e
# Gestor de delivery não veem (decisão da autora em 23/12/2026; exceções
# dependem da GV5).
PERFIS_FINANCEIRO = {"Administrador", "Gestor"}


@router.get("/{cliente_id}")
def detalhes_cliente(
    cliente_id: int,
    usuario: dict = Depends(usuario_atual)
):

    parametros = {"cliente_id": cliente_id}
    ve_financeiro = usuario["papel"] in PERFIS_FINANCEIRO

    with engine.connect() as conexao:

        # Dados cadastrais
        cliente = conexao.execute(text("""
            SELECT
                c.id,
                e.nome AS empresa,
                e.cnpj,
                e.atividade AS segmento,
                e.cidade,
                e.porte,
                c.status,
                c.contato_nome,
                c.contato_whatsapp,
                c.gestor_id,
                u.nome AS gestor,
                c.inicio_em,
                c.cancelado_em,
                c.motivo_cancelamento
            FROM clientes c
            JOIN empresas e ON e.id = c.empresa_id
            LEFT JOIN usuarios u ON u.id = c.gestor_id
            WHERE c.id = :cliente_id
        """), parametros).mappings().first()

        if cliente is None:
            raise HTTPException(404, "Cliente não encontrado.")

        consultas = {

            # Contratos vinculados
            "contratos": """
                SELECT
                    c.id,
                    p.nome AS plano,
                    c.valor_fixo,
                    c.percentual_variavel,
                    c.inicio_em,
                    c.fim_em,
                    c.status
                FROM contratos c
                LEFT JOIN planos p ON p.id = c.plano_id
                WHERE c.cliente_id = :cliente_id
                ORDER BY c.inicio_em DESC
            """,

            # Histórico financeiro
            "mensalidades": f"""
                SELECT
                    id, competencia, total,
                    vencimento, pago_em,
                    forma_pagamento,
                    {status_atual()} AS status
                FROM mensalidades
                WHERE cliente_id = :cliente_id
                ORDER BY competencia DESC
            """,

            # Campanhas e desempenho
            "campanhas": f"""
                SELECT
                    c.id,
                    c.nome,
                    c.plataforma,
                    {status_campanha("c.")} AS status,
                    COALESCE(SUM(m.investimento), 0) AS investimento,
                    COALESCE(SUM(m.cliques), 0) AS cliques,
                    COALESCE(SUM(m.conversoes), 0) AS conversoes,
                    COALESCE(SUM(m.receita_gerada), 0) AS receita
                FROM campanhas c
                LEFT JOIN anuncios a ON a.campanha_id = c.id
                LEFT JOIN metricas_anuncios m ON m.anuncio_id = a.id
                WHERE c.cliente_id = :cliente_id
                GROUP BY c.id, c.nome, c.plataforma, c.status,
                    c.data_inicio, c.data_fim
            """,

            # Tarefas e responsáveis
            "tarefas": """
                SELECT
                    t.id,
                    t.titulo,
                    t.area,
                    t.prioridade,
                    t.prazo,
                    t.concluida_em,
                    u.nome AS responsavel,
                    col.nome AS etapa
                FROM tarefas t
                LEFT JOIN usuarios u ON u.id = t.responsavel_id
                LEFT JOIN colunas col ON col.id = t.coluna_id
                WHERE t.cliente_id = :cliente_id
                ORDER BY t.prazo DESC
            """,

            # Reuniões
            "reunioes": """
                SELECT
                    r.id,
                    r.assunto,
                    r.data_hora,
                    r.status,
                    r.resultado,
                    u.nome AS responsavel
                FROM reunioes r
                LEFT JOIN usuarios u ON u.id = r.responsavel_id
                WHERE r.cliente_id = :cliente_id
                ORDER BY r.data_hora DESC
            """,

            # Histórico comercial
            "atividades": """
                SELECT
                    a.id,
                    a.canal,
                    a.resumo,
                    a.feita_em,
                    u.nome AS responsavel
                FROM atividades a
                JOIN clientes c ON c.negocio_id = a.negocio_id
                LEFT JOIN usuarios u ON u.id = a.usuario_id
                WHERE c.id = :cliente_id
                ORDER BY a.feita_em DESC
                LIMIT 30
            """
        }

        # Os dados financeiros nem são consultados para quem não pode vê-los
        if not ve_financeiro:
            del consultas["contratos"]
            del consultas["mensalidades"]

        resposta = {
            "cliente": dict(cliente),
            "financeiro_visivel": ve_financeiro,
            "contratos": [],
            "mensalidades": []
        }

        for secao, consulta in consultas.items():
            registros = conexao.execute(
                text(consulta), parametros
            ).mappings().all()

            resposta[secao] = [
                dict(registro) for registro in registros
            ]

        return resposta

# Atualização dos dados cadastrais
@router.put("/{cliente_id}")
def editar_cliente(cliente_id: int, cliente: NovoCliente):

    nome = cliente.empresa.strip()
    cnpj = re.sub(r"\D", "", cliente.cnpj or "")

    if len(nome) < 2:
        raise HTTPException(400, "Informe o nome da empresa.")

    if cnpj and len(cnpj) != 14:
        raise HTTPException(400, "O CNPJ deve conter 14 dígitos.")

    with engine.begin() as conexao:

        # Controle de alterações simultâneas
        conexao.execute(text("""
            SELECT ultimo_id
            FROM controle_ids
            WHERE tabela = 'empresas'
            FOR UPDATE
        """)).scalar_one()

        # Localização do cliente
        registro = conexao.execute(text("""
            SELECT empresa_id, gestor_id, contato_whatsapp
            FROM clientes
            WHERE id = :id
            FOR UPDATE
        """), {"id": cliente_id}).mappings().first()

        if registro is None:
            raise HTTPException(404, "Cliente não encontrado.")

        empresa_id = registro["empresa_id"]

        whatsapp = normalizar_whatsapp(
            cliente.contato_whatsapp,
            registro["contato_whatsapp"]
        )

        # Verificação de CNPJ duplicado
        if cnpj:
            duplicado = conexao.execute(text("""
                SELECT id
                FROM empresas
                WHERE REPLACE(REPLACE(REPLACE(REPLACE(
                    cnpj, '.', ''), '/', ''), '-', ''), ' ', '') = :cnpj
                AND id <> :empresa_id
                LIMIT 1
            """), {
                "cnpj": cnpj,
                "empresa_id": empresa_id
            }).scalar()

            if duplicado is not None:
                raise HTTPException(409, "CNPJ vinculado a outra empresa.")

        # Validação do gestor, somente quando houver troca
        if (
            cliente.gestor_id is not None
            and cliente.gestor_id != registro["gestor_id"]
        ):
            gestor = conexao.execute(text("""
                SELECT id
                FROM usuarios
                WHERE id = :id AND ativo = 1
            """), {"id": cliente.gestor_id}).scalar()

            if gestor is None:
                raise HTTPException(400, "Gestor inválido.")

        # Atualização dos dados da empresa
        conexao.execute(text("""
            UPDATE empresas
            SET
                nome = :nome,
                cnpj = :cnpj,
                atividade = :segmento,
                cidade = :cidade
            WHERE id = :empresa_id
        """), {
            "nome": nome,
            "cnpj": cnpj or None,
            "segmento": cliente.segmento,
            "cidade": cliente.cidade,
            "empresa_id": empresa_id
        })

        # Atualização dos dados do cliente
        conexao.execute(text("""
            UPDATE clientes
            SET
                contato_nome = :contato_nome,
                contato_whatsapp = :contato_whatsapp,
                gestor_id = :gestor_id,
                inicio_em = :inicio_em
            WHERE id = :cliente_id
        """), {
            "contato_nome": cliente.contato_nome,
            "contato_whatsapp": whatsapp,
            "gestor_id": cliente.gestor_id,
            "inicio_em": cliente.inicio_em,
            "cliente_id": cliente_id
        })

    return {
        "mensagem": "Cliente atualizado com sucesso!",
        "cliente_id": cliente_id
    }