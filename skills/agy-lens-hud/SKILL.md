---
name: agy-lens-hud
description: Install, configure (interactive TUI or subcommands), switch layout modes (compact 1-line / medium 2-line / full 3-line), switch 24-bit TrueColor themes (slate / amber / mint / light), customize progress bars (5 styles × 3 sizes × spacing), toggle optional telemetry/idle badges, switch language (auto / en / zh-CN / zh-Hant / ja / ko), or diagnose Agy Lens HUD for Antigravity CLI.
---

# Agy Lens HUD Skill

Use this skill when the user wants to set up, customize, diagnose, or remove **Agy Lens HUD** in Antigravity CLI (`agy`).

## Plugin Root

Locate the plugin root containing `plugin.json` with `"name": "agy-lens-hud"` (typically `~/.gemini/config/plugins/agy-lens-hud/` or the cloned repo), or use the installed runtime at `~/.gemini/antigravity-cli/agy-lens-hud/`.

## Common Operations

1. **Install / Wire into `agy` CLI**:
   - macOS / Linux: `sh <plugin-root>/install.sh`
   - Windows: `node <plugin-root>\scripts\install.mjs`
   - Copies runtime files to `~/.gemini/antigravity-cli/agy-lens-hud/`, backs up `settings.json` once to `settings.json.agy-lens-hud.bak`, preserves all existing settings, and wires `statusLine.command`.
   - Never run `npm install` (zero dependencies) and never force-quit the user's running `agy` session; tell them to press `Shift+Tab` or toggle `/statusline off` -> `/statusline on`.

2. **Switch Mode (hot reload, no restart)**:
   - `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh mode compact` (1-line)
   - `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh mode medium` (2-line)
   - `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh mode full` (3-line, default)

3. **Switch 24-bit TrueColor Theme**:
   - `slate` (default dark slate) | `amber` (warm night) | `mint` (fresh aurora) | `light` (light terminal)
   - `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh theme <name>`

4. **Interactive Config & Customization**:
   - Interactive TUI & config file helpers: `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh config` (`config path` | `config show` | `config reset`)
   - Icons: `icons unicode` (default, zero-tofu) | `icons plain` | `icons nerd`
   - Bar style: `bar blocks` (default `■▪`) | `bar dots` (`●○`) | `bar pill` (`◖■◗`) | `bar solid` (75% uniform `▆▆`) | `bar line` (`━─`)
   - Bar size & spacing: `bar-size sm|md|lg` (default `md`), `bar-gap 0|1` (default `0` connected; `1` spaced on `blocks`/`dots`/`solid`)
   - Telemetry (default off): `perf on` / `perf off` (session `in/cached/out` tokens + API latency & `tok/s`)
   - Idle badge (default off): `idle on` / `idle off`
   - Language: `lang auto` (default: adapts to system locale, falls back to `en`) | `lang en` | `lang zh-CN` | `lang zh-Hant` | `lang ja` | `lang ko`
   - Row gap: `gap 0` (default, compact natural line spacing) | `gap 1` (1 blank line between rows)

5. **Run Diagnostics (`doctor`)**:
   - `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh doctor`

6. **Tune Silent Alert Thresholds**:
   - Edit `~/.gemini/antigravity-cli/agy-lens-hud.json` (merge keys, never drop unrelated keys; or run `config path` / `config show` / `config reset`):
     - `slowTurnSec` (default `15`, `0` disables)
     - `compactWarnTokens` (default `200000`, `0` disables)
     - `cacheLowPct` (default `30`, `0` disables)
     - `quotaBurnWarn` (`true` / `false`)
     - `quotaBurnThresholdPct` (default `70`)

7. **Uninstall**:
   - `sh <plugin-root>/uninstall.sh` (add `--purge` to also remove `agy-lens-hud.json`).
