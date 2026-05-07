#!/bin/bash
# Script de desenvolvimento — sobe backend (FastAPI) e frontend (Vite) juntos.
# Robusto contra: portas ocupadas, paths relativos, falhas parciais.
set -u
set -o pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

BACKEND_PORT="${BACKEND_PORT:-8000}"
FRONTEND_PORT="${FRONTEND_PORT:-5173}"

echo "🚀 Iniciando ambiente de desenvolvimento..."
echo "   Raiz do projeto: $ROOT_DIR"

kill_port() {
    local port="$1"
    local pids
    pids=$(lsof -ti tcp:"$port" 2>/dev/null || true)
    if [ -n "$pids" ]; then
        echo "🧹 Liberando porta $port (PIDs: $pids)..."
        kill -9 $pids 2>/dev/null || true
        sleep 1
    fi
}

kill_port "$BACKEND_PORT"
kill_port "$FRONTEND_PORT"

if [ ! -d "$ROOT_DIR/backend" ]; then
    echo "❌ Diretório backend/ não encontrado em $ROOT_DIR" >&2
    exit 1
fi

if [ ! -d "$ROOT_DIR/frontend" ]; then
    echo "❌ Diretório frontend/ não encontrado em $ROOT_DIR" >&2
    exit 1
fi

if [ ! -f "$ROOT_DIR/frontend/package.json" ]; then
    echo "❌ frontend/package.json não encontrado. Rode: npm init em frontend/ ou recrie o projeto Vite." >&2
    exit 1
fi

if [ ! -d "$ROOT_DIR/.venv" ]; then
    echo "📦 Criando virtualenv com uv..."
    (cd "$ROOT_DIR" && uv venv) || { echo "❌ Falha ao criar virtualenv" >&2; exit 1; }
fi

echo "📦 Instalando dependências do backend..."
(cd "$ROOT_DIR" && uv pip install -r backend/requirements.txt) \
    || { echo "❌ Falha ao instalar dependências do backend" >&2; exit 1; }

echo "📦 Instalando dependências do frontend..."
(cd "$ROOT_DIR/frontend" && npm install) \
    || { echo "❌ Falha ao instalar dependências do frontend" >&2; exit 1; }

echo "🟢 Iniciando backend em :$BACKEND_PORT..."
# shellcheck disable=SC1091
source "$ROOT_DIR/.venv/bin/activate"
(cd "$ROOT_DIR" && uvicorn backend.main:app --reload --port "$BACKEND_PORT") &
BACKEND_PID=$!

echo "🟣 Iniciando frontend em :$FRONTEND_PORT..."
(cd "$ROOT_DIR/frontend" && npm run dev -- --port "$FRONTEND_PORT") &
FRONTEND_PID=$!

cleanup() {
    echo ""
    echo "🛑 Encerrando serviços..."
    kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
    wait "$BACKEND_PID" 2>/dev/null || true
    wait "$FRONTEND_PID" 2>/dev/null || true
    kill_port "$BACKEND_PORT"
    kill_port "$FRONTEND_PORT"
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

echo ""
echo "✅ Servidores rodando:"
echo "   Backend:  http://localhost:$BACKEND_PORT"
echo "   Frontend: http://localhost:$FRONTEND_PORT"
echo ""
echo "   Pressione Ctrl+C para parar tudo"

wait
