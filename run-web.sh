#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if [ ! -d ".venv" ]; then
  python3 -m venv .venv
fi

source .venv/bin/activate

if ! python -c "import requests" >/dev/null 2>&1; then
  python -m pip install --upgrade pip requests
fi

HOST="${HOST:-127.0.0.1}"
PORT="${PORT:-8000}"

python server.py --host "$HOST" --port "$PORT"
