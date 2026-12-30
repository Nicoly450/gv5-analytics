from fastapi import FastAPI, Depends
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from backend.database import engine
from backend.nuvem import NUVEM, publicar_tela

from backend.routers import (
    dashboard,
    marketing,
    comercial,
    clientes,
    tarefas,
    financeiro,
    estrategia,
    auth,
    usuarios
)


# Configuração principal

app = FastAPI(
    title="GV5 Analytics API",
    description=(
        "API de gestão comercial e inteligência de dados"
    ),
    version="1.0.0",

    # A documentação interativa fica disponível somente no ambiente local
    docs_url=None if NUVEM else "/docs",
    redoc_url=None if NUVEM else "/redoc",
    openapi_url=None if NUVEM else "/openapi.json"
)


# Rota inicial
# Na nuvem, este endereço apresenta a interface.

if not NUVEM:

    @app.get("/")
    def inicio():

        return {
            "mensagem": "GV5 Analytics API em funcionamento!"
        }


# Verificação da conexão
# Pública e sob /api, como as demais rotas: o atalho da demonstração a usa
# para saber se o sistema está pronto. Não revela nenhum dado.

@app.get("/api/health")
def verificar_conexao():

    try:
        with engine.connect() as conexao:
            conexao.execute(text("SELECT 1"))
    except SQLAlchemyError:
        return JSONResponse(
            status_code=503,
            content={"api": "online", "banco_de_dados": "indisponível"}
        )

    return {
        "api": "online",
        "banco_de_dados": "conectado"
    }


# Autenticação

app.include_router(auth.router)


# Gestão de usuários

app.include_router(
    usuarios.router,

    dependencies=[
        Depends(auth.exigir_administrador)
    ]
)


# Dashboard executivo

app.include_router(
    dashboard.router,

    dependencies=[
        Depends(auth.exigir_perfis())
    ]
)


# CRM de clientes

app.include_router(
    clientes.router,

    dependencies=[
        Depends(
            auth.exigir_perfis(
                "SDR",
                "Closer",
                "Gestor de delivery"
            )
        )
    ]
)


# Comercial e vendas

app.include_router(
    comercial.router,

    dependencies=[
        Depends(
            auth.exigir_perfis(
                "SDR",
                "Closer"
            )
        )
    ]
)


# Marketing

app.include_router(
    marketing.router,

    dependencies=[
        Depends(
            auth.exigir_perfis(
                "Gestor de tráfego",
                "Social media"
            )
        )
    ]
)


# Financeiro

app.include_router(
    financeiro.router,

    dependencies=[
        Depends(auth.exigir_perfis())
    ]
)


# Gestão de tarefas

app.include_router(
    tarefas.router,

    dependencies=[
        Depends(
            auth.exigir_perfis(
                "SDR",
                "Closer",
                "Gestor de tráfego",
                "Social media",
                "Designer",
                "Gestor de delivery"
            )
        )
    ]
)


# Inteligência estratégica

app.include_router(
    estrategia.router,

    dependencies=[
        Depends(auth.exigir_perfis())
    ]
)


# Interface web

if NUVEM:
    publicar_tela(app)
