#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if [ ! -f "local-config.json" ]; then
  echo "local-config.json not found"
  exit 1
fi

if [ ! -d ".venv" ]; then
  python3 -m venv .venv
fi

source .venv/bin/activate

if ! python -c "import requests" >/dev/null 2>&1; then
  python -m pip install --upgrade pip requests
fi

CONFIG="$(python -c 'import json; print(json.dumps(json.load(open("local-config.json", encoding="utf-8")), ensure_ascii=False))')" python main.py
