#!/usr/bin/env node
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_CONFIG, normalizeBarGap, normalizeBarSize, normalizeBarStyle, normalizeBoolFlag, normalizeIcons, normalizeLang, normalizeMode, normalizeTheme } from './statusline.mjs';

const PLUGIN_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const opts = { mode: '', lang: '', theme: '', icons: '', barStyle: '', barSize: '', barGap: undefined, gap: undefined, showPerf: undefined, showIdle: undefined, padding: 0 };
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--mode' && argv[i + 1]) opts.mode = normalizeMode(argv[++i]);
    else if (arg === '--lang' && argv[i + 1]) opts.lang = normalizeLang(argv[++i]);
    else if (arg === '--theme' && argv[i + 1]) opts.theme = normalizeTheme(argv[++i]);
    else if (arg === '--icons' && argv[i + 1]) opts.icons = normalizeIcons(argv[++i]);
    else if ((arg === '--bar' || arg === '--bar-style') && argv[i + 1]) opts.barStyle = normalizeBarStyle(argv[++i]);
    else if (arg === '--bar-size' && argv[i + 1]) opts.barSize = normalizeBarSize(argv[++i]);
    else if (arg === '--bar-gap' && argv[i + 1]) {
      const g = normalizeBarGap(argv[++i]);
      if (g !== null) opts.barGap = g;
    } else if (arg === '--gap' && argv[i + 1]) opts.gap = Number(argv[++i]) > 0 ? 1 : 0;
    else if (arg === '--perf') {
      const next = normalizeBoolFlag(argv[i + 1]);
      if (next !== null) { opts.showPerf = next; i++; } else { opts.showPerf = true; }
    } else if (arg === '--no-perf') opts.showPerf = false;
    else if (arg === '--idle' || arg === '--show-idle') {
      const next = normalizeBoolFlag(argv[i + 1]);
      if (next !== null) { opts.showIdle = next; i++; } else { opts.showIdle = true; }
    } else if (arg === '--no-idle' || arg === '--hide-idle') opts.showIdle = false;
    else if (arg === '--padding' && argv[i + 1]) opts.padding = Math.max(0, Number(argv[++i]) || 0);
  }
  return opts;
}

export function installAgyLensHud({
  cliDir = process.env.ANTIGRAVITY_CLI_DATA_DIR || join(homedir(), '.gemini', 'antigravity-cli'),
  sourceRoot = PLUGIN_ROOT,
  platform = process.platform,
  mode = '',
  lang = '',
  theme = '',
  icons = '',
  barStyle = '',
  barSize = '',
  barGap = undefined,
  gap = undefined,
  showPerf = undefined,
  showIdle = undefined,
  padding = 0,
} = {}) {
  mkdirSync(cliDir, { recursive: true });

  // Copy runtime files into a stable directory under cliDir so npx cache cleanup never breaks statusLine
  const runtimeRoot = join(cliDir, 'agy-lens-hud');
  const runtimeHooksDir = join(runtimeRoot, 'hooks');
  const runtimeScriptsDir = join(runtimeRoot, 'scripts');
  const runtimeSrcDir = join(runtimeRoot, 'src');
  mkdirSync(runtimeHooksDir, { recursive: true });
  mkdirSync(runtimeScriptsDir, { recursive: true });
  rmSync(runtimeSrcDir, { recursive: true, force: true });

  copyFileSync(join(sourceRoot, 'scripts', 'statusline.mjs'), join(runtimeScriptsDir, 'statusline.mjs'));
  if (existsSync(join(sourceRoot, 'src'))) {
    cpSync(join(sourceRoot, 'src'), runtimeSrcDir, { recursive: true });
  }
  copyFileSync(join(sourceRoot, 'hooks', 'status-line.sh'), join(runtimeHooksDir, 'status-line.sh'));
  copyFileSync(join(sourceRoot, 'hooks', 'status-line.cmd'), join(runtimeHooksDir, 'status-line.cmd'));
  if (existsSync(join(sourceRoot, 'plugin.json'))) {
    copyFileSync(join(sourceRoot, 'plugin.json'), join(runtimeRoot, 'plugin.json'));
  }

  const hookPath = platform === 'win32'
    ? join(runtimeHooksDir, 'status-line.cmd')
    : join(runtimeHooksDir, 'status-line.sh');

  if (platform !== 'win32') {
    try {
      chmodSync(join(runtimeHooksDir, 'status-line.sh'), 0o755);
      chmodSync(join(runtimeScriptsDir, 'statusline.mjs'), 0o755);
    } catch {}
  }

  const settingsPath = join(cliDir, 'settings.json');
  const backupPath = join(cliDir, 'settings.json.agy-lens-hud.bak');
  const configPath = join(cliDir, 'agy-lens-hud.json');

  let settings = {};
  if (existsSync(settingsPath)) {
    const raw = readFileSync(settingsPath, 'utf8');
    try {
      settings = JSON.parse(raw);
    } catch (err) {
      throw new Error(`Invalid JSON in ${settingsPath}: ${err.message}`);
    }
    if (!existsSync(backupPath)) {
      copyFileSync(settingsPath, backupPath);
    }
  }

  const command = /\s/.test(hookPath) ? `"${hookPath}"` : hookPath;
  settings.statusLine = {
    type: 'command',
    command,
    padding,
    enabled: true,
  };
  writeFileSync(settingsPath, `${JSON.stringify(settings, null, 2)}\n`, 'utf8');

  let config = { ...DEFAULT_CONFIG };
  for (const existing of [configPath, join(cliDir, 'agy-lens.json'), join(cliDir, 'statusline-config.json')]) {
    if (existsSync(existing)) {
      try {
        config = { ...DEFAULT_CONFIG, ...JSON.parse(readFileSync(existing, 'utf8')) };
        break;
      } catch {}
    }
  }
  if (mode) config.mode = mode;
  if (lang) config.lang = lang;
  if (theme) config.theme = theme;
  if (icons) config.icons = icons;
  if (barStyle) config.barStyle = barStyle;
  if (barSize) config.barSize = barSize;
  if (barGap !== undefined) config.barGap = barGap;
  if (gap !== undefined) config.rowGap = gap;
  if (showPerf !== undefined) config.showPerf = Boolean(showPerf);
  if (showIdle !== undefined) config.showIdle = Boolean(showIdle);
  writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');

  return { settingsPath, backupPath, configPath, runtimeRoot, command, config };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  try {
    const opts = parseArgs(process.argv);
    const res = installAgyLensHud(opts);
    console.log('Agy Lens HUD installed.');
    console.log(`- runtime dir   : ${res.runtimeRoot}`);
    console.log(`- settings.json : ${res.settingsPath}`);
    console.log(`- config        : ${res.configPath} (mode=${res.config.mode}, theme=${res.config.theme}, icons=${res.config.icons}, bar=${res.config.barStyle}/${res.config.barSize}${res.config.barGap ? '/gap' : ''}, lang=${res.config.lang}, rowGap=${res.config.rowGap}, perf=${res.config.showPerf ? 'on' : 'off'}, idle=${res.config.showIdle ? 'on' : 'off'})`);
    console.log(`- command       : ${res.command}`);
    console.log('Hot-refresh an open agy session via Shift+Tab or /statusline off -> /statusline on.');
  } catch (err) {
    console.error(`Install failed: ${err.message}`);
    process.exitCode = 1;
  }
}
