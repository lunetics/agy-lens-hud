<div align="center">
  <img src="https://raw.githubusercontent.com/shixiaoding/agy-lens-hud/main/assets/logo.svg" width="72" height="72" alt="Agy Lens HUD Logo" />
  <h1>Agy Lens HUD</h1>
  <p><strong>零依賴 Antigravity CLI 終端 HUD：透視上下文、技能、MCP、規則載入、可客製進度條、5 種語言與靜默預警</strong></p>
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
    <strong>繁體中文</strong> |
    <a href="README.ja.md">日本語</a> |
    <a href="README.ko.md">한국어</a>
  </p>
</div>

<p align="center">
  <img src="https://raw.githubusercontent.com/shixiaoding/agy-lens-hud/main/assets/preview.svg" alt="Agy Lens HUD v0.2 終端預覽" width="100%" />
</p>

---

## 30 秒快速安裝

需安裝 **Antigravity CLI（`agy`）** 與 **Node.js 18+**。

```sh
# 推薦：全域安裝（啟用短指令 `agy-lens`）
npm i -g agy-lens-hud
agy-lens init

# 或透過 npx 一行免安裝初始化
npx -y agy-lens-hud init
```

<details>
<summary>其他安裝方式（<code>agy plugin install</code>）</summary>

```sh
agy plugin install https://github.com/shixiaoding/agy-lens-hud
sh ~/.gemini/config/plugins/agy-lens-hud/install.sh
```

</details>

> **已有對話立即刷新**：按 `Shift+Tab` 或依序執行 `/statusline off` → `/statusline on`。

---

## 核心特色與進度條速查

| 功能 | 說明 |
| :--- | :--- |
| **技能 / 外掛 / MCP / 規則透視** | 彙整本機標準路徑的技能、外掛、MCP 與工作區規則，並在對話中**自動高亮本輪實際觸發的 Skill 與 MCP** |
| **5 樣式 × 3 尺寸 × 間隔客製** | 零 Nerd Font 依賴：`blocks`（`■■■■■▪▪▪`）、`dots`（`●●●●●○○○`）、`pill`（`◖■■■■■■◗`）、`solid`（75% 統一高度 `▆▆▆▆▆▆▆▆`）、`line`（`━━━━━───`），支援 `sm`/`md`/`lg` 與直連/間隔 |
| **4 套冷暖高對比 24-bit 主題** | `slate`、`amber`、`mint`、`light`，相鄰區塊冷暖分明、自然不刺眼 |
| **5 種語言自動偵測** | 預設 `lang: "auto"` 依系統語系切換（`en` / `zh-CN` / `zh-Hant` / `ja` / `ko`，未匹配自動回退英文） |
| **靜默預警 + 可選零 SQLite 遙測** | 平時零干擾，僅於超過壓縮線（`200K`）、快取驟降（`<30%`）或 5h 超速耗盡時亮燈；可按需開啟 `perf on` 檢視 `用量 (入·快取%/出)` 與 API 耗時 / `tok/s` |

---

## 3 種設定方式（下次刷新即生效，無需重啟 `agy`）

### 1. 互動式即時預覽選單（推薦）
```sh
agy-lens config
```

### 2. 快捷子指令
```sh
agy-lens mode full         # compact | medium | full
agy-lens theme slate       # slate | amber | mint | light
agy-lens bar blocks        # blocks | dots | pill | solid | line
agy-lens bar-size md       # sm | md | lg
agy-lens bar-gap 0         # 0 (直連) | 1 (間隔)
agy-lens icons unicode     # unicode | plain | nerd
agy-lens perf on           # 開啟/關閉可選效能遙測
agy-lens idle on           # 開啟/關閉空閒 Idle 標籤
agy-lens lang auto         # auto | en | zh-CN | zh-Hant | ja | ko
agy-lens gap 0             # 0 (緊湊) | 1 (行間空行)
agy-lens doctor            # 診斷與預覽
```
> 若以 `npx` 安裝未裝全域指令，改用 `npx -y agy-lens-hud ...` 或 `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh ...`。

### 3. 直接編輯設定檔（`~/.gemini/antigravity-cli/agy-lens-hud.json`）

可直接修改 JSON 儲存（可用 `AGY_LENS_HUD_CONFIG` 自訂路徑），同樣無需重啟 `agy`：

```sh
agy-lens config path    # 印出設定檔路徑
agy-lens config show    # 印出目前生效的完整 JSON
agy-lens config reset   # 一鍵恢復預設值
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

完整設定鍵值與排錯指南請參閱 [README.md](../README.md) 與 [CHANGELOG.md](CHANGELOG.md) · [MIT](../LICENSE) 授權。
