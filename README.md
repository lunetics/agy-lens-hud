<div align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="Agy Lens HUD Logo" />
  <h1>Agy Lens HUD</h1>
  <p><strong>Zero-dependency Antigravity CLI HUD for context, skills, MCP, rules observability &amp; silent alerts.</strong></p>
  <p>
    <a href="https://github.com/shixiaoding/agy-lens-hud/releases"><img src="https://img.shields.io/github/v/release/shixiaoding/agy-lens-hud?label=Release&color=0284c7" height="20" alt="Release" /></a>
    <img src="https://img.shields.io/badge/dependencies-0-16a34a" height="20" alt="Zero Dependencies" />
    <img src="https://img.shields.io/badge/Node.js-%3E%3D18-339933" height="20" alt="Node.js >= 18" />
    <img src="https://img.shields.io/badge/Platform-macOS%20%7C%20Linux%20%7C%20Windows-475569" height="20" alt="Platform" />
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-0f172a" height="20" alt="MIT License" /></a>
  </p>
  <p><strong>English</strong> | <a href="README.zh-CN.md">简体中文</a></p>
</div>

<p align="center">
  <img src="assets/preview.svg" alt="Agy Lens HUD terminal preview showing Full mode, Silent Alerts, Compact mode, and 4 TrueColor themes" width="100%" />
</p>

---

## Why Agy Lens HUD?

Great statuslines already exist for Google Antigravity CLI (`agy`) if you want quota dashboards or Powerline capsules. **Agy Lens HUD** takes a deliberately different angle: **agent observability with zero visual noise**.

When you run dozens of local Skills, MCP servers, workspace rules (`AGENTS.md`, `CLAUDE.md`), and Git worktrees, the real questions while coding are:

1. **What capabilities are loaded, and which Skill / MCP did this turn actually trigger?**
2. **Is my context quietly approaching a compaction cliff or losing prompt cache?**
3. **Is my current 5-hour burn pace going to exhaust quota before reset?**
4. **Am I editing inside a linked Git worktree, and which exact branch suffix am I on?**

| Capability | What Agy Lens HUD does |
| :--- | :--- |
| **Skills / MCP / Plugins / Rules** | Counts loaded capabilities across all standard roots, detects workspace stack & rule files, and **highlights active skills & MCP servers triggered in the current session** |
| **3 hot-switchable densities** | `compact` (1 line for split panes), `medium` (2 lines), `full` (3 lines, default) + optional blank spacer lines (`gap 0/1`) |
| **4 original 24-bit TrueColor themes** | `slate` (default dark), `amber` (warm low-blue-light), `mint` (aurora emerald), `light` (high-contrast for light terminals) |
| **Silent, threshold-driven alerts** | Zero noise during normal turns; lights up only on soft compaction (`>= 200K`), prompt cache drop (`< 30%`), or 5h burn-rate exhaustion ETA |
| **Smart Git & narrow-terminal layout** | `[worktree]` prefix for linked worktrees, full branch names on wide terminals, middle-ellipsis preserving suffixes on narrow screens, priority-based folding |
| **Zero-dependency & ~30ms** | Pure Node.js ESM (`>= 18`), no `npm install`, no network calls, no SQLite locking, always exits `0` on ticks |

---

## Install

Requires **Antigravity CLI (`agy`)** and **Node.js 18+** (automatically discovers `PATH`, `fnm`, `nvm`, `volta`, `mise`, `asdf`, `nodenv`, Homebrew, or Antigravity's bundled `agy-node`).

### Option 1: Install via `agy plugin install` (recommended)
```sh
agy plugin install https://github.com/shixiaoding/agy-lens-hud
sh ~/.gemini/config/plugins/agy-lens-hud/install.sh
```

### Option 2: Direct one-shot via `npx` (no clone needed)
```sh
npx github:shixiaoding/agy-lens-hud init
```

### Option 3: Clone locally
```sh
git clone https://github.com/shixiaoding/agy-lens-hud.git
cd agy-lens-hud
sh ./install.sh            # macOS / Linux
# node scripts/install.mjs   # Windows
```

The installer copies runtime files into a stable directory (`~/.gemini/antigravity-cli/agy-lens-hud/`), backs up `settings.json` once to `settings.json.agy-lens-hud.bak`, preserves all existing settings, and wires `statusLine.command`.

> **Hot-refresh an open `agy` session**: press `Shift+Tab` or run `/statusline off` then `/statusline on`.

---

## Commands (Hot Reload, No Restart)

All subcommands take effect on the very next statusline refresh:

```sh
HUD=~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh

# Switch layout mode: compact (1) | medium (2) | full (3)
$HUD mode compact
$HUD mode medium
$HUD mode full

# Switch 24-bit TrueColor theme: slate | amber | mint | light
$HUD theme amber

# Switch icon preset: unicode (default, zero-tofu) | plain (ASCII) | nerd (Nerd Font)
$HUD icons unicode

# Switch UI language: zh-CN | en
$HUD lang en

# Toggle blank line between rows: 1 (spacious) | 0 (tight)
$HUD gap 1

# Run read-only diagnostics + live preview
$HUD doctor

# One-off per-session override without changing saved config
AGY_LENS_HUD_MODE=compact AGY_LENS_HUD_THEME=mint AGY_LENS_HUD_LANG=en agy
```

---

## Configuration

Saved at `~/.gemini/antigravity-cli/agy-lens-hud.json`:

| Key | Default | Description |
| :--- | :--- | :--- |
| `mode` | `"full"` | `"compact"` (1 line), `"medium"` (2 lines), or `"full"` (3 lines) |
| `lang` | `"zh-CN"` | `"zh-CN"` or `"en"` |
| `theme` | `"slate"` | `"slate"`, `"amber"`, `"mint"`, or `"light"` |
| `icons` | `"unicode"` | `"unicode"` (safe everywhere), `"plain"` (ASCII), or `"nerd"` (Nerd Font) |
| `rowGap` | `1` | `1` inserts a blank spacer line between rows in `medium`/`full`; `0` disables |
| `compactWarnTokens` | `200000` | Context token count for soft `/compact` reminder (`0` disables) |
| `cacheLowPct` | `30` | Highlight prompt cache hit rate when below this % on `>= 20K` context (`0` disables) |
| `quotaBurnWarn` | `true` | Enable 5h quota exhaustion ETA when burn pace exceeds remaining reset window |
| `quotaBurnThresholdPct` | `70` | Only display 5h burn-rate alert when remaining quota is below this % |

---

## Privacy, Safety & Architecture

- **Zero network requests & zero telemetry**: Reads only `stdin` JSON from `agy`, local skill/plugin/MCP directory metadata, `.git/HEAD`, and the current session's `transcript.jsonl` (mtime/size cached).
- **Never touches `conversations/*.db`**: Avoids SQLite `-shm`/`-wal` contention and cross-version schema breakage.
- **Never triggers `agy`'s 30-error auto-disable**: Every section is isolated in `try/catch` and normal statusline ticks always exit `0`.
- **Clean uninstall**:
  ```sh
  sh ./uninstall.sh          # Clears statusLine & removes runtime dir, keeps config
  sh ./uninstall.sh --purge  # Also deletes agy-lens-hud.json
  ```

---

## Troubleshooting

- **Statusline stays blank**: Run `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh doctor` to verify Node discovery and `settings.json`. If you use a custom Node path, set `AGY_LENS_HUD_NODE=/path/to/node`.
- **Quota appears a few seconds after launch**: Expected — `agy` renders the first statusline frame before its background quota fetch finishes, then pushes `.quota` on the next refresh.
- **Icons show as boxes**: Default `unicode` mode avoids Nerd Font PUA glyphs. If you enabled `icons nerd` without a Nerd Font, switch back with `$HUD icons unicode` or `$HUD icons plain`.
- **Inspect raw `agy` payload**: Run `AGY_LENS_HUD_DEBUG=1 agy` to log payloads to `/tmp/agy-lens-hud-debug.jsonl`.

---

## For AI Agents

1. Read this README and verify `plugin.json` has `"name": "agy-lens-hud"`.
2. Run `sh ./install.sh` on macOS/Linux (or `node scripts/install.mjs` on Windows). Never run `npm install` and never force-quit the user's running `agy` session.
3. Run `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh doctor` to verify `Node.js`, `Settings`, and `statusLine` all report `OK`.
4. Ask if the user prefers `zh-CN` or `en`, `full` / `medium` / `compact`, or another theme (`slate` / `amber` / `mint` / `light`), and remind them they can hot-refresh with `Shift+Tab`.

## Development

```sh
npm test          # Run zero-dep node:test suite
npm run doctor    # Run local diagnostics
npm run pack:release  # Build .tar.gz, .zip, and .sha256 in dist/
```

## License

[MIT](LICENSE)
