# Interface web

FROM node:26-slim AS tela

WORKDIR /tela

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY frontend/ ./
RUN npm run build


# API e interface em um único serviço

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    MALLOC_ARENA_MAX=2 \
    TZ=America/Sao_Paulo \
    GV5_NUVEM=1 \
    GV5_COOKIE_SECURE=1

WORKDIR /app

COPY requirements-api.txt ./
RUN pip install --no-cache-dir -r requirements-api.txt

# Interrompe o build se o fuso de Brasília não estiver disponível
RUN python -c "import time; assert time.timezone == 10800, time.tzname"

COPY backend/ ./backend/
COPY --from=tela /tela/dist ./frontend/dist

RUN useradd --system --no-create-home gv5
USER gv5

EXPOSE 8000

CMD ["sh", "-c", "exec python -m uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000} --no-server-header"]
