<div align="center">
  <img src="https://raw.githubusercontent.com/shixiaoding/agy-lens-hud/main/assets/logo.svg" width="72" height="72" alt="Agy Lens HUD Logo" />
  <h1>Agy Lens HUD</h1>
  <p><strong>의존성 제로 Antigravity CLI 터미널 HUD: 문맥·스킬·MCP·규칙 관측, 커스텀 게이지, 5개 언어, 사일런트 알림</strong></p>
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
    <a href="README.ja.md">日本語</a> |
    <strong>한국어</strong>
  </p>
</div>

<p align="center">
  <img src="https://raw.githubusercontent.com/shixiaoding/agy-lens-hud/main/assets/preview.svg" alt="Agy Lens HUD v0.2 터미널 미리보기" width="100%" />
</p>

---

## 30초 빠른 설치

**Antigravity CLI (`agy`)** 및 **Node.js 18+** 환경이 필요합니다.

```sh
# 권장: 전역 설치 (단축 명령어 `agy-lens` 활성화)
npm i -g agy-lens-hud
agy-lens init

# 또는 npx로 한 번에 설치
npx -y agy-lens-hud init
```

<details>
<summary>기타 설치 방법 (<code>agy plugin install</code>)</summary>

```sh
agy plugin install https://github.com/shixiaoding/agy-lens-hud
sh ~/.gemini/config/plugins/agy-lens-hud/install.sh
```

</details>

> **열린 세션 즉시 새로고침**: `Shift+Tab`을 누르거나 `/statusline off` → `/statusline on`을 실행하세요.

---

## 주요 기능 및 게이지 요약

| 기능 | 설명 |
| :--- | :--- |
| **스킬 / 플러그인 / MCP / 규칙 관측** | 로드된 모든 기능을 집계하고 **현재 세션에서 실제로 호출된 Skill 및 MCP를 자동 강조** |
| **5 스타일 × 3 크기 × 간격 커스텀** | Nerd Font 불필요: `blocks`(`■■■■■▪▪▪`), `dots`(`●●●●●○○○`), `pill`(`◖■■■■■■◗`), `solid`(75% 균일 `▆▆▆▆▆▆▆▆`), `line`(`━━━━━───`), `sm`/`md`/`lg` 및 연결/간격 선택 |
| **4가지 고대비 24-bit 테마** | `slate`, `amber`, `mint`, `light` — 배경 블록 없이 한난 색 대비만으로 자연스럽고 명확한 가독성 제공 |
| **5개 언어 자동 감지 (`lang: "auto"`)** | 시스템 로케일에 따라 `ko` / `ja` / `zh-CN` / `zh-Hant` / `en` 자동 적용 (미지원 시 영어 폴백) |
| **사일런트 알림 & 선택형 성능 지표** | 평소에는 노이즈 없이 깔끔하며 압축 임계치(`200K`), 캐시 급락(`<30%`), 5h 소진 예측 시에만 점등. `perf on`으로 SQLite 없이 `토큰 (입력·캐시%/출력)` 및 `응답 시간 · tok/s` 확인 가능 |

---

## 3가지 설정 방법 (`agy` 재시작 없이 다음 새로고침에 즉시 반영)

### 1. 인터랙티브 TUI 설정기 (권장)
```sh
agy-lens config
```

### 2. 단축 명령어
```sh
agy-lens mode full         # compact | medium | full
agy-lens theme slate       # slate | amber | mint | light
agy-lens bar blocks        # blocks | dots | pill | solid | line
agy-lens bar-size md       # sm | md | lg
agy-lens bar-gap 0         # 0 (연결) | 1 (간격)
agy-lens icons unicode     # unicode | plain | nerd
agy-lens perf on           # 선택형 토큰/응답 속도 지표 ON/OFF
agy-lens idle on           # 대기 중 Idle 배지 ON/OFF
agy-lens lang auto         # auto | en | zh-CN | zh-Hant | ja | ko
agy-lens gap 0             # 0 (밀집) | 1 (빈 줄 포함)
agy-lens doctor            # 진단 및 미리보기
```
> 전역 설치 없이 `npx`만 사용한 경우 `npx -y agy-lens-hud ...` 또는 `~/.gemini/antigravity-cli/agy-lens-hud/hooks/status-line.sh ...`를 사용하세요.

### 3. 설정 파일 직접 편집 (`~/.gemini/antigravity-cli/agy-lens-hud.json`)

JSON 파일을 직접 수정해 저장해도 동일하게 즉시 반영됩니다 (`AGY_LENS_HUD_CONFIG`로 경로 지정 가능):

```sh
agy-lens config path    # 설정 파일 경로 출력
agy-lens config show    # 현재 적용 중인 전체 설정 JSON 출력
agy-lens config reset   # 기본 설정으로 초기화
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

전체 설정 키 및 문제 해결은 [README.md](../README.md)와 [CHANGELOG.md](CHANGELOG.md)를 참고하세요 · [MIT](../LICENSE) 라이선스.
