import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  abbreviateMiddle,
  computeFiveHourBurnEta,
  DEFAULT_CONFIG,
  formatTokens,
  normalizeIcons,
  normalizeLang,
  normalizeMode,
  normalizeTheme,
  parseQuotas,
  readGitInfo,
  renderStatus,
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

  assert.equal(normalizeLang('en'), 'en');
  assert.equal(normalizeLang('English'), 'en');
  assert.equal(normalizeLang('zh'), 'zh-CN');
  assert.equal(normalizeLang('中文'), 'zh-CN');
  assert.equal(normalizeLang('xx'), '');

  for (const name of Object.keys(THEME_HEX)) {
    assert.equal(normalizeTheme(name), name);
  }
  assert.equal(normalizeTheme('unknown'), '');

  assert.equal(normalizeIcons('unicode'), 'unicode');
  assert.equal(normalizeIcons('ascii'), 'plain');
  assert.equal(normalizeIcons('nf'), 'nerd');
  assert.equal(normalizeIcons('bad'), '');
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
  assert.equal(enPlainIcons.includes('◆'), false);

  const med = stripAnsi(renderStatus(payload, { ...DEFAULT_CONFIG, mode: 'medium', lang: 'en', rowGap: 0 }, {
    inventory: sampleInv, activity: { skills: [], mcps: [] }, cache: {}, skipSaveCache: true, now,
  })).trim().split('\n');
  assert.equal(med.length, 2);

  const cmp = stripAnsi(renderStatus(payload, { ...DEFAULT_CONFIG, mode: 'compact', lang: 'en', rowGap: 1 }, {
    inventory: sampleInv, activity: { skills: [], mcps: [] }, cache: {}, skipSaveCache: true, now,
  })).trim().split('\n');
  assert.equal(cmp.length, 1);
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
  assert.match(helpRes.stdout, /Agy Lens HUD CLI/);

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
      gap: 1,
    });

    assert.equal(existsSync(join(inst.runtimeRoot, 'scripts', 'statusline.mjs')), true);
    assert.equal(existsSync(join(inst.runtimeRoot, 'hooks', 'status-line.sh')), true);

    const settingsAfter = JSON.parse(readFileSync(inst.settingsPath, 'utf8'));
    assert.equal(settingsAfter.model, 'Gemini 4 Neon');
    assert.deepEqual(settingsAfter.trustedWorkspaces, ['/tmp/a']);
    assert.equal(settingsAfter.statusLine.enabled, true);
    assert.equal(settingsAfter.statusLine.command, join(cliDir, 'agy-lens-hud', 'hooks', 'status-line.sh'));

    const cfgAfter = JSON.parse(readFileSync(inst.configPath, 'utf8'));
    assert.equal(cfgAfter.theme, 'amber');
    assert.equal(cfgAfter.lang, 'en');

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
