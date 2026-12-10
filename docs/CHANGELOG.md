# Changelog

All notable changes to **Agy Lens HUD** are documented in this file.

## [0.2.0] - 2026-12-10

### Added
- **5 customizable zero-Nerd-Font progress bar styles**: `blocks` (`■▪`, default), `dots` (`●○`), `pill` (`◖■◗`), `solid` (75% uniform `▆▆` with recessed track), and `line` (`━─`).
- **Orthogonal bar sizing & spacing**: `barSize` (`sm` | `md` | `lg`) and `barGap` (`0` connected | `1` spaced for discrete styles).
- **5-language UI with `auto` system locale detection**: `en` (fallback), `zh-CN`, `zh-Hant`, `ja`, and `ko` — plus multi-language READMEs under `docs/` (`docs/README.zh-CN.md`, `docs/README.zh-Hant.md`, `docs/README.ja.md`, `docs/README.ko.md`).
- **Zero-SQLite optional telemetry (`showPerf`, default off)**: session `in / cached% / out` token breakdown from `transcript.jsonl` + per-turn API latency and effective `tok/s` with slow-turn alert (`slowTurnSec`).
- **Optional `Idle` badge (`showIdle`, default off)**: toggle via `idle on|off`.
- **Zero-dependency interactive TUI configurator**: run `agy-lens config` (or `agy-lens-hud config`) to live-preview and save settings with arrow keys.
- **Short CLI alias**: `agy-lens` alongside `agy-lens-hud`.
- **GitHub Actions CI**: automated tests across Ubuntu and macOS on Node 20 & 22.

### Changed
- **Modular `src/` architecture**: split core logic cleanly into `src/config.mjs`, `src/i18n.mjs`, `src/themes.mjs`, `src/meters.mjs`, `src/collectors.mjs`, `src/render.mjs`, and `src/configure.mjs` with zero runtime dependencies.
- **High-contrast warm/cool alternating themes**: upgraded `slate`, `amber`, `mint`, and `light` palettes for effortless visual separation without heavy background blocks.
- **Natural compact spacing**: defaulted `rowGap` to `0`, tightened inline separators to ` │ `, and upgraded the default model glyph to `✦`.
- **Performance & concurrency hardening**:
  - Cached verified Node.js path in `hooks/status-line.sh` (eliminates extra Node spawn per tick).
  - Switched `transcript.jsonl` scanning to incremental byte-offset reading.
  - Isolated `turnPerf` cache per session ID with atomic temp-file cache writes.
- **Visual assets**: redesigned `assets/logo.svg` and updated `assets/preview.svg` with clean generic examples.

## [0.1.0] - 2026-12-09

- Initial release of Agy Lens HUD for Google Antigravity CLI (`agy`).
