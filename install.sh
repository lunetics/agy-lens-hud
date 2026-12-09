#!/bin/sh
set -eu
ROOT=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
chmod +x "$ROOT/hooks/status-line.sh" "$ROOT/scripts/statusline.mjs" "$ROOT/scripts/install.mjs" "$ROOT/scripts/uninstall.mjs" "$ROOT/bin/agy-lens-hud.mjs" 2>/dev/null || true

NODE_BIN=""
if command -v node >/dev/null 2>&1; then
  NODE_BIN=$(command -v node)
else
  for candidate in \
    "$HOME/.local/share/fnm/aliases/default/bin/node" \
    "$HOME/Library/Application Support/fnm/aliases/default/bin/node" \
    "$HOME/.volta/bin/node" \
    "/opt/homebrew/bin/node" \
    "/usr/local/bin/node" \
    "$HOME/Library/Application Support/Antigravity/bin/agy-node" \
    "$HOME/.config/Antigravity/bin/agy-node"; do
    if [ -x "$candidate" ]; then
      NODE_BIN="$candidate"
      break
    fi
  done
fi

if [ -z "$NODE_BIN" ]; then
  printf '%s\n' 'Node.js 18+ not found. Please install Node.js or start Antigravity first.' >&2
  exit 1
fi

exec "$NODE_BIN" "$ROOT/scripts/install.mjs" "$@"
