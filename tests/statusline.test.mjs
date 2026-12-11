import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  abbreviateMiddle,
  computeFiveHourBurnEta,
  computeTurnPerf,
  DEFAULT_CONFIG,
  detectSystemLang,
  formatTokens,
  normalizeBarGap,
  normalizeBarSize,
  normalizeBarStyle,
  normalizeBoolFlag,
  normalizeIcons,
  normalizeLang,
  normalizeMode,
  normalizeTheme,
  parseQuotas,
  readGitInfo,
  renderStatus,
  resolveBarWidths,
  resolveEffectiveBarStyle,
  resolveEffectiveLang,
  scanSessionActivity,
  stripAnsi,
  THEME_HEX,
} from '../scripts/statusline.mjs';
import { installAgyLensHud } from '../scripts/install.mjs';
import { uninstallAgyLensHud } from '../scripts/uninstall.mjs';

const REPO_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const ENTRY = join(REPO_ROOT, 'scripts', 'statusline.mjs');
const BIN = join(REPO_ROOT, 'bin', 'agy-lens-hud.mjs');
const HOOK_SH = join(REPO_ROOT, 'hooks', 'status-line.sh');

const sampleInv = {
  plugins: ['agy-fast', 'agy-lens-hud', 'notion'],
  mcps: ['agy-fast', 'chatcut', 'notion'],
  skillCount: 42,
  rules: ['AGENTS.md', 'CLAUDE.md'],
  stack: ['Java/Maven'],
};

test('normalizers accept aliases and reject unknown values', () => {
  assert.equal(normalizeMode('1'), 'compact');
  assert.equal(normalizeMode('简洁'), 'compact');
  assert.equal(normalizeMode('2'), 'medium');
  assert.equal(normalizeMode('中等'), 'medium');
  assert.equal(normalizeMode('3'), 'full');
  assert.equal(normalizeMode('完全体'), 'full');
  assert.equal(normalizeMode('invalid'), '');

  assert.equal(normalizeLang('auto'), 'auto');
  assert.equal(normalizeLang('自动'), 'auto');
  assert.equal(normalizeLang('en'), 'en');
  assert.equal(normalizeLang('English'), 'en');
  assert.equal(normalizeLang('zh'), 'zh-CN');
  assert.equal(normalizeLang('中文'), 'zh-CN');
  assert.equal(normalizeLang('zh-Hant'), 'zh-Hant');
  assert.equal(normalizeLang('zh-TW'), 'zh-Hant');
  assert.equal(normalizeLang('zh_HK'), 'zh-Hant');
  assert.equal(normalizeLang('繁體'), 'zh-Hant');
  assert.equal(normalizeLang('ja'), 'ja');
  assert.equal(normalizeLang('日本語'), 'ja');
  assert.equal(normalizeLang('ko'), 'ko');
  assert.equal(normalizeLang('한국어'), 'ko');
  assert.equal(normalizeLang('xx'), '');

  assert.equal(DEFAULT_CONFIG.lang, 'auto');
  assert.equal(detectSystemLang({ LANG: 'zh_CN.UTF-8' }, 'en-US'), 'zh-CN');
  assert.equal(detectSystemLang({ LANG: 'zh_TW.UTF-8' }, 'en-US'), 'zh-Hant');
  assert.equal(detectSystemLang({ LC_ALL: 'zh_HK.UTF-8' }, 'en-US'), 'zh-Hant');
  assert.equal(detectSystemLang({ LANG: 'ja_JP.UTF-8' }, 'en-US'), 'ja');
  assert.equal(detectSystemLang({ LANG: 'ko_KR.UTF-8' }, 'en-US'), 'ko');
  assert.equal(detectSystemLang({ LANG: 'fr_FR.UTF-8' }, 'zh-CN'), 'en');
  assert.equal(detectSystemLang({ LANG: 'C.UTF-8' }, 'ja-JP'), 'ja');
  assert.equal(detectSystemLang({}, 'de-DE'), 'en');
  assert.equal(resolveEffectiveLang('auto', { LANG: 'ja_JP.UTF-8' }), 'ja');
  assert.equal(resolveEffectiveLang('auto', { LANG: 'es_ES.UTF-8' }), 'en');

  for (const name of Object.keys(THEME_HEX)) {
    assert.equal(normalizeTheme(name), name);
  }
  assert.equal(normalizeTheme('unknown'), '');

  assert.equal(normalizeIcons('unicode'), 'unicode');
  assert.equal(normalizeIcons('ascii'), 'plain');
  assert.equal(normalizeIcons('nf'), 'nerd');
  assert.equal(normalizeIcons('bad'), '');

  assert.equal(normalizeBarStyle('auto'), 'blocks');
  assert.equal(normalizeBarStyle('默认'), 'blocks');
  assert.equal(normalizeBarStyle('blocks'), 'blocks');
  assert.equal(normalizeBarStyle('刻度'), 'blocks');
  assert.equal(normalizeBarStyle('dots'), 'dots');
  assert.equal(normalizeBarStyle('圆点'), 'dots');
  assert.equal(normalizeBarStyle('pill'), 'pill');
  assert.equal(normalizeBarStyle('capsule'), 'pill');
  assert.equal(normalizeBarStyle('圆角'), 'pill');
  assert.equal(normalizeBarStyle('solid'), 'solid');
  assert.equal(normalizeBarStyle('half'), 'solid');
  assert.equal(normalizeBarStyle('实条'), 'solid');
  assert.equal(normalizeBarStyle('line'), 'line');
  assert.equal(normalizeBarStyle('细线'), 'line');
  assert.equal(normalizeBarStyle('bad'), '');

  assert.equal(normalizeBarSize('sm'), 'sm');
  assert.equal(normalizeBarSize('小'), 'sm');
  assert.equal(normalizeBarSize('md'), 'md');
  assert.equal(normalizeBarSize('lg'), 'lg');
  assert.equal(normalizeBarSize('大'), 'lg');
  assert.equal(normalizeBarSize('xl'), '');

  assert.equal(normalizeBarGap('1'), 1);
  assert.equal(normalizeBarGap('间隔'), 1);
  assert.equal(normalizeBarGap('0'), 0);
  assert.equal(normalizeBarGap('直连'), 0);
  assert.equal(normalizeBarGap('invalid'), null);

  assert.deepEqual(resolveBarWidths('sm'), { context: 6, compactContext: 5, quota: 5 });
  assert.deepEqual(resolveBarWidths('md'), { context: 10, compactContext: 8, quota: 8 });
  assert.deepEqual(resolveBarWidths('lg'), { context: 14, compactContext: 10, quota: 10 });

  assert.equal(DEFAULT_CONFIG.barStyle, 'blocks');
  assert.equal(DEFAULT_CONFIG.barSize, 'md');
  assert.equal(DEFAULT_CONFIG.barGap, 0);
  assert.equal(DEFAULT_CONFIG.rowGap, 0);
  assert.equal(DEFAULT_CONFIG.showPerf, false);
  assert.equal(DEFAULT_CONFIG.showIdle, false);
  assert.equal(normalizeBoolFlag('on'), true);
  assert.equal(normalizeBoolFlag('开'), true);
  assert.equal(normalizeBoolFlag('off'), false);
  assert.equal(normalizeBoolFlag('0'), false);
  assert.equal(normalizeBoolFlag('maybe'), null);
  assert.equal(resolveEffectiveBarStyle({ icons: 'unicode', barStyle: 'blocks' }), 'blocks');
  assert.equal(resolveEffectiveBarStyle({ icons: 'nerd', barStyle: 'pill' }), 'pill');
  assert.equal(resolveEffectiveBarStyle({ icons: 'plain', barStyle: 'blocks' }), 'plain');
  assert.equal(resolveEffectiveBarStyle({ icons: 'unicode', barStyle: 'solid' }), 'solid');
});

test('formatTokens & abbreviateMiddle work cleanly', () => {
  assert.equal(formatTokens(0), '0');
  assert.equal(formatTokens(12000), '12K');
  assert.equal(formatTokens(12500), '12.5K');
  assert.equal(formatTokens(1048576), '1M');
  assert.equal(formatTokens(1500000), '1.5M');

  const full = 'feature/taskCenterCloudWarehouse_20261202_sd';
  assert.equal(abbreviateMiddle(full, 0), full);
  const short = abbreviateMiddle(full, 28);
  assert.ok(short.length <= 28);
  assert.ok(short.startsWith('feature/'));
  assert.ok(short.endsWith('20261202_sd'));
});

test('renderStatus supports 3 modes, 4 TrueColor themes, 3 icon sets, and bilingual output', () => {
  const now = Date.now();
  const payload = {
    model: { id: 'gemini-4-neon-high', display_name: 'Gemini 4 Neon (High)' },
    context_window: {
      context_window_size: 1_048_576,
      used_percentage: 12,
      current_usage: { input_tokens: 20_000, cache_read_input_tokens: 100_000 },
    },
    quota: [
      { id: 'gemini-5h', remaining_fraction: 0.9, reset_time: new Date(now + 180 * 60_000).toISOString() },
      { id: 'gemini-weekly', remaining_fraction: 0.8, reset_time: new Date(now + 72 * 3600_000).toISOString() },
    ],
    cycle_mode: 'auto',
    vcs: { branch: 'feature/taskCenterCloudWarehouse_20261202_sd', dirty: false },
    workspace: { current_dir: '/tmp/demo-repo', project_dir: '/tmp/demo-repo' },
    terminal_width: 140,
  };

  for (const theme of Object.keys(THEME_HEX)) {
    const raw = renderStatus(payload, { ...DEFAULT_CONFIG, mode: 'full', lang: 'zh-CN', theme, rowGap: 1 }, {
      inventory: sampleInv, activity: { skills: [], mcps: [] }, cache: {}, skipSaveCache: true, now,
    });
    assert.match(raw, /\x1b\[38;2;\d+;\d+;\d+m/, `theme ${theme} should emit 24-bit TrueColor ANSI`);
    const plain = stripAnsi(raw);
    assert.match(plain, /feature\/taskCenterCloudWarehouse_20261202_sd/);
    assert.equal(plain.split('\n').filter(l => l === ' ').length, 2);
  }

  const enPlainIcons = stripAnsi(renderStatus(payload, { ...DEFAULT_CONFIG, mode: 'full', lang: 'en', icons: 'plain', rowGap: 0 }, {
    inventory: sampleInv, activity: { skills: ['code-review'], mcps: ['agy-fast'] }, cache: {}, skipSaveCache: true, now,
  }));
  assert.match(enPlainIcons, /Context =---------/);
  assert.match(enPlainIcons, /Active\s+Skills: code-review/);
  assert.equal(enPlainIcons.includes('✦'), false);

  const med = stripAnsi(renderStatus(payload, { ...DEFAULT_CONFIG, mode: 'medium', lang: 'en', rowGap: 0 }, {
    inventory: sampleInv, activity: { skills: [], mcps: [] }, cache: {}, skipSaveCache: true, now,
  })).trim().split('\n');
  assert.equal(med.length, 2);

  const cmp = stripAnsi(renderStatus(payload, { ...DEFAULT_CONFIG, mode: 'compact', lang: 'en', rowGap: 1 }, {
    inventory: sampleInv, activity: { skills: [], mcps: [] }, cache: {}, skipSaveCache: true, now,
  })).trim().split('\n');
  assert.equal(cmp.length, 1);
});

test('all 5 bar styles, 3 sizes, and barGap render cleanly with boundary honesty', () => {
  const now = Date.now();
  const makePayload = pct => ({
    model: { id: 'gemini-4-neon', display_name: 'Gemini 4 Neon' },
    context_window: { context_window_size: 100_000, used_percentage: pct },
    terminal_width: 140,
  });
  const opts = { inventory: sampleInv, activity: { skills: [], mcps: [] }, cache: {}, skipSaveCache: true, now };

  const blocks60 = stripAnsi(renderStatus(makePayload(60), { ...DEFAULT_CONFIG, lang: 'en', barStyle: 'blocks', rowGap: 0 }, opts));
  assert.match(blocks60, /Context ■■■■■■▪▪▪▪ 60%/);

  const blocksSmSpaced = stripAnsi(renderStatus(makePayload(50), { ...DEFAULT_CONFIG, lang: 'en', barStyle: 'blocks', barSize: 'sm', barGap: 1, rowGap: 0 }, opts));
  assert.match(blocksSmSpaced, /Context ■ ■ ■ ▪ ▪ ▪ 50%/);

  const dotsLg = stripAnsi(renderStatus(makePayload(50), { ...DEFAULT_CONFIG, lang: 'en', barStyle: 'dots', barSize: 'lg', rowGap: 0 }, opts));
  assert.match(dotsLg, /Context ●●●●●●●○○○○○○○ 50%/);

  const dotsSpaced = stripAnsi(renderStatus(makePayload(50), { ...DEFAULT_CONFIG, lang: 'en', barStyle: 'dots', barSize: 'sm', barGap: 1, rowGap: 0 }, opts));
  assert.match(dotsSpaced, /Context ● ● ● ○ ○ ○ 50%/);

  const pill50 = stripAnsi(renderStatus(makePayload(50), { ...DEFAULT_CONFIG, lang: 'en', barStyle: 'pill', barGap: 1, rowGap: 0 }, opts));
  assert.match(pill50, /Context ◖■■■■■■■■◗ 50%/);

  const solid50 = stripAnsi(renderStatus(makePayload(50), { ...DEFAULT_CONFIG, lang: 'en', barStyle: 'solid', rowGap: 0 }, opts));
  assert.match(solid50, /Context ▆▆▆▆▆▆▆▆▆▆ 50%/);

  const solidSmSpaced = stripAnsi(renderStatus(makePayload(50), { ...DEFAULT_CONFIG, lang: 'en', barStyle: 'solid', barSize: 'sm', barGap: 1, rowGap: 0 }, opts));
  assert.match(solidSmSpaced, /Context ▆ ▆ ▆ ▆ ▆ ▆ 50%/);

  const line30 = stripAnsi(renderStatus(makePayload(30), { ...DEFAULT_CONFIG, lang: 'en', barStyle: 'line', barGap: 1, rowGap: 0 }, opts));
  assert.match(line30, /Context ━━━─────── 30%/);

  const line1 = stripAnsi(renderStatus(makePayload(1), { ...DEFAULT_CONFIG, lang: 'en', barStyle: 'line', rowGap: 0 }, opts));
  assert.match(line1, /Context ━───────── 1%/);
  const line99 = stripAnsi(renderStatus(makePayload(99), { ...DEFAULT_CONFIG, lang: 'en', barStyle: 'line', rowGap: 0 }, opts));
  assert.match(line99, /Context ━━━━━━━━━─ 99%/);

  const defaultOut = stripAnsi(renderStatus(makePayload(60), { ...DEFAULT_CONFIG, lang: 'en', rowGap: 0 }, opts));
  assert.match(defaultOut, /Context ■■■■■■▪▪▪▪ 60%/);
});

test('optional showPerf and showIdle stay hidden by default and render cleanly when enabled', () => {
  const now = Date.now();
  const trDir = mkdtempSync(join(tmpdir(), 'agy-lens-hud-tr-'));
  try {
    const trPath = join(trDir, 'transcript.jsonl');
    writeFileSync(trPath, `${[
      JSON.stringify({ type: 'PLANNER_RESPONSE', input_tokens: 3_800, cache_read_tokens: 91_200, output_tokens: 19_000 }),
      JSON.stringify({ type: 'GENERIC', content: '/skills/code-review/SKILL.md' }),
    ].join('\n')}\n`);

    const trCache = {};
    const act = scanSessionActivity(trPath, trCache);
    assert.deepEqual(act.tokens, { input: 3_800, cacheRead: 91_200, output: 19_000, turns: 1 });
    assert.deepEqual(act.skills, ['code-review']);

    // Incremental byte-offset scan when new lines are appended
    writeFileSync(trPath, `${[
      JSON.stringify({ type: 'PLANNER_RESPONSE', input_tokens: 1_200, cache_read_tokens: 8_800, output_tokens: 1_000, tool_calls: [{ name: 'mcp_git_status' }] }),
    ].join('\n')}\n`, { flag: 'a' });
    const act2 = scanSessionActivity(trPath, trCache);
    assert.deepEqual(act2.tokens, { input: 5_000, cacheRead: 100_000, output: 20_000, turns: 2 });
    assert.deepEqual(act2.skills, ['code-review']);
    assert.deepEqual(act2.mcps, ['git']);

    const payload = {
      conversation_id: 'conv-1',
      model: { id: 'gemini-4-neon-high', display_name: 'Gemini 4 Neon (High)' },
      context_window: {
        context_window_size: 1_000_000,
        used_percentage: 18,
        total_input_tokens: 95_000,
        total_output_tokens: 406,
      },
      cost: { total_api_duration_ms: 3900 },
      cycle_mode: 'auto',
      agent_state: 'idle',
      terminal_width: 160,
    };

    const hiddenOut = stripAnsi(renderStatus(payload, { ...DEFAULT_CONFIG, lang: 'zh-CN' }, {
      inventory: sampleInv, activity: { skills: [], mcps: [], tokens: act.tokens }, cache: {}, skipSaveCache: true, now,
    }));
    assert.equal(hiddenOut.includes('Tok '), false);
    assert.equal(hiddenOut.includes('t/s'), false);
    assert.equal(hiddenOut.includes('Idle'), false);
    assert.match(hiddenOut, /Auto/);

    const shownZh = stripAnsi(renderStatus(payload, { ...DEFAULT_CONFIG, lang: 'zh-CN', showPerf: true, showIdle: true }, {
      inventory: sampleInv, activity: { skills: [], mcps: [], tokens: act.tokens }, cache: {}, skipSaveCache: true, now,
    }));
    assert.match(shownZh, /Auto · Idle/);
    assert.match(shownZh, /用量 114K \(入 95K·96%\/出 19K\)/);
    assert.match(shownZh, /耗时 3\.9s · 104 t\/s/);

    const shownEn = stripAnsi(renderStatus(payload, { ...DEFAULT_CONFIG, lang: 'en', showPerf: true, showIdle: true }, {
      inventory: sampleInv, activity: { skills: [], mcps: [], tokens: act.tokens }, cache: {}, skipSaveCache: true, now,
    }));
    assert.match(shownEn, /Tok 114K \(in 95K·96%\/out 19K\)/);
    assert.match(shownEn, /3\.9s · 104 t\/s/);

    const shownHant = stripAnsi(renderStatus(payload, { ...DEFAULT_CONFIG, lang: 'zh-Hant', showPerf: true }, {
      inventory: sampleInv, activity: { skills: [], mcps: [], tokens: act.tokens }, cache: {}, skipSaveCache: true, now,
    }));
    assert.match(shownHant, /外掛 3/);
    assert.match(shownHant, /用量 114K \(入 95K·96%\/出 19K\)/);
    assert.match(shownHant, /耗時 3\.9s · 104 t\/s/);

    const shownJa = stripAnsi(renderStatus(payload, { ...DEFAULT_CONFIG, lang: 'ja', showPerf: true }, {
      inventory: sampleInv, activity: { skills: [], mcps: [], tokens: act.tokens }, cache: {}, skipSaveCache: true, now,
    }));
    assert.match(shownJa, /文脈/);
    assert.match(shownJa, /スキル 42 · プラグイン 3/);
    assert.match(shownJa, /消費 114K \(入力 95K·96%\/出力 19K\)/);
    assert.match(shownJa, /応答 3\.9s · 104 t\/s/);

    const shownKo = stripAnsi(renderStatus(payload, { ...DEFAULT_CONFIG, lang: 'ko', showPerf: true }, {
      inventory: sampleInv, activity: { skills: [], mcps: [], tokens: act.tokens }, cache: {}, skipSaveCache: true, now,
    }));
    assert.match(shownKo, /문맥/);
    assert.match(shownKo, /스킬 42 · 플러그인 3/);
    assert.match(shownKo, /토큰 114K \(입력 95K·96%\/출력 19K\)/);
    assert.match(shownKo, /응답 3\.9s · 104 t\/s/);

    const autoFallbackEn = stripAnsi(renderStatus(payload, { ...DEFAULT_CONFIG, lang: 'auto' }, {
      inventory: sampleInv, activity: { skills: [], mcps: [], tokens: act.tokens }, cache: {}, skipSaveCache: true, now, env: { LANG: 'de_DE.UTF-8' },
    }));
    assert.match(autoFallbackEn, /Context/);
    assert.match(autoFallbackEn, /Skills 42/);

    const perfCache = {};
    const p1 = computeTurnPerf({ conversation_id: 'c2', cost: { total_api_duration_ms: 4000 }, context_window: { total_output_tokens: 400 } }, perfCache, DEFAULT_CONFIG);
    assert.equal(p1.tokPerSec, 100);
    assert.equal(p1.isSlow, false);
    // Interleaved second session must not clobber c2 state
    const other = computeTurnPerf({ conversation_id: 'c-other', cost: { total_api_duration_ms: 2000 }, context_window: { total_output_tokens: 100 } }, perfCache, DEFAULT_CONFIG);
    assert.equal(other.tokPerSec, 50);
    const p2 = computeTurnPerf({ conversation_id: 'c2', cost: { total_api_duration_ms: 24000 }, context_window: { total_output_tokens: 800 } }, perfCache, DEFAULT_CONFIG);
    assert.equal(p2.durationSec, 20);
    assert.equal(p2.tokPerSec, 20);
    assert.equal(p2.isSlow, true);
  } finally {
    rmSync(trDir, { recursive: true, force: true });
  }
});

test('silent alerts trigger only when thresholds are crossed', () => {
  const now = Date.now();
  const resetMs = now + 180 * 60_000;
  const payload = {
    model: { id: 'gemini-4-neon-high', display_name: 'Gemini 4 Neon (High)' },
    context_window: {
      context_window_size: 1_048_576,
      current_usage: { input_tokens: 210_000, cache_read_input_tokens: 30_000 },
    },
    quota: [{ id: 'gemini-5h', remaining_fraction: 0.55, reset_time: new Date(resetMs).toISOString() }],
    terminal_width: 150,
  };
  const cache = {
    quotaBurn: { id: 'gemini-5h', resetMs, samples: [{ ts: now - 10 * 60_000, pct: 70 }] },
  };

  const out = stripAnsi(renderStatus(payload, { ...DEFAULT_CONFIG, mode: 'full', lang: 'zh-CN', rowGap: 0 }, {
    inventory: sampleInv, activity: { skills: [], mcps: [] }, cache, skipSaveCache: true, now,
  }));
  assert.match(out, /⚠ 建议 \/compact/);
  assert.match(out, /⚠ 缓存 13%/);
  assert.match(out, /⚠~36m耗尽/);

  const highQuota = parseQuotas({
    model: { id: 'gemini-4-neon' },
    quota: [{ id: 'gemini-5h', remaining_fraction: 0.8, reset_time: new Date(resetMs).toISOString() }],
  }, now);
  assert.equal(computeFiveHourBurnEta(highQuota.fiveHour, {
    quotaBurn: { id: 'gemini-5h', resetMs, samples: [{ ts: now - 10 * 60_000, pct: 95 }] },
  }, DEFAULT_CONFIG, now), null);
});

test('readGitInfo detects linked git worktrees', () => {
  const root = mkdtempSync(join(tmpdir(), 'agy-lens-hud-wt-'));
  try {
    const fakeGitDir = join(root, 'repo', '.git', 'worktrees', 'feat-branch');
    const wtDir = join(root, 'my-worktree');
    mkdirSync(fakeGitDir, { recursive: true });
    mkdirSync(wtDir, { recursive: true });
    writeFileSync(join(fakeGitDir, 'HEAD'), 'ref: refs/heads/feature/demo\n');
    writeFileSync(join(wtDir, '.git'), `gitdir: ${fakeGitDir}\n`);

    const info = readGitInfo(wtDir);
    assert.equal(info.isWorktree, true);
    assert.equal(info.branch, 'feature/demo');

    const rendered = stripAnsi(renderStatus({
      model: { display_name: 'Gemini' },
      workspace: { current_dir: wtDir, project_dir: wtDir },
      terminal_width: 130,
    }, { ...DEFAULT_CONFIG, mode: 'full', rowGap: 0 }, {
      inventory: sampleInv, activity: { skills: [], mcps: [] }, cache: {}, skipSaveCache: true,
    }));
    assert.match(rendered, /\[worktree\] my-worktree \(feature\/demo\)/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('CLI and bin handle malformed JSON, help, and hook minimal PATH cleanly', () => {
  for (const input of ['', '{broken']) {
    const res = spawnSync(process.execPath, [ENTRY], { input, encoding: 'utf8' });
    assert.equal(res.status, 0);
    assert.ok(res.stdout.length > 0);
  }

  const helpRes = spawnSync(process.execPath, [BIN, '--help'], { encoding: 'utf8' });
  assert.equal(helpRes.status, 0);
  assert.match(helpRes.stdout, /agy-lens-hud v\d+\.\d+\.\d+/);

  for (const flag of ['-v', '--version', 'version']) {
    const verRes = spawnSync(process.execPath, [BIN, flag], { encoding: 'utf8' });
    assert.equal(verRes.status, 0);
    assert.match(verRes.stdout, /^agy-lens-hud v\d+\.\d+\.\d+\n$/);
  }

  const docRes = spawnSync('/bin/sh', [HOOK_SH, 'doctor'], {
    encoding: 'utf8',
    env: { HOME: process.env.HOME, PATH: '/usr/bin:/bin' },
  });
  assert.equal(docRes.status, 0);
  assert.match(docRes.stdout, /Agy Lens HUD Doctor/);
});

test('installAgyLensHud copies runtime to stable directory and uninstalls cleanly', () => {
  const cliDir = mkdtempSync(join(tmpdir(), 'agy-lens-hud-cli-'));
  try {
    writeFileSync(join(cliDir, 'settings.json'), JSON.stringify({ model: 'Gemini 4 Neon', trustedWorkspaces: ['/tmp/a'] }));
    const inst = installAgyLensHud({
      cliDir,
      sourceRoot: REPO_ROOT,
      platform: 'darwin',
      mode: 'full',
      lang: 'en',
      theme: 'amber',
      icons: 'unicode',
      barStyle: 'blocks',
      barSize: 'sm',
      barGap: 1,
      showPerf: true,
      showIdle: true,
      gap: 1,
    });

    assert.equal(existsSync(join(inst.runtimeRoot, 'scripts', 'statusline.mjs')), true);
    assert.equal(existsSync(join(inst.runtimeRoot, 'src', 'render.mjs')), true);
    assert.equal(existsSync(join(inst.runtimeRoot, 'hooks', 'status-line.sh')), true);

    const copiedRun = spawnSync(process.execPath, [join(inst.runtimeRoot, 'scripts', 'statusline.mjs')], {
      input: JSON.stringify({ model: { display_name: 'Gemini 4 Neon' } }),
      encoding: 'utf8',
      env: { ...process.env, AGY_LENS_HUD_CONFIG: inst.configPath },
    });
    assert.equal(copiedRun.status, 0);
    assert.match(stripAnsi(copiedRun.stdout), /Gemini 4 Neon/);

    const settingsAfter = JSON.parse(readFileSync(inst.settingsPath, 'utf8'));
    assert.equal(settingsAfter.model, 'Gemini 4 Neon');
    assert.deepEqual(settingsAfter.trustedWorkspaces, ['/tmp/a']);
    assert.equal(settingsAfter.statusLine.enabled, true);
    assert.equal(settingsAfter.statusLine.command, join(cliDir, 'agy-lens-hud', 'hooks', 'status-line.sh'));

    const cfgAfter = JSON.parse(readFileSync(inst.configPath, 'utf8'));
    assert.equal(cfgAfter.theme, 'amber');
    assert.equal(cfgAfter.lang, 'en');
    assert.equal(cfgAfter.barStyle, 'blocks');
    assert.equal(cfgAfter.barSize, 'sm');
    assert.equal(cfgAfter.barGap, 1);
    assert.equal(cfgAfter.showPerf, true);
    assert.equal(cfgAfter.showIdle, true);

    const uninst = uninstallAgyLensHud({ cliDir, purge: true });
    assert.equal(uninst.clearedStatusLine, true);
    assert.equal(uninst.removedRuntime, true);
    assert.equal(uninst.removedConfig, true);
    assert.equal(existsSync(inst.runtimeRoot), false);
    const settingsCleared = JSON.parse(readFileSync(inst.settingsPath, 'utf8'));
    assert.equal(settingsCleared.statusLine.enabled, false);
    assert.equal(settingsCleared.model, 'Gemini 4 Neon');
  } finally {
    rmSync(cliDir, { recursive: true, force: true });
  }
});

test('all CLI subcommands, config path/show/reset, and direct JSON edits hot-reload cleanly', () => {
  const baseDir = mkdtempSync(join(tmpdir(), 'agy-lens-hud-subcmd-'));
  const nestedCliDir = join(baseDir, 'nested', 'cli-data');
  const env = { ...process.env, ANTIGRAVITY_CLI_DATA_DIR: nestedCliDir };
  const runHook = (args, input = undefined) => spawnSync('/bin/sh', [HOOK_SH, ...args], {
    encoding: 'utf8',
    env,
    input,
  });

  try {
    // Running a subcommand before the directory exists must auto-create parent directories
    const cmds = [
      ['mode', 'compact'],
      ['theme', 'mint'],
      ['bar', 'pill'],
      ['bar-size', 'sm'],
      ['bar-gap', '1'],
      ['icons', 'unicode'],
      ['perf', 'on'],
      ['idle', 'on'],
      ['lang', 'zh-CN'],
      ['gap', '1'],
    ];
    for (const args of cmds) {
      const res = runHook(args);
      assert.equal(res.status, 0, `expected exit 0 for ${args.join(' ')}, got stderr=${res.stderr}`);
    }

    // Invalid gap must be rejected without mutating saved config
    const badGap = runHook(['gap', 'not-a-gap']);
    assert.equal(badGap.status, 1);

    const pathRes = runHook(['config', 'path']);
    assert.equal(pathRes.status, 0);
    const cfgPath = pathRes.stdout.trim();
    assert.equal(cfgPath, join(nestedCliDir, 'agy-lens-hud.json'));

    const showRes = runHook(['config', 'show']);
    assert.equal(showRes.status, 0);
    const shown = JSON.parse(showRes.stdout);
    assert.equal(shown.mode, 'compact');
    assert.equal(shown.theme, 'mint');
    assert.equal(shown.barStyle, 'pill');
    assert.equal(shown.barSize, 'sm');
    assert.equal(shown.barGap, 1);
    assert.equal(shown.showPerf, true);
    assert.equal(shown.showIdle, true);
    assert.equal(shown.lang, 'zh-CN');
    assert.equal(shown.rowGap, 1);

    // Direct manual JSON edit takes effect on the very next render
    writeFileSync(cfgPath, `${JSON.stringify({ ...shown, mode: 'full', lang: 'en', barStyle: 'dots', barSize: 'sm', barGap: 0 }, null, 2)}\n`, 'utf8');
    const rendered = runHook([], JSON.stringify({
      model: { display_name: 'Gemini 4 Neon' },
      context_window: { used_percentage: 50, context_window_size: 1_000_000 },
      agent_state: 'idle',
      terminal_width: 140,
    }));
    assert.equal(rendered.status, 0);
    const plain = stripAnsi(rendered.stdout);
    assert.match(plain, /Context ●●●○○○ 50%/);
    assert.match(plain, /Idle/);

    const resetRes = runHook(['config', 'reset']);
    assert.equal(resetRes.status, 0);
    const afterReset = JSON.parse(runHook(['config', 'show']).stdout);
    assert.equal(afterReset.mode, DEFAULT_CONFIG.mode);
    assert.equal(afterReset.theme, DEFAULT_CONFIG.theme);
    assert.equal(afterReset.barStyle, DEFAULT_CONFIG.barStyle);
    assert.equal(afterReset.showPerf, DEFAULT_CONFIG.showPerf);
    assert.equal(afterReset.showIdle, DEFAULT_CONFIG.showIdle);
  } finally {
    rmSync(baseDir, { recursive: true, force: true });
  }
});

test('transcript-based turn perf fallback computes duration and tok/s without cost.total_api_duration_ms', () => {
  const trDir = mkdtempSync(join(tmpdir(), 'agy-lens-hud-trperf-'));
  try {
    const trPath = join(trDir, 'transcript.jsonl');

    // 1. Parallel tool calls: last GENERIC timestamp marks true generation end (10s, not 4s)
    writeFileSync(trPath, `${[
      JSON.stringify({ type: 'USER_INPUT', created_at: '2026-12-11T12:00:00Z', content: 'check' }),
      JSON.stringify({
        type: 'PLANNER_RESPONSE',
        status: 'DONE',
        created_at: '2026-12-11T12:00:00Z',
        input_tokens: 4_000,
        cache_read_tokens: 96_000,
        output_tokens: 1_000,
        tool_calls: [{ name: 'run_command' }, { name: 'read_file' }],
      }),
      JSON.stringify({ type: 'GENERIC', created_at: '2026-12-11T12:00:04Z', content: 'first tool' }),
      JSON.stringify({ type: 'GENERIC', created_at: '2026-12-11T12:00:10Z', content: 'second tool' }),
    ].join('\n')}\n`);

    const cache = {};
    const act1 = scanSessionActivity(trPath, cache);
    assert.equal(act1.lastPerf?.durationMs, 10_000);
    assert.equal(act1.lastPerf?.tokPerSec, 100);

    // Works through computeTurnPerf & renderStatus when cost.total_api_duration_ms is absent
    const agyPayload = {
      conversation_id: 'conv-agy-1',
      transcript_path: trPath,
      model: { id: 'gemini-4-neon-high', display_name: 'Gemini 4 Neon (High)' },
      context_window: { context_window_size: 1_000_000, used_percentage: 12 },
      cost: { total_usd: 0.42, estimated: true },
      cycle_mode: 'accept-edits',
      agent_state: 'working',
      terminal_width: 160,
    };
    const perf1 = computeTurnPerf(agyPayload, {}, DEFAULT_CONFIG, act1);
    assert.equal(perf1?.durationSec, 10);
    assert.equal(perf1?.tokPerSec, 100);
    assert.equal(perf1?.isSlow, false);

    const rendered = stripAnsi(renderStatus(agyPayload, { ...DEFAULT_CONFIG, lang: 'en', showPerf: true }, {
      inventory: sampleInv, cache: {}, skipSaveCache: true,
    }));
    assert.match(rendered, /10s · 100 t\/s/);

    // 2. Precedence: payload.cost.total_api_duration_ms still wins when provided
    const ccPayload = {
      ...agyPayload,
      context_window: { ...agyPayload.context_window, total_output_tokens: 400 },
      cost: { total_api_duration_ms: 4000 },
    };
    const perfCc = computeTurnPerf(ccPayload, {}, DEFAULT_CONFIG, act1);
    assert.equal(perfCc?.durationSec, 4);
    assert.equal(perfCc?.tokPerSec, 100);

    // 3. Incremental append: final answer without tool_calls uses file mtimeMs
    writeFileSync(trPath, `${[
      JSON.stringify({
        type: 'PLANNER_RESPONSE',
        status: 'DONE',
        created_at: '2026-12-11T12:00:20Z',
        input_tokens: 1_000,
        cache_read_tokens: 99_000,
        output_tokens: 1_200,
      }),
    ].join('\n')}\n`, { flag: 'a' });
    const finalMtime = new Date('2026-12-11T12:00:26.000Z');
    utimesSync(trPath, finalMtime, finalMtime);

    const act2 = scanSessionActivity(trPath, cache);
    assert.equal(act2.lastPerf?.durationMs, 6_000);
    assert.equal(act2.lastPerf?.tokPerSec, 200);

    // 4. Idle mtime drift (> 600s) is rejected and falls back cleanly to last valid closed step (10s / 100 t/s)
    const driftedMtime = new Date('2026-12-11T12:20:00.000Z');
    utimesSync(trPath, driftedMtime, driftedMtime);
    const actDrifted = scanSessionActivity(trPath, cache);
    assert.equal(actDrifted.lastPerf?.durationMs, 10_000);
    assert.equal(actDrifted.lastPerf?.tokPerSec, 100);

    // 5. Short step (< 2s) and tiny reply (< 50 tok) abstain instead of exploding tok/s
    const shortPath = join(trDir, 'short.jsonl');
    writeFileSync(shortPath, `${[
      JSON.stringify({
        type: 'PLANNER_RESPONSE',
        status: 'DONE',
        created_at: '2026-12-11T12:00:00Z',
        output_tokens: 400,
        tool_calls: [{ name: 'read_file' }],
      }),
      JSON.stringify({ type: 'GENERIC', created_at: '2026-12-11T12:00:01Z', content: 'fast' }),
    ].join('\n')}\n`);
    const actShort = scanSessionActivity(shortPath, {});
    assert.equal(actShort.lastPerf, null);
    assert.equal(computeTurnPerf(agyPayload, {}, DEFAULT_CONFIG, actShort), null);

    // 6. Slow threshold triggers isSlow / isCritical cleanly on transcript fallback
    const slowPerf = computeTurnPerf(agyPayload, {}, { ...DEFAULT_CONFIG, slowTurnSec: 15 }, {
      lastPerf: { durationMs: 32_000, outTokens: 1600, tokPerSec: 50 },
    });
    assert.equal(slowPerf?.durationSec, 32);
    assert.equal(slowPerf?.tokPerSec, 50);
    assert.equal(slowPerf?.isSlow, true);
    assert.equal(slowPerf?.isCritical, true);
  } finally {
    rmSync(trDir, { recursive: true, force: true });
  }
});
