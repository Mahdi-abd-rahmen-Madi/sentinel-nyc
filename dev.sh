#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_PORT="${FRONTEND_PORT:-5173}"

echo "=========================================="
echo "  SENTINEL NYC — Local Dev Server"
echo "=========================================="
echo "  URL: http://localhost:${FRONTEND_PORT}"
echo "=========================================="

cd "$ROOT_DIR/frontend"
if [[ ! -d node_modules ]]; then
  echo "Installing frontend dependencies..."
  npm install
fi

exec npm run dev -- --port "$FRONTEND_PORT"
