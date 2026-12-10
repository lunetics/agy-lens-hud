<div align="center">
  <img src="https://raw.githubusercontent.com/shixiaoding/agy-lens-hud/main/assets/logo.svg" width="72" height="72" alt="Agy Lens HUD Logo" />
  <h1>Agy Lens HUD</h1>
  <p><strong>零依赖 Antigravity CLI 终端 HUD：透视上下文、技能、MCP、规则加载、可定制进度条、5 种语言与静默预警</strong></p>
  <p>
    <a href="https://www.npmjs.com/package/agy-lens-hud"><img src="https://img.shields.io/npm/v/agy-lens-hud?label=npm&color=cb3837" height="20" alt="npm version" /></a>
    <a href="https://github.com/shixiaoding/agy-lens-hud/releases"><img src="https://img.shields.io/github/v/release/shixiaoding/agy-lens-hud?label=Release&color=0284c7" height="20" alt="GitHub Release" /></a>
    <a href="https://github.com/shixiaoding/agy-lens-hud/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/shixiaoding/agy-lens-hud/ci.yml?branch=main&label=CI" height="20" alt="CI" /></a>
    <img src="https://img.shields.io/badge/Node.js-%3E%3D18-339933" height="20" alt="Node.js >= 18" />
    <a href="../LICENSE"><img src="https://img.shields.io/badge/License-MIT-0f172a" height="20" alt="MIT License" /></a>
  </p>
  <p>
    <a href="../README.md">English</a> |
    <strong>简体中文</strong> |
    <a href="README.zh-Hant.md">繁體中文</a> |
    <a href="README.ja.md">日本語</a> |
    <a href="README.ko.md">한국어</a>
  </p>
</div>

<p align="center">
  <img src="https://raw.githubusercontent.com/shixiaoding/agy-lens-hud/main/assets/preview.svg" alt="Agy Lens HUD v0.2 终端预览：冷暖高对比主题、5 种进度条样式、静默预警与简洁模式" width="100%" />
</p>

---

## 30 秒快速安装

环境要求：已安装 **Antigravity CLI（`agy`）** 与 **Node.js 18+**（自动探测 `PATH`、`fnm`、`nvm`、`volta`、`mise`、`asdf`、`nodenv`、Homebrew 及 Antigravity 自带 `agy-node`）。

```sh
# 推荐：全局安装（解锁短命令 `agy-lens`，随时配置与切换样式）
npm i -g agy-lens-hud
agy-lens init

# 或零全局依赖一行安装
npx -y agy-lens-hud init
```

<details>
<summary>其他安装方式（<code>agy plugin install</code> 或克隆源码）</summary>

```sh
# 方式 A：作为 agy 插件安装
agy plugin install https://github.com/shixiaoding/agy-lens-hud
sh ~/.gemini/config/plugins/agy-lens-hud/install.sh

# 方式 B：克隆源码安装
git clone https://github.com/shixiaoding/agy-lens-hud.git
cd agy-lens-hud
sh ./install.sh            # macOS / Linux
# node scripts/install.mjs   # Windows
```

</details>

安装器会自动把运行时复制到固定目录（`~/.gemini/antigravity-cli/agy-lens-hud/`），首次安装自动备份 `settings.json` 为 `settings.json.agy-lens-hud.bak`，完整保留你原有的其他配置。后续**平滑升级**直接重新执行 `npx -y agy-lens-hud@latest init`（或 `npm i -g agy-lens-hud@latest && agy-lens init`），原有 `agy-lens-hud.json` 配置会自动保留。

> **已有 `agy` 会话立刻刷新**：按一下 `Shift+Tab`，或依次执行 `/statusline off` → `/statusline on`。

---

## 核心亮点

走克制自然的差异化路线：**不堆厚重色块，专注于「Agent 能力与上下文可观测性」+「常态无噪、异常亮灯」**。

| 核心能力 | Agy Lens HUD 的做法 |
| :--- | :--- |
| **技能 / MCP / 插件 / 规则透视** | 自动汇总全部标准路径的技能/插件/MCP 与工作区技术栈/规则文件（`AGENTS.md` / `CLAUDE.md` / `.cursorrules`），并在本轮调用后**自动高亮实际触发的 Skill 与 MCP** |
| **5 样式 × 3 尺寸 × 间隔自由定制** | 全部零 Nerd Font 依赖：`blocks`、`dots`、`pill`、`solid`、`line`，支持 `sm`/`md`/`lg` 与直连/间隔 |
| **4 套冷暖高对比 24-bit 主题** | `slate`、`amber`、`mint`、`light` 相邻段落冷暖色相分离，无厚重色块也能 0.1 秒扫清层级 |
| **5 种语言自动适配** | 默认 `lang: "auto"` 自动检测系统语言（`en` / `zh-CN` / `zh-Hant` / `ja` / `ko`），未匹配自动兜底英文 |
| **静默预警 + 可选零 SQLite 遥测** | 平时零噪音；仅在超压缩线（`200K`）、掉缓存（`<30%`）或 5h 超速时亮灯；按需开启 `perf on` 查看 `用量(入·缓存%/出)` + API 耗时与 `tok/s` |
| **零依赖 & 极速渲染** | 纯 Node.js ESM（`>= 18`），Node 路径缓存免重复探测、增量字节偏移读 `transcript.jsonl`、不碰 SQLite，渲染期永远 `exit 0` |

---

## 进度条样式与布局模式速查

### 5 种零 Nerd Font 进度条

| 样式 | 效果预览（62%） | 直连（`barGap: 0`） | 间隔（`barGap: 1`） | 风格说明 |
| :--- | :---: | :---: | :---: | :--- |
| `blocks` *（默认）* | `■■■■■▪▪▪` | 支持 | 支持 | 利落居中几何刻度 |
| `dots` | `●●●●●○○○` | 支持 | 支持 | 柔和圆点点阵 |
| `pill` | `◖■■■■■■◗` | 始终连续 | — | 零 Nerd Font 圆角胶囊 |
| `solid` | `▆▆▆▆▆▆▆▆` | 支持 | 支持 | 75% 统一高度实条 + 深色凹槽底轨 |
| `line` | `━━━━━───` | 始终连续 | — | 极简细线 |

尺寸可选：`sm`（6/5 格）· `md`（10/8 格，默认）· `lg`（14/10 格）；当 `icons: "plain"` 时自动降级为纯 ASCII（`===---`）。

### 3 种布局密度

- **`compact`** *（1 行）*：模型 · 上下文进度条与占比 · 静默预警 · 活跃/已加载技能
- **`medium`** *（2 行）*：第 1 行（模型 · 模式 · 仓库/分支/Worktree · 技术栈/规则）+ 第 2 行（上下文 · 5h/7d 额度 · 可选性能指标）
- **`full`** *（3 行，默认）*：第 1 行 + 第 2 行 + 第 3 行（已加载技能 · 插件 · MCP，触发后自动切换为本轮活跃 Skill/MCP）

---

## 自定义配置（3 种方式，下次刷新即生效，无需重启 `agy`）

配置每次渲染实时读取，修改完后**无需重启 `agy`**，下一次对话交互/工具刷新即自动生效（空闲状态下按一下 `Shift+Tab` 可立即预览）。

### 方式 1：零依赖交互式菜单（推荐）
```sh
agy-lens config
```
终端内方向键（`↑/↓` 选条目，`←/→` 切换值，`Enter` 保存），实时预览 HUD 效果。

### 方式 2：快捷子命令
```sh
agy-lens mode full         # compact(1/简洁) | medium(2/中等) | full(3/完全)
agy-lens theme slate       # slate | amber | mint | light
agy-lens bar blocks        # blocks | dots | pill | solid | line
agy-lens bar-size md       # sm | md | lg
agy-lens bar-gap 0         # 0(直连) | 1(间隔)
agy-lens icons unicode     # unicode(默认，零乱码) | plain(纯ASCII) | nerd(Nerd Font)
agy-lens perf on           # 开关零 SQLite 性能遥测：用量(入·缓存%/出) + API 耗时与 tok/s（默认关）
agy-lens idle on           # 开关空闲 Idle 状态标签（默认关，工作态始终显示）
agy-lens lang auto         # auto(自适应系统，未匹配兜底英文) | en | zh-CN | zh-Hant | ja | ko
agy-lens gap 0             # 0(紧凑自然，默认) | 1(行间空行)
agy-lens doctor            # 自检诊断与示例预览

# 单次会话临时覆盖（不改默认配置）
AGY_LENS_HUD_MODE=compact AGY_LENS_HUD_THEME=mint AGY_LENS_HUD_PERF=1 agy
```
> 若使用 `npx` 安装未装全局命令，把 `agy-lens` 换成 `npx -y agy-lens-hud` 或 `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh` 即可。

### 方式 3：直接编辑配置文件（`agy-lens-hud.json`）

习惯手动管理 JSON 或做 dotfiles 同步？所有配置都保存在单一文件 `~/.gemini/antigravity-cli/agy-lens-hud.json`（可通过环境变量 `AGY_LENS_HUD_CONFIG=/你的路径/hud.json` 自定义路径），手改保存后同样下次刷新立即生效。

```sh
agy-lens config path    # 打印配置文件路径（例如：code "$(agy-lens config path)"）
agy-lens config show    # 打印当前最终生效的完整 JSON 配置
agy-lens config reset   # 一键恢复默认配置
```

完整默认 `~/.gemini/antigravity-cli/agy-lens-hud.json` 模板：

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
<summary>全部配置项字段说明</summary>

| 配置项 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `mode` | `"full"` | 布局密度：`"compact"`（1 行）、`"medium"`（2 行）、`"full"`（3 行） |
| `lang` | `"auto"` | 界面语言：`"auto"`（自适应系统，未匹配兜底 `"en"`）、`"en"`、`"zh-CN"`、`"zh-Hant"`、`"ja"`、`"ko"` |
| `theme` | `"slate"` | 24-bit 主题：`"slate"`、`"amber"`、`"mint"`、`"light"` |
| `icons` | `"unicode"` | 图标集：`"unicode"`（系统原生不乱码）、`"plain"`、`"nerd"` |
| `barStyle` | `"blocks"` | 进度条样式：`"blocks"`、`"dots"`、`"pill"`、`"solid"`、`"line"` |
| `barSize` | `"md"` | 进度条尺寸：`"sm"`（6/5 格）、`"md"`（10/8 格）、`"lg"`（14/10 格） |
| `barGap` | `0` | 离散样式（`blocks`/`dots`/`solid`）格间连接：`0` 直连（默认）、`1` 间隔 |
| `rowGap` | `0` | `medium`/`full` 行间空行：`0` 紧凑自然行距（默认）、`1` 行间插入空行 |
| `showPerf` | `false` | 是否开启零 SQLite 性能遥测：`用量 (入·缓存%/出)` + 本轮 API 耗时与 `tok/s` |
| `showIdle` | `false` | 空闲时是否显示 `Idle` 标签（`Thinking`/`Working` 等工作态始终显示） |
| `slowTurnSec` | `15` | 开启 `showPerf` 后单轮 API 耗时超过此秒数自动高亮预警（设 `0` 关闭） |
| `compactWarnTokens` | `200000` | 上下文软压缩提醒阈值（单位 token，设 `0` 关闭） |
| `cacheLowPct` | `30` | 上下文 `>= 20K` 时单轮缓存命中率低于此值高亮提醒（设 `0` 关闭） |
| `quotaBurnWarn` | `true` | 是否开启 5h 额度超速耗尽预警 |
| `quotaBurnThresholdPct` | `70` | 仅当 5h 剩余额度低于此百分比时才触发超速预警 |

</details>

---

## 隐私、安全与架构保证

- **零网络、零遥测**：只读取 `agy` 通过 `stdin` 下发的 JSON、本地技能/插件/MCP 目录、`.git/HEAD` 以及当前会话 `transcript.jsonl` 的增量字节。
- **不碰 `conversations/*.db`**：彻底避免 SQLite `-shm` 共享锁干扰和跨版本表结构失效。
- **原子缓存 & 多会话隔离**：采用临时文件原子写入与按会话 ID 隔离的遥测缓存，多终端分屏互不干扰。
- **永不触发 30 次失败自动禁用**：所有渲染段独立 `try/catch`，正常刷新永远返回 `exit 0`。

<details>
<summary>常见问题排查、卸载与本地开发</summary>

### 常见问题排查
- **状态栏不显示**：运行 `agy-lens doctor`（或 `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh doctor`）检查 Node 探测与 `settings.json`。如需指定 Node 路径，设置 `AGY_LENS_HUD_NODE=/path/to/node`。
- **刚启动几秒后额度才出现**：正常现象，`agy` 首帧渲染早于后台拉取额度，下一帧会自动补齐。
- **图标显示方块**：默认 `unicode` 不依赖 Nerd Font；如切换到 `icons nerd` 但终端未装 Nerd Font，改回 `agy-lens icons unicode` 或 `agy-lens icons plain` 即可。
- **调试原始 JSON 载荷**：运行 `AGY_LENS_HUD_DEBUG=1 agy` 会写入 `/tmp/agy-lens-hud-debug.jsonl`。

### 一键干净卸载
```sh
agy-lens uninstall          # 清理 settings.json 绑定与运行时目录，保留配置文件
agy-lens uninstall --purge  # 同时删除 agy-lens-hud.json
```

### 本地开发与打包
```sh
npm test              # 运行零依赖 node:test 测试套件
npm run doctor        # 本地自检与预览
npm run config        # 打开交互式配置器
npm run pack:release  # 在 dist/ 生成 .tar.gz、.zip 与 .sha256
```

</details>

版本更新记录见 [CHANGELOG.md](CHANGELOG.md) · 基于 [MIT](../LICENSE) 协议开源。
