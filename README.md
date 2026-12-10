<div align="center">
  <img src="https://raw.githubusercontent.com/shixiaoding/agy-lens-hud/main/assets/logo.svg" width="72" height="72" alt="Agy Lens HUD Logo" />
  <h1>Agy Lens HUD</h1>
  <p><strong>Zero-dependency Antigravity CLI HUD — context, skills, MCP &amp; rules observability, customizable meters, 5 languages, and silent alerts.</strong></p>
  <p>
    <a href="https://www.npmjs.com/package/agy-lens-hud"><img src="https://img.shields.io/npm/v/agy-lens-hud?label=npm&color=cb3837" height="20" alt="npm version" /></a>
    <a href="https://github.com/shixiaoding/agy-lens-hud/releases"><img src="https://img.shields.io/github/v/release/shixiaoding/agy-lens-hud?label=Release&color=0284c7" height="20" alt="GitHub Release" /></a>
    <a href="https://github.com/shixiaoding/agy-lens-hud/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/shixiaoding/agy-lens-hud/ci.yml?branch=main&label=CI" height="20" alt="CI" /></a>
    <img src="https://img.shields.io/badge/Node.js-%3E%3D18-339933" height="20" alt="Node.js >= 18" />
    <a href="https://github.com/shixiaoding/agy-lens-hud/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-0f172a" height="20" alt="MIT License" /></a>
  </p>
  <p>
    <strong>English</strong> |
    <a href="https://github.com/shixiaoding/agy-lens-hud/blob/main/docs/README.zh-CN.md">简体中文</a> |
    <a href="https://github.com/shixiaoding/agy-lens-hud/blob/main/docs/README.zh-Hant.md">繁體中文</a> |
    <a href="https://github.com/shixiaoding/agy-lens-hud/blob/main/docs/README.ja.md">日本語</a> |
    <a href="https://github.com/shixiaoding/agy-lens-hud/blob/main/docs/README.ko.md">한국어</a>
  </p>
</div>

<p align="center">
  <img src="https://raw.githubusercontent.com/shixiaoding/agy-lens-hud/main/assets/preview.svg" alt="Agy Lens HUD v0.2 terminal preview showing high-contrast themes, 5 customizable bar styles, silent alerts, and compact mode" width="100%" />
</p>

---

## Quick Start

Requires **Antigravity CLI (`agy`)** and **Node.js 18+** (automatically discovers `PATH`, `fnm`, `nvm`, `volta`, `mise`, `asdf`, `nodenv`, Homebrew, or Antigravity's bundled `agy-node`).

```sh
# Recommended: global install (enables the short `agy-lens` CLI)
npm i -g agy-lens-hud
agy-lens init

# Or one-shot without installing globally
npx -y agy-lens-hud init
```

<details>
<summary>Alternative install methods (<code>agy plugin install</code> or clone from source)</summary>

```sh
# Option A: Install as an agy plugin
agy plugin install https://github.com/shixiaoding/agy-lens-hud
sh ~/.gemini/config/plugins/agy-lens-hud/install.sh

# Option B: Clone locally
git clone https://github.com/shixiaoding/agy-lens-hud.git
cd agy-lens-hud
sh ./install.sh            # macOS / Linux
# node scripts/install.mjs   # Windows
```

</details>

The installer copies runtime files into a stable directory (`~/.gemini/antigravity-cli/agy-lens-hud/`), backs up `settings.json` once to `settings.json.agy-lens-hud.bak`, preserves all existing settings, and wires `statusLine.command`. To **upgrade** later while keeping your `agy-lens-hud.json`, just re-run `npx -y agy-lens-hud@latest init` (or `npm i -g agy-lens-hud@latest && agy-lens init`).

> **Refresh an open `agy` session immediately**: press `Shift+Tab`, or run `/statusline off` → `/statusline on`.

---

## Highlights

Built for a natural, low-noise terminal feel—focused on **agent observability** rather than heavy Powerline blocks:

| Capability | What Agy Lens HUD does |
| :--- | :--- |
| **Skills / MCP / Plugins / Rules** | Counts loaded capabilities across all standard roots, detects workspace stack & rule files (`AGENTS.md`, `CLAUDE.md`, `.cursorrules`), and **highlights skills & MCP servers triggered in the current session** |
| **5 bar styles × 3 sizes × spacing** | Zero-Nerd-Font meters (`blocks`, `dots`, `pill`, `solid`, `line`), `sm`/`md`/`lg` widths, and connected or spaced cells |
| **4 high-contrast 24-bit themes** | Warm/cool alternating palettes (`slate`, `amber`, `mint`, `light`) for instant scanning without background clutter |
| **5-language auto-detection** | `lang: "auto"` adapts to system locale (`en`, `zh-CN`, `zh-Hant`, `ja`, `ko`; falls back to English) |
| **Silent alerts & opt-in telemetry** | Quiet normally; lights up on soft compaction (`>= 200K`), cache drop (`< 30%`), or 5h burn-rate ETA; optional zero-SQLite `in/cached/out` tokens + API latency & `tok/s` (`perf on`) |
| **Zero dependencies & safe ticks** | Pure Node.js ESM (`>= 18`), incremental `transcript.jsonl` byte-offset scanning, cached Node discovery, never touches SQLite (`conversations/*.db`), always exits `0` |

---

## Meters & Layouts

### 5 Progress Bar Styles (Zero Nerd Font)

| Style | Preview (`62%`) | Connected (`barGap: 0`) | Spaced (`barGap: 1`) | Notes |
| :--- | :---: | :---: | :---: | :--- |
| `blocks` *(default)* | `■■■■■▪▪▪` | Yes | Yes | Crisp geometric ticks |
| `dots` | `●●●●●○○○` | Yes | Yes | Circular dot matrix |
| `pill` | `◖■■■■■■◗` | Always connected | — | Rounded end caps, no Nerd Font needed |
| `solid` | `▆▆▆▆▆▆▆▆` | Yes | Yes | Uniform 75% bar with recessed track color |
| `line` | `━━━━━───` | Always connected | — | Minimal hairline bar |

Sizes: `sm` (`6/5` cells) · `md` (`10/8`, default) · `lg` (`14/10`). Setting `icons: "plain"` falls back to pure ASCII (`===---`).

### 3 Layout Modes

- **`compact`** *(1 line)*: Model · Context bar + `%` · Silent alerts · Active/loaded Skills
- **`medium`** *(2 lines)*: Row 1 (Model · Mode · Repo/Branch/Worktree · Stack/Rules) + Row 2 (Context · 5h/7d Quota · Optional Perf)
- **`full`** *(3 lines, default)*: Row 1 + Row 2 + Row 3 (Loaded Skills · Plugins · MCP, switching to Active Skills/MCP once triggered)

---

## Customize (3 Ways — No Restart Required)

All configuration changes are read live on the next statusline refresh—**no need to restart `agy`** (press `Shift+Tab` inside an idle session to preview immediately).

### 1. Interactive TUI Configurator (Recommended)
```sh
agy-lens config
```
Use arrow keys (`↑/↓` select, `←/→` cycle values, `Enter` save) with a real-time HUD preview.

### 2. Quick CLI Subcommands
```sh
agy-lens mode full         # compact (1) | medium (2) | full (3)
agy-lens theme slate       # slate | amber | mint | light
agy-lens bar blocks        # blocks | dots | pill | solid | line
agy-lens bar-size md       # sm | md | lg
agy-lens bar-gap 0         # 0 (connected) | 1 (spaced)
agy-lens icons unicode     # unicode (default) | plain | nerd
agy-lens perf on           # optional token breakdown + API latency & tok/s (default off)
agy-lens idle on           # show Idle badge when waiting (default off)
agy-lens lang auto         # auto | en | zh-CN | zh-Hant | ja | ko
agy-lens gap 0             # 0 (compact, default) | 1 (blank line between rows)
agy-lens doctor            # diagnostics + live preview

# One-off per-session override without changing saved config
AGY_LENS_HUD_MODE=compact AGY_LENS_HUD_THEME=mint AGY_LENS_HUD_PERF=1 agy
```
> Installed via `npx` without global `agy-lens`? Replace `agy-lens` with `npx -y agy-lens-hud` or `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh`.

### 3. Direct Config File Editing (`agy-lens-hud.json`)

Prefer dotfiles or editing JSON directly? Agy Lens HUD stores all settings in a single JSON file at `~/.gemini/antigravity-cli/agy-lens-hud.json` (override location with `AGY_LENS_HUD_CONFIG=/path/to/config.json`).

```sh
agy-lens config path    # Print config file path (e.g. code "$(agy-lens config path)")
agy-lens config show    # Print resolved active config JSON
agy-lens config reset   # Restore all defaults
```

Complete default `~/.gemini/antigravity-cli/agy-lens-hud.json`:

```json
{
  "mode": "full",
  "lang": "auto",
  "theme": "slate",
  "icons": "unicode",
  "barStyle": "blocks",
  "barSize": "md",
  "barGap": 0,
  "rowGap": 0,
  "showPerf": false,
  "showIdle": false,
  "slowTurnSec": 15,
  "compactWarnTokens": 200000,
  "cacheLowPct": 30,
  "quotaBurnWarn": true,
  "quotaBurnThresholdPct": 70
}
```

<details>
<summary>All configuration keys reference</summary>

| Key | Default | Description |
| :--- | :--- | :--- |
| `mode` | `"full"` | `"compact"` (1 line), `"medium"` (2 lines), or `"full"` (3 lines) |
| `lang` | `"auto"` | `"auto"` (system locale, fallback `"en"`), `"en"`, `"zh-CN"`, `"zh-Hant"`, `"ja"`, or `"ko"` |
| `theme` | `"slate"` | `"slate"`, `"amber"`, `"mint"`, or `"light"` |
| `icons` | `"unicode"` | `"unicode"` (safe everywhere), `"plain"` (ASCII), or `"nerd"` (Nerd Font) |
| `barStyle` | `"blocks"` | `"blocks"`, `"dots"`, `"pill"`, `"solid"`, or `"line"` |
| `barSize` | `"md"` | `"sm"` (6/5), `"md"` (10/8), or `"lg"` (14/10) |
| `barGap` | `0` | Cell spacing for discrete styles (`blocks`/`dots`/`solid`): `0` connected, `1` spaced |
| `rowGap` | `0` | `0` natural compact spacing; `1` blank line between rows |
| `showPerf` | `false` | Optional token breakdown (`in/cached/out`) + API turn latency & `tok/s` (zero SQLite) |
| `showIdle` | `false` | Show `Idle` badge on row 1 when waiting for input (active states always show) |
| `slowTurnSec` | `15` | Highlight API turn latency in warning/danger colors when `showPerf` is enabled (`0` disables) |
| `compactWarnTokens` | `200000` | Context token count for soft `/compact` reminder (`0` disables) |
| `cacheLowPct` | `30` | Highlight prompt cache hit rate when below this % on `>= 20K` context (`0` disables) |
| `quotaBurnWarn` | `true` | Enable 5h quota exhaustion ETA when burn pace exceeds remaining reset window |
| `quotaBurnThresholdPct` | `70` | Only display 5h burn-rate alert when remaining quota is below this % |

</details>

---

## Privacy, Safety & Architecture

- **Zero network requests & zero telemetry**: Reads only `stdin` JSON from `agy`, local skill/plugin/MCP directory metadata, `.git/HEAD`, and incremental byte offsets of the current session's `transcript.jsonl`.
- **Never touches `conversations/*.db`**: Avoids SQLite `-shm`/`-wal` lock contention and cross-version schema breakage.
- **Atomic cache & per-session isolation**: Cache writes use temp-file rename and per-session perf buckets so split panes never overwrite each other.
- **Never triggers `agy`'s 30-error auto-disable**: Every section is isolated in `try/catch` and normal ticks always exit `0`.

<details>
<summary>Troubleshooting, Uninstall &amp; Development</summary>

### Troubleshooting
- **Statusline stays blank**: Run `agy-lens doctor` (or `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh doctor`) to verify Node discovery and `settings.json`. Set `AGY_LENS_HUD_NODE=/path/to/node` for a custom Node binary.
- **Quota appears a few seconds after launch**: Expected—`agy` renders frame 1 before its background quota fetch completes, then pushes `.quota` on the next refresh.
- **Icons show as boxes**: Default `unicode` mode avoids Nerd Font PUA glyphs. If you switched to `icons nerd` without a Nerd Font, run `agy-lens icons unicode` or `agy-lens icons plain`.
- **Inspect raw `agy` payload**: Run `AGY_LENS_HUD_DEBUG=1 agy` to log payloads to `/tmp/agy-lens-hud-debug.jsonl`.

### Clean Uninstall
```sh
agy-lens uninstall          # Clears statusLine & removes runtime dir, keeps config
agy-lens uninstall --purge  # Also deletes agy-lens-hud.json
```

### Development
```sh
npm test              # Run zero-dep node:test suite
npm run doctor        # Run local diagnostics & preview
npm run config        # Launch interactive TUI configurator
npm run pack:release  # Build .tar.gz, .zip, and .sha256 in dist/
```

</details>

See [CHANGELOG.md](https://github.com/shixiaoding/agy-lens-hud/blob/main/docs/CHANGELOG.md) for release history · Licensed under [MIT](https://github.com/shixiaoding/agy-lens-hud/blob/main/LICENSE).
