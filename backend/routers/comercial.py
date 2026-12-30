from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text

from backend.database import engine, proximo_id
from backend.regras import negocio_estagnado, normalizar_whatsapp
from backend.routers.auth import usuario_atual
from backend.routers.clientes import (
    conferir_gestor,
    inserir_cliente_com_contrato
)

router = APIRouter(
    prefix="/api/comercial",
    tags=["Comercial"]
)


# Funil comercial
@router.get("/funil")
def funil_comercial():

    consulta = text("""
        SELECT
            c.id,
            c.nome AS etapa,
            c.tipo,
            c.ordem,
            COUNT(n.id) AS quantidade,
            COALESCE(SUM(n.valor_mensal_proposto), 0) AS valor

        FROM colunas c

        LEFT JOIN negocios n ON c.id = n.coluna_id

        WHERE c.quadro = 'Comercial'

        GROUP BY c.id, c.nome, c.tipo, c.ordem
        ORDER BY c.ordem
    """)

    with engine.connect() as conexao:
        resultado = conexao.execute(consulta).mappings().all()

    return [dict(linha) for linha in resultado]


# Lista de oportunidades comerciais
@router.get("/negocios")
def listar_negocios():

    consulta = text(f"""
        SELECT
            n.id,
            e.nome AS empresa,
            c.nome AS etapa,
            u.nome AS responsavel,
            n.origem,
            n.valor_mensal_proposto AS valor,
            n.plano_proposto,
            n.criado_em,
            n.fechado_em,
            n.motivo_perda,
            {negocio_estagnado("n.", "c.")} AS estagnado

        FROM negocios n

        JOIN empresas e ON n.empresa_id = e.id
        JOIN colunas c ON n.coluna_id = c.id

        LEFT JOIN usuarios u
            ON n.responsavel_id = u.id

        ORDER BY n.criado_em DESC
    """)

    with engine.connect() as conexao:
        resultado = conexao.execute(consulta).mappings().all()

    return [
        {**linha, "estagnado": bool(linha["estagnado"])}
        for linha in resultado
    ]

    # Estrutura da movimentação comercial
class MovimentacaoNegocio(BaseModel):
    coluna_id: int
    motivo_perda: str | None = None


# Movimentação entre etapas do funil
@router.patch("/negocios/{negocio_id}/etapa")
def movimentar_negocio(
    negocio_id: int,
    dados: MovimentacaoNegocio,
    usuario: dict = Depends(usuario_atual)
):

    with engine.begin() as conexao:

        # Localização da oportunidade atual
        negocio = conexao.execute(text("""
            SELECT
                n.id,
                n.coluna_id,
                c.tipo
            FROM negocios n
            JOIN colunas c ON c.id = n.coluna_id
            WHERE n.id = :id
            AND c.quadro = 'Comercial'
            FOR UPDATE
        """), {"id": negocio_id}).mappings().first()

        if negocio is None:
            raise HTTPException(404, "Negócio não encontrado.")

        # Validação da etapa de destino
        destino = conexao.execute(text("""
            SELECT id, nome, tipo
            FROM colunas
            WHERE id = :id
            AND quadro = 'Comercial'
        """), {
            "id": dados.coluna_id
        }).mappings().first()

        if destino is None:
            raise HTTPException(400, "Etapa inválida.")

        coluna_anterior = negocio["coluna_id"]

        if coluna_anterior == dados.coluna_id:
            return {"mensagem": "O negócio já está nesta etapa."}

        # Preservação de negócios concluídos
        if negocio["tipo"] in ("ganha", "perdida"):
            raise HTTPException(
                409,
                "Negócios encerrados não podem ser movimentados."
            )

        # O ganho só acontece pelo fechamento, que cria cliente e
        # contrato na mesma operação (RN-31)
        if destino["tipo"] == "ganha":
            raise HTTPException(
                409,
                "Para registrar o ganho, use o fechamento do negócio, "
                "que cria o cliente e o contrato."
            )

        motivo = (dados.motivo_perda or "").strip()

        # Justificativa obrigatória para perdas
        if destino["tipo"] == "perdida" and not motivo:
            raise HTTPException(
                400,
                "Informe o motivo da perda."
            )

        # Atualização da oportunidade
        conexao.execute(text("""
            UPDATE negocios
            SET
                coluna_id = :coluna_id,
                atualizado_em = NOW(),
                fechado_em = CASE
                    WHEN :tipo IN ('ganha', 'perdida')
                    THEN CURRENT_DATE()
                    ELSE NULL
                END,
                motivo_perda = :motivo
            WHERE id = :negocio_id
        """), {
            "coluna_id": dados.coluna_id,
            "tipo": destino["tipo"],
            "motivo": motivo if destino["tipo"] == "perdida" else None,
            "negocio_id": negocio_id
        })

        # Registro do histórico de movimentação
        movimento_id = proximo_id(
            conexao, "negocio_movimentos"
        )

        conexao.execute(text("""
            INSERT INTO negocio_movimentos (
                id,
                negocio_id,
                de_coluna_id,
                para_coluna_id,
                usuario_id,
                movido_em
            )
            VALUES (
                :id,
                :negocio_id,
                :de_coluna,
                :para_coluna,
                :usuario_id,
                NOW()
            )
        """), {
            "id": movimento_id,
            "usuario_id": usuario["id"],
            "negocio_id": negocio_id,
            "de_coluna": coluna_anterior,
            "para_coluna": dados.coluna_id
        })

    return {
        "mensagem": "Negócio movimentado com sucesso!",
        "negocio_id": negocio_id,
        "etapa": destino["nome"]
    }# Fechamento do negócio: ganho + cliente + contrato (RN-31)
class FechamentoNegocio(BaseModel):
    plano_id: int
    gestor_id: int | None = None
    inicio_em: date = Field(default_factory=date.today)
    dia_vencimento: int = Field(default=10, ge=1, le=28)
    contato_nome: str | None = Field(default=None, max_length=150)
    contato_whatsapp: str | None = Field(default=None, max_length=30)


@router.post("/negocios/{negocio_id}/fechar")
def fechar_negocio(
    negocio_id: int,
    dados: FechamentoNegocio,
    usuario: dict = Depends(usuario_atual)
):

    whatsapp = normalizar_whatsapp(dados.contato_whatsapp)

    with engine.begin() as conexao:

        # A trava da linha faz o segundo clique esperar o primeiro e,
        # em seguida, ver o negócio já encerrado
        negocio = conexao.execute(text("""
            SELECT n.id, n.empresa_id, n.coluna_id, c.tipo
            FROM negocios n
            JOIN colunas c ON c.id = n.coluna_id
            WHERE n.id = :id
            AND c.quadro = 'Comercial'
            FOR UPDATE
        """), {"id": negocio_id}).mappings().first()

        if negocio is None:
            raise HTTPException(404, "Negócio não encontrado.")

        if negocio["tipo"] != "aberta":
            raise HTTPException(409, "Este negócio já foi encerrado.")

        coluna_ganha = conexao.execute(text("""
            SELECT id FROM colunas
            WHERE quadro = 'Comercial' AND tipo = 'ganha'
            ORDER BY ordem
            LIMIT 1
        """)).scalar()

        if coluna_ganha is None:
            raise HTTPException(400, "Funil comercial sem etapa de ganho.")

        conferir_gestor(conexao, dados.gestor_id)

        # Um cliente por empresa: trava para dois fechamentos da mesma
        # empresa não criarem dois clientes
        conexao.execute(text("""
            SELECT ultimo_id FROM controle_ids
            WHERE tabela = 'empresas'
            FOR UPDATE
        """)).scalar_one()

        existente = conexao.execute(text("""
            SELECT id, status FROM clientes
            WHERE empresa_id = :empresa_id
            ORDER BY id
            LIMIT 1
        """), {"empresa_id": negocio["empresa_id"]}).mappings().first()

        if existente is not None and existente["status"] != "ativo":
            # Reativação de cliente cancelado depende de regra da GV5
            raise HTTPException(
                409,
                "Esta empresa já foi cliente e está com o cadastro "
                f"{existente['status']}. A reativação ainda não é feita "
                "pelo sistema."
            )

        # Ganho registrado como nas demais movimentações
        conexao.execute(text("""
            UPDATE negocios
            SET coluna_id = :coluna, atualizado_em = NOW(),
                fechado_em = CURRENT_DATE(), motivo_perda = NULL
            WHERE id = :id
        """), {"coluna": coluna_ganha, "id": negocio_id})

        movimento_id = proximo_id(conexao, "negocio_movimentos")

        conexao.execute(text("""
            INSERT INTO negocio_movimentos
            (id, negocio_id, de_coluna_id, para_coluna_id,
             usuario_id, movido_em)
            VALUES (:id, :negocio, :de, :para, :usuario, NOW())
        """), {
            "id": movimento_id,
            "negocio": negocio_id,
            "de": negocio["coluna_id"],
            "para": coluna_ganha,
            "usuario": usuario["id"]
        })

        if existente is not None:
            return {
                "mensagem": "Negócio registrado como ganho. A empresa já "
                            "é cliente ativo; nenhum contrato novo foi "
                            "criado.",
                "cliente_id": existente["id"],
                "cliente_novo": False
            }

        cliente_id = inserir_cliente_com_contrato(
            conexao,
            empresa_id=negocio["empresa_id"],
            gestor_id=dados.gestor_id,
            inicio_em=dados.inicio_em,
            contato_nome=(dados.contato_nome or "").strip() or None,
            contato_whatsapp=whatsapp,
            plano_id=dados.plano_id,
            dia_vencimento=dados.dia_vencimento,
            negocio_id=negocio_id
        )

    return {
        "mensagem": "Negócio fechado. Cliente e contrato criados.",
        "cliente_id": cliente_id,
        "cliente_novo": True
    }


# Pesquisa de empresas para novas oportunidades
@router.get("/empresas")
def pesquisar_empresas(busca: str = ""):

    if len(busca.strip()) < 2:
        return []

    with engine.connect() as conexao:
        resultado = conexao.execute(text("""
            SELECT id, nome, cidade, atividade
            FROM empresas
            WHERE nome LIKE :busca
            ORDER BY nome
            LIMIT 20
        """), {
            "busca": f"%{busca.strip()}%"
        }).mappings().all()

    return [dict(registro) for registro in resultado]


# Estrutura de uma nova oportunidade
class NovoNegocio(BaseModel):
    empresa_id: int
    responsavel_id: int | None = None
    origem: str | None = None
    valor_mensal_proposto: Decimal = Field(
        default=Decimal("0"),
        ge=0,
        max_digits=14,
        decimal_places=2
    )
    plano_proposto: str | None = None


# Cadastro de oportunidade comercial
@router.post("/negocios", status_code=201)
def cadastrar_negocio(
    dados: NovoNegocio,
    usuario: dict = Depends(usuario_atual)
):

    with engine.begin() as conexao:

        # Validação da empresa
        empresa = conexao.execute(text("""
            SELECT id
            FROM empresas
            WHERE id = :id
        """), {"id": dados.empresa_id}).scalar()

        if empresa is None:
            raise HTTPException(404, "Empresa não encontrada.")

        # Validação do responsável
        if dados.responsavel_id is not None:
            responsavel = conexao.execute(text("""
                SELECT id
                FROM usuarios
                WHERE id = :id
                AND ativo = 1
            """), {"id": dados.responsavel_id}).scalar()

            if responsavel is None:
                raise HTTPException(400, "Responsável inválido.")

        # Identificação da primeira etapa
        coluna_id = conexao.execute(text("""
            SELECT id
            FROM colunas
            WHERE quadro = 'Comercial'
            AND tipo = 'aberta'
            ORDER BY ordem
            LIMIT 1
        """)).scalar()

        if coluna_id is None:
            raise HTTPException(400, "Funil comercial não configurado.")

        # Geração do identificador
        negocio_id = proximo_id(conexao, "negocios")

        # Inserção da oportunidade
        conexao.execute(text("""
            INSERT INTO negocios (
                id,
                empresa_id,
                coluna_id,
                responsavel_id,
                origem,
                valor_mensal_proposto,
                plano_proposto,
                criado_em,
                atualizado_em
            )
            VALUES (
                :id,
                :empresa_id,
                :coluna_id,
                :responsavel_id,
                :origem,
                :valor,
                :plano,
                NOW(),
                NOW()
            )
        """), {
            "id": negocio_id,
            "empresa_id": dados.empresa_id,
            "coluna_id": coluna_id,
            "responsavel_id": dados.responsavel_id,
            "origem": dados.origem,
            "valor": dados.valor_mensal_proposto,
            "plano": dados.plano_proposto
        })

        # Histórico inicial da oportunidade
        movimento_id = proximo_id(
            conexao, "negocio_movimentos"
        )

        conexao.execute(text("""
            INSERT INTO negocio_movimentos (
                id,
                negocio_id,
                de_coluna_id,
                para_coluna_id,
                usuario_id,
                movido_em
            )
            VALUES (
                :id,
                :negocio_id,
                NULL,
                :coluna_id,
                :usuario_id,
                NOW()
            )
        """), {
            "id": movimento_id,
            "usuario_id": usuario["id"],
            "negocio_id": negocio_id,
            "coluna_id": coluna_id
        })

    return {
        "mensagem": "Oportunidade cadastrada com sucesso!",
        "negocio_id": negocio_id,
        "coluna_id": coluna_id
    }