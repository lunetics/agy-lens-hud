#!/bin/sh
set -eu

SCRIPT_DIR=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
PLUGIN_ROOT=$(CDPATH='' cd -- "$SCRIPT_DIR/.." && pwd)
ENTRY="$PLUGIN_ROOT/scripts/statusline.mjs"

check_node() {
  candidate="$1"
  [ -n "$candidate" ] && [ -x "$candidate" ] || return 1
  ver=$("$candidate" -p "Number(process.versions.node.split('.')[0]) >= 18" 2>/dev/null || true)
  [ "$ver" = "true" ]
}

find_node() {
  override="${AGY_LENS_HUD_NODE:-${AGY_LENS_NODE:-}}"
  if [ -n "$override" ] && check_node "$override"; then
    printf '%s' "$override"
    return 0
  fi

  if command -v node >/dev/null 2>&1; then
    p=$(command -v node)
    if check_node "$p"; then
      printf '%s' "$p"
      return 0
    fi
  fi

  for candidate in \
    "$HOME/.local/share/fnm/aliases/default/bin/node" \
    "$HOME/Library/Application Support/fnm/aliases/default/bin/node" \
    "$HOME/.volta/bin/node" \
    "$HOME/.local/share/mise/shims/node" \
    "$HOME/.asdf/shims/node" \
    "$HOME/.nodenv/shims/node" \
    "/opt/homebrew/bin/node" \
    "/usr/local/bin/node" \
    "$HOME/.local/bin/node" \
    "/usr/bin/node"; do
    if check_node "$candidate"; then
      printf '%s' "$candidate"
      return 0
    fi
  done

  if [ -d "$HOME/.nvm/versions/node" ]; then
    for candidate in $(ls -1d "$HOME/.nvm/versions/node"/*/bin/node 2>/dev/null | sort -Vr); do
      if check_node "$candidate"; then
        printf '%s' "$candidate"
        return 0
      fi
    done
  fi

  case "$(uname -s)" in
    Darwin) agy_node="${ANTIGRAVITY_USER_DATA_DIR:-$HOME/Library/Application Support/Antigravity}/bin/agy-node" ;;
    *) agy_node="${ANTIGRAVITY_USER_DATA_DIR:-${XDG_CONFIG_HOME:-$HOME/.config}/Antigravity}/bin/agy-node" ;;
  esac
  if check_node "$agy_node"; then
    printf '%s' "$agy_node"
    return 0
  fi

  return 1
}

NODE_BIN=$(find_node || true)
if [ -z "$NODE_BIN" ]; then
  if [ $# -gt 0 ]; then
    printf '%s\n' 'agy-lens-hud: Node.js 18+ not found. Install Node.js or set AGY_LENS_HUD_NODE.' >&2
    exit 127
  fi
  printf '\n'
  exit 0
fi

exec "$NODE_BIN" "$ENTRY" "$@"
