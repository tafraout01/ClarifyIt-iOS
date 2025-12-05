#!/usr/bin/env bash

set -euo pipefail

usage() {
  echo "Usage: $0 user@host:/path OR $0 user@host /remote/path [--skip-build]" >&2
  exit 1
}

REMOTE_SPEC=""
REMOTE_PATH=""
SKIP_BUILD="false"

case "$#" in
  1)
    # Accept combined scp-style spec user@host:/path
    if [[ "$1" == *:* ]]; then
      REMOTE_SPEC="${1%%:*}"
      REMOTE_PATH="${1#*:}"
    else
      usage
    fi
    ;;
  2|3)
    REMOTE_SPEC="$1"
    REMOTE_PATH="$2"
    ;;
  *)
    usage
    ;;
esac

if [[ -z "$REMOTE_SPEC" || -z "$REMOTE_PATH" ]]; then
  usage
fi

if [[ "$#" -eq 3 ]]; then
  if [[ "$3" == "--skip-build" ]]; then
    SKIP_BUILD="true"
  else
    echo "Unknown option: $3" >&2
    usage
  fi
fi

for cmd in npm rsync scp; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Error: '$cmd' is required but not installed or not on PATH." >&2
    exit 2
  fi
done

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

if [[ "$SKIP_BUILD" != "true" ]]; then
  echo "🔨 Building production bundle..."
  npm run build
fi

if [[ ! -d "dist" ]]; then
  echo "Error: dist/ directory not found. Run 'npm run build' first." >&2
  exit 3
fi

echo "🚚 Syncing dist/ to $REMOTE_SPEC:$REMOTE_PATH ..."
rsync -avz --delete dist/ "${REMOTE_SPEC}:${REMOTE_PATH%/}/"

if [[ -f ".htaccess" ]]; then
  echo "📄 Uploading .htaccess ..."
  scp .htaccess "${REMOTE_SPEC}:${REMOTE_PATH%/}/.htaccess"
else
  echo "⚠️  Warning: .htaccess file not found in project root; skipping upload."
fi

echo "✅ Deployment complete."
echo "Remote: ${REMOTE_SPEC}:${REMOTE_PATH%/}"
echo "Remember to reload Apache if configuration changes: sudo systemctl restart apache2"

