<div align="center">
  <img src="assets/logo.svg" width="68" height="68" alt="Agy Lens HUD Logo" />
  <h1>Agy Lens HUD</h1>
  <p><strong>零依赖 Antigravity CLI 终端 HUD：透视上下文、技能、MCP、规则加载与静默预警</strong></p>
  <p>
    <a href="https://github.com/shixiaoding/agy-lens-hud/releases"><img src="https://img.shields.io/github/v/release/shixiaoding/agy-lens-hud?label=Release&color=0284c7" height="20" alt="Release" /></a>
    <img src="https://img.shields.io/badge/dependencies-0-16a34a" height="20" alt="零依赖" />
    <img src="https://img.shields.io/badge/Node.js-%3E%3D18-339933" height="20" alt="Node.js >= 18" />
    <img src="https://img.shields.io/badge/Platform-macOS%20%7C%20Linux%20%7C%20Windows-475569" height="20" alt="Platform" />
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-0f172a" height="20" alt="MIT License" /></a>
  </p>
  <p><a href="README.md">English</a> | <strong>简体中文</strong></p>
</div>

<p align="center">
  <img src="assets/preview.svg" alt="Agy Lens HUD 终端预览：完全 3 行模式、静默预警、简洁 1 行模式与 4 套 24-bit 主题" width="100%" />
</p>

---

## 为什么做 Agy Lens HUD？

市面上已经有很优秀的 `agy` CLI 额度仪表盘和 Powerline 皮肤工具。**Agy Lens HUD** 走了一条更克制的差异化路线：**专注于「Agent 能力与上下文可观测性」+「常态极简、异常亮灯」**。

当你本机装了上百个 Skills、多个 MCP、项目规则（`AGENTS.md` / `CLAUDE.md`）并同时开了多个 Git Worktree 时，真正影响你写代码决策的是这 4 件事：

1. **当前到底加载了多少技能 / 插件 / MCP / 规则？本轮会话实际触发了哪个 Skill 和 MCP？**
2. **上下文是不是快撞上压缩线了？本轮 Prompt Cache 有没有突然掉缓存？**
3. **按当前消耗速度，5 小时额度撑不撑得到重置？**
4. **我现在是不是在独立的 Git Worktree 里？长分支名末尾的标识到底是什么？**

| 核心能力 | Agy Lens HUD 的做法 |
| :--- | :--- |
| **技能 / MCP / 插件 / 规则透视** | 自动汇总全部标准加载路径的技能/插件/MCP 与工作区技术栈/规则文件，并在本轮调用后**自动高亮实际触发的 Skill 与 MCP** |
| **3 档布局随时热切** | `compact`（1 行分屏）、`medium`（2 行均衡）、`full`（3 行完全体，默认），外加行间空行开关（`gap 0/1`） |
| **4 套原创 24-bit TrueColor 主题** | `slate`（默认深石板）、`amber`（暖调护眼）、`mint`（极光青绿）、`light`（浅色终端高对比） |
| **3 项静默预警（零日常噪音）** | 平时完全隐身；仅在上下文超软阈值（默认 `200K`）、掉缓存（`< 30%`）、或 5h 额度超速可能提前耗尽时自动亮灯 |
| **智能 Git 与窄屏排版** | Worktree 目录自动前置 `[worktree]`；宽屏完整显示分支名，窄屏自动中间省略保留后缀 + 按优先级折叠次要项 |
| **零依赖 & ~30ms 极速** | 纯 Node.js ESM（`>= 18`），无需 `npm install`，零网络、零遥测、不碰 SQLite，渲染期永远 `exit 0` |

---

## 安装

环境要求：已安装 **Antigravity CLI（`agy`）** 与 **Node.js 18+**（跨环境启动脚本会自动探测 `PATH`、`fnm`、`nvm`、`volta`、`mise`、`asdf`、`nodenv`、Homebrew 以及 Antigravity 自带的 `agy-node`）。

### 方式一：作为 `agy` 插件安装（推荐）
```sh
agy plugin install https://github.com/shixiaoding/agy-lens-hud
sh ~/.gemini/config/plugins/agy-lens-hud/install.sh
```

### 方式二：通过 `npx` 一行安装（无需手动克隆）
```sh
npx github:shixiaoding/agy-lens-hud init
```

### 方式三：克隆源码安装
```sh
git clone https://github.com/shixiaoding/agy-lens-hud.git
cd agy-lens-hud
sh ./install.sh            # macOS / Linux
# node scripts/install.mjs   # Windows
```

安装器会自动把运行时文件复制到固定目录（`~/.gemini/antigravity-cli/agy-lens-hud/`，避免临时缓存被清失效），首次安装自动备份 `settings.json` 为 `settings.json.agy-lens-hud.bak`，并完整保留你原有的其他配置。

> **已有对话热生效**：按一下 `Shift+Tab`，或在输入框里依次执行 `/statusline off` → `/statusline on` 即可立刻刷新。

---

## 常用命令（全部热生效，无需重启 `agy`）

```sh
HUD=~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh

# 切换布局模式：compact(1/简洁) | medium(2/中等) | full(3/完全)
$HUD mode compact
$HUD mode medium
$HUD mode full

# 切换 24-bit 主题：slate | amber | mint | light
$HUD theme amber

# 切换图标风格：unicode(默认，零乱码) | plain(纯ASCII) | nerd(Nerd Font)
$HUD icons unicode

# 切换界面语言：zh-CN | en
$HUD lang en

# 切换行间空行：1(宽松) | 0(紧凑)
$HUD gap 1

# 运行自检诊断与示例预览
$HUD doctor

# 单次会话临时覆盖（不改默认配置）
AGY_LENS_HUD_MODE=compact AGY_LENS_HUD_THEME=mint agy
```

---

## 配置项说明

配置文件路径：`~/.gemini/antigravity-cli/agy-lens-hud.json`（修改后下一次刷新立即生效）：

| 配置项 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `mode` | `"full"` | 布局密度：`"compact"`（1 行）、`"medium"`（2 行）、`"full"`（3 行） |
| `lang` | `"zh-CN"` | 界面语言：`"zh-CN"` 或 `"en"` |
| `theme` | `"slate"` | 24-bit 主题：`"slate"`、`"amber"`、`"mint"`、`"light"` |
| `icons` | `"unicode"` | 图标集：`"unicode"`（系统原生不乱码）、`"plain"`、`"nerd"` |
| `rowGap` | `1` | `medium`/`full` 行间空行：`1` 开启、`0` 关闭 |
| `compactWarnTokens` | `200000` | 上下文软压缩提醒阈值（单位 token，设 `0` 关闭） |
| `cacheLowPct` | `30` | 上下文 `>= 20K` 时单轮缓存命中率低于此值高亮提醒（设 `0` 关闭） |
| `quotaBurnWarn` | `true` | 是否开启 5h 额度超速耗尽预警 |
| `quotaBurnThresholdPct` | `70` | 仅当 5h 剩余额度低于此百分比时才触发超速预警 |

---

## 隐私、安全与卸载

- **零网络、零遥测**：只读取 `agy` 通过 `stdin` 下发的 JSON、本地技能/插件/MCP 目录、`.git/HEAD` 以及当前会话的 `transcript.jsonl`（带 mtime/size 缓存）。
- **不碰 `conversations/*.db`**：不打开运行中的 SQLite 数据库，彻底避免 `-shm` 共享锁干扰和跨版本表结构失效。
- **永不触发 30 次失败自动禁用**：所有渲染段独立 `try/catch`，正常刷新永远返回 `exit 0`。
- **一键干净卸载**：
  ```sh
  sh ./uninstall.sh          # 清理 settings.json 绑定与运行时目录，保留配置文件
  sh ./uninstall.sh --purge  # 同时删除 agy-lens-hud.json
  ```

---

## 常见问题排查（Troubleshooting）

- **状态栏为空**：运行 `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh doctor` 检查 Node 探测和 `settings.json`；特殊路径可用 `AGY_LENS_HUD_NODE=/path/to/node` 显式指定。
- **刚启动前几秒没显示 5h/7d 额度**：属正常现象，`agy` 首次绘制时后台配额尚未返回，几秒后下一次刷新会自动补齐。
- **图标显示为方框 `[?]`**：默认 `unicode` 不会乱码；如果你切到了 `icons nerd` 但终端未装 Nerd Font，执行 `$HUD icons unicode` 或 `$HUD icons plain` 即可恢复。
- **调试抓包**：运行 `AGY_LENS_HUD_DEBUG=1 agy` 可将原始 payload 追加记录到 `/tmp/agy-lens-hud-debug.jsonl`。

---

## 给 AI Agent 的一键安装提示词

> 请帮我安装 Agy Lens HUD：https://github.com/shixiaoding/agy-lens-hud 。先阅读 README.zh-CN.md，确认 `plugin.json` 的 `name` 是 `agy-lens-hud`，执行项目提供的 `sh ./install.sh`（不要运行 `npm install`，不要强制退出当前客户端），安装后运行 `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh doctor` 核对结果并告诉我。

## 开发与打包

```sh
npm test              # 运行零依赖 node:test 测试套件
npm run doctor        # 本地自检
npm run pack:release  # 在 dist/ 生成 .tar.gz、.zip 与 .sha256
```

## 开源协议

[MIT](LICENSE)
