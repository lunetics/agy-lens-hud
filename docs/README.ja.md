<div align="center">
  <img src="https://raw.githubusercontent.com/shixiaoding/agy-lens-hud/main/assets/logo.svg" width="72" height="72" alt="Agy Lens HUD Logo" />
  <h1>Agy Lens HUD</h1>
  <p><strong>ゼロ依存の Antigravity CLI 向け HUD：文脈・スキル・MCP・ルール可視化、カスタムゲージ、5 言語対応、サイレント警告</strong></p>
  <p>
    <a href="https://www.npmjs.com/package/agy-lens-hud"><img src="https://img.shields.io/npm/v/agy-lens-hud?label=npm&color=cb3837" height="20" alt="npm version" /></a>
    <a href="https://github.com/shixiaoding/agy-lens-hud/releases"><img src="https://img.shields.io/github/v/release/shixiaoding/agy-lens-hud?label=Release&color=0284c7" height="20" alt="GitHub Release" /></a>
    <a href="https://github.com/shixiaoding/agy-lens-hud/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/shixiaoding/agy-lens-hud/ci.yml?branch=main&label=CI" height="20" alt="CI" /></a>
    <img src="https://img.shields.io/badge/Node.js-%3E%3D18-339933" height="20" alt="Node.js >= 18" />
    <a href="../LICENSE"><img src="https://img.shields.io/badge/License-MIT-0f172a" height="20" alt="MIT License" /></a>
  </p>
  <p>
    <a href="../README.md">English</a> |
    <a href="README.zh-CN.md">简体中文</a> |
    <a href="README.zh-Hant.md">繁體中文</a> |
    <strong>日本語</strong> |
    <a href="README.ko.md">한국어</a>
  </p>
</div>

<p align="center">
  <img src="https://raw.githubusercontent.com/shixiaoding/agy-lens-hud/main/assets/preview.svg" alt="Agy Lens HUD v0.2 ターミナルプレビュー" width="100%" />
</p>

---

## 30 秒クイックスタート

**Antigravity CLI (`agy`)** と **Node.js 18+** が必要です。

```sh
# 推奨：グローバル導入（短縮コマンド `agy-lens` を利用可能）
npm i -g agy-lens-hud
agy-lens init

# または npx でワンショット導入
npx -y agy-lens-hud init
```

<details>
<summary>その他の導入方法（<code>agy plugin install</code>）</summary>

```sh
agy plugin install https://github.com/shixiaoding/agy-lens-hud
sh ~/.gemini/config/plugins/agy-lens-hud/install.sh
```

</details>

> **起動中セッションへの即時反映**：`Shift+Tab` を押すか、`/statusline off` → `/statusline on` を実行してください。

---

## 主な特徴とゲージ一覧

| 機能 | 概要 |
| :--- | :--- |
| **スキル / プラグイン / MCP / ルール可視化** | 読み込み済み機能を集計し、**現在のセッションで実際に発火した Skill・MCP を自動ハイライト** |
| **5 スタイル × 3 サイズ × 間隔カスタム** | Nerd Font 不要：`blocks`（`■■■■■▪▪▪`）・`dots`（`●●●●●○○○`）・`pill`（`◖■■■■■■◗`）・`solid`（75% 均一 `▆▆▆▆▆▆▆▆`）・`line`（`━━━━━───`）、`sm`/`md`/`lg`・連結/間隔切替に対応 |
| **4 種の高コントラスト 24-bit テーマ** | `slate` / `amber` / `mint` / `light` — 背景ブロックに頼らず寒暖色の対比で自然に視認性を確保 |
| **5 言語自動判定（`lang: "auto"`）** | システムのロケールを自動検出し `ja` / `ko` / `zh-CN` / `zh-Hant` / `en` へ切替（未対応時は英語にフォールバック） |
| **サイレント警告 & オプション計測** | 通常時はノイズゼロ。圧縮ライン超過（`200K`）、キャッシュ低下（`<30%`）、5h 枯渇ペース時のみ点灯。`perf on` で SQLite を使わずに `消費 (入力·キャッシュ%/出力)` と `応答秒数 · tok/s` を表示 |

---

## 3 通りのカスタマイズ（再起動不要・次回更新で即反映）

### 1. インタラクティブ設定画面（推奨）
```sh
agy-lens config
```

### 2. クイックコマンド
```sh
agy-lens mode full         # compact | medium | full
agy-lens theme slate       # slate | amber | mint | light
agy-lens bar blocks        # blocks | dots | pill | solid | line
agy-lens bar-size md       # sm | md | lg
agy-lens bar-gap 0         # 0 (連結) | 1 (間隔あり)
agy-lens icons unicode     # unicode | plain | nerd
agy-lens perf on           # トークン内訳・応答速度表示の ON/OFF
agy-lens idle on           # 待機中 Idle バッジの ON/OFF
agy-lens lang auto         # auto | en | zh-CN | zh-Hant | ja | ko
agy-lens gap 0             # 0 (コンパクト) | 1 (行間空行あり)
agy-lens doctor            # 診断とプレビュー
```
> グローバル未導入の場合は `npx -y agy-lens-hud ...` または `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh ...` を使用してください。

### 3. 設定ファイルを直接編集（`~/.gemini/antigravity-cli/agy-lens-hud.json`）

JSON ファイルを直接編集・保存しても次回更新で即反映されます（`AGY_LENS_HUD_CONFIG` でパス変更可能）：

```sh
agy-lens config path    # 設定ファイルのパスを表示
agy-lens config show    # 現在有効な設定 JSON を表示
agy-lens config reset   # デフォルト設定にリセット
```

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

詳細な設定項目とトラブルシューティングは [README.md](../README.md)・[CHANGELOG.md](CHANGELOG.md) をご覧ください · [MIT](../LICENSE) ライセンス。
