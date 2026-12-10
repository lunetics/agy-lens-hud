#!/usr/bin/env node
import { appendFileSync, existsSync, readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  DEBUG_LOG_PATH,
  DEFAULT_CONFIG,
  normalizeBarGap,
  normalizeBarSize,
  normalizeBarStyle,
  normalizeBoolFlag,
  normalizeIcons,
  normalizeMode,
  normalizeTheme,
  readJsonSafe,
  resetUserConfig,
  resolveBarWidths,
  resolveConfig,
  resolveEffectiveBarStyle,
  SETTINGS_PATH,
  USER_CONFIG_PATH,
  writeUserConfig,
} from '../src/config.mjs';
import { detectSystemLang, I18N, normalizeLang, resolveEffectiveLang } from '../src/i18n.mjs';
import { buildPalette, ICONS, THEME_HEX } from '../src/themes.mjs';
import { buildLineMeter } from '../src/meters.mjs';
import {
  computeFiveHourBurnEta,
  computeTurnPerf,
  parseQuotas,
  readGitInfo,
  scanLoadedInventory,
  scanSessionActivity,
} from '../src/collectors.mjs';
import { abbreviateMiddle, displayWidth, formatTokens, renderStatus, stripAnsi } from '../src/render.mjs';
import { buildSamplePayload, runInteractiveConfig } from '../src/configure.mjs';

export {
  abbreviateMiddle,
  computeFiveHourBurnEta,
  computeTurnPerf,
  DEFAULT_CONFIG,
  detectSystemLang,
  displayWidth,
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
  resolveConfig,
  resolveEffectiveBarStyle,
  resolveEffectiveLang,
  scanSessionActivity,
  stripAnsi,
  THEME_HEX,
};

function runDoctor() {
  const cfg = resolveConfig();
  const effectiveLang = resolveEffectiveLang(cfg.lang);
  const t = I18N[effectiveLang] || I18N.en;
  const P = buildPalette(cfg.theme);
  const settings = readJsonSafe(SETTINGS_PATH, null);
  const sl = settings?.statusLine;
  const ok = `${P.ok}OK${P.reset}`;
  const warn = `${P.warn}WARN${P.reset}`;
  const fail = `${P.danger}FAIL${P.reset}`;

  const lines = [];
  lines.push(`${P.bold}${P.model}Agy Lens HUD Doctor${P.reset}`);
  lines.push(`- Node.js     : ${ok} ${process.version} (${process.execPath})`);
  lines.push(`- Settings    : ${settings ? ok : fail} ${SETTINGS_PATH}`);
  if (sl) {
    const enabledTag = sl.enabled !== false ? ok : warn;
    lines.push(`- statusLine  : ${enabledTag} enabled=${sl.enabled !== false}, padding=${sl.padding ?? 0}`);
    lines.push(`- command     : ${sl.command || '(empty)'}`);
  } else {
    lines.push(`- statusLine  : ${fail} not configured`);
  }
  const effectiveBarStyle = resolveEffectiveBarStyle(cfg);
  const barLabel = effectiveBarStyle === cfg.barStyle ? cfg.barStyle : `${cfg.barStyle}(${effectiveBarStyle})`;
  const barSpec = `${barLabel}/${cfg.barSize}${cfg.barGap ? '/gap' : ''}`;
  const langLabel = cfg.lang === 'auto' ? `auto(${effectiveLang})` : cfg.lang;
  lines.push(`- Config file : ${existsSync(USER_CONFIG_PATH) ? ok : warn} ${USER_CONFIG_PATH}`);
  lines.push(`- Active cfg  : mode=${cfg.mode}, theme=${cfg.theme}, icons=${cfg.icons}, bar=${barSpec}, lang=${langLabel}, rowGap=${cfg.rowGap}, perf=${cfg.showPerf ? 'on' : 'off'}, idle=${cfg.showIdle ? 'on' : 'off'}`);
  lines.push(`- Alerts      : compactWarn=${formatTokens(cfg.compactWarnTokens)}, cacheLow=${cfg.cacheLowPct}%, slowTurn=${cfg.slowTurnSec}s, quotaBurn=${cfg.quotaBurnWarn}(<${cfg.quotaBurnThresholdPct}%)`);
  const ic = ICONS[cfg.icons] || ICONS.unicode;
  const sampleW = resolveBarWidths(cfg.barSize).quota;
  lines.push(`- Bar styles  : blocks ${buildLineMeter(62, sampleW, false, false, P, ic, 'blocks', cfg.barGap)}  dots ${buildLineMeter(62, sampleW, false, false, P, ic, 'dots', cfg.barGap)}  pill ${buildLineMeter(62, sampleW, false, false, P, ic, 'pill', cfg.barGap)}  solid ${buildLineMeter(62, sampleW, false, false, P, ic, 'solid', cfg.barGap)}  line ${buildLineMeter(62, sampleW, false, false, P, ic, 'line', cfg.barGap)}`);

  const inv = scanLoadedInventory(process.cwd(), {});
  lines.push(`- Inventory   : ${t.skills} ${inv.skillCount} · ${t.plugins} ${inv.plugins.length} (${inv.plugins.join(', ') || 'none'}) · MCP ${inv.mcps.length} (${inv.mcps.join(', ') || 'none'})`);
  lines.push('');
  lines.push(`${P.label}Preview (${cfg.mode} / ${cfg.theme} / ${effectiveBarStyle} / ${effectiveLang}):${P.reset}`);
  lines.push(renderStatus(buildSamplePayload(), cfg, {
    skipSaveCache: true,
    cache: {},
    activity: { skills: [], mcps: [], tokens: { input: 3_800, cacheRead: 91_200, output: 19_000, turns: 4 } },
  }).trimEnd());
  process.stdout.write(`${lines.join('\n')}\n`);
}

function handleCliSubcommand(argv) {
  const cmd = String(argv[2] || '').trim().toLowerCase();
  if (cmd === 'doctor' || cmd === '--doctor') {
    runDoctor();
    return true;
  }
  if (cmd === 'config' || cmd === 'configure' || cmd === 'ui') {
    const sub = String(argv[3] || '').trim().toLowerCase();
    if (!sub) {
      runInteractiveConfig();
      return true;
    }
    if (sub === 'path' || sub === 'file') {
      process.stdout.write(`${USER_CONFIG_PATH}\n`);
      return true;
    }
    if (sub === 'show' || sub === 'get' || sub === 'cat' || sub === 'print') {
      process.stdout.write(`${JSON.stringify(resolveConfig(), null, 2)}\n`);
      return true;
    }
    if (sub === 'reset' || sub === 'default' || sub === 'defaults') {
      resetUserConfig();
      process.stdout.write(`config reset to defaults -> ${USER_CONFIG_PATH}\n`);
      return true;
    }
    process.stderr.write(`Unknown config subcommand "${argv[3]}". Use: config | config path | config show | config reset\n`);
    process.exitCode = 1;
    return true;
  }
  if (cmd === 'theme' || cmd === '--theme') {
    const val = argv[3];
    const themes = Object.keys(THEME_HEX).join(' | ');
    if (!val) {
      const { theme } = resolveConfig();
      process.stdout.write(`theme: ${theme}\nAvailable: ${themes}\n`);
      return true;
    }
    const nextTheme = normalizeTheme(val);
    if (!nextTheme) {
      process.stderr.write(`Unknown theme "${val}". Use: ${themes}\n`);
      process.exitCode = 1;
      return true;
    }
    writeUserConfig({ theme: nextTheme });
    process.stdout.write(`theme -> ${nextTheme}\n`);
    return true;
  }
  if (cmd === 'icons' || cmd === '--icons') {
    const val = argv[3];
    if (!val) {
      const { icons } = resolveConfig();
      process.stdout.write(`icons: ${icons}\nAvailable: unicode | plain | nerd\n`);
      return true;
    }
    const nextIcons = normalizeIcons(val);
    if (!nextIcons) {
      process.stderr.write(`Unknown icons "${val}". Use: unicode | plain | nerd\n`);
      process.exitCode = 1;
      return true;
    }
    writeUserConfig({ icons: nextIcons });
    process.stdout.write(`icons -> ${nextIcons}\n`);
    return true;
  }
  if (cmd === 'bar' || cmd === '--bar' || cmd === 'bar-style' || cmd === '--bar-style') {
    const val = argv[3];
    const cfg = resolveConfig();
    const t = I18N[resolveEffectiveLang(cfg.lang)] || I18N.en;
    if (!val) {
      const eff = resolveEffectiveBarStyle(cfg);
      process.stdout.write(`barStyle: ${cfg.barStyle}${eff !== cfg.barStyle ? ` (${eff})` : ''} | barSize: ${cfg.barSize} | barGap: ${cfg.barGap}\nAvailable styles: blocks | dots | pill | solid | line\n`);
      return true;
    }
    const nextBar = normalizeBarStyle(val);
    if (!nextBar) {
      process.stderr.write(`Unknown bar style "${val}". Use: blocks | dots | pill | solid | line\n`);
      process.exitCode = 1;
      return true;
    }
    writeUserConfig({ barStyle: nextBar });
    process.stdout.write(`barStyle -> ${nextBar} (${t.barStyleLabels[nextBar]})\n`);
    return true;
  }
  if (cmd === 'bar-size' || cmd === '--bar-size') {
    const val = argv[3];
    const cfg = resolveConfig();
    if (!val) {
      process.stdout.write(`barSize: ${cfg.barSize}\nAvailable: sm | md | lg\n`);
      return true;
    }
    const nextSize = normalizeBarSize(val);
    if (!nextSize) {
      process.stderr.write(`Unknown bar size "${val}". Use: sm | md | lg\n`);
      process.exitCode = 1;
      return true;
    }
    writeUserConfig({ barSize: nextSize });
    process.stdout.write(`barSize -> ${nextSize}\n`);
    return true;
  }
  if (cmd === 'bar-gap' || cmd === '--bar-gap') {
    const val = argv[3];
    const cfg = resolveConfig();
    if (val === undefined) {
      process.stdout.write(`barGap: ${cfg.barGap}\nUse: bar-gap 0 (connected) | bar-gap 1 (spaced)\n`);
      return true;
    }
    const nextGap = normalizeBarGap(val);
    if (nextGap === null) {
      process.stderr.write(`Unknown bar gap "${val}". Use: 0 | 1\n`);
      process.exitCode = 1;
      return true;
    }
    writeUserConfig({ barGap: nextGap });
    process.stdout.write(`barGap -> ${nextGap}\n`);
    return true;
  }
  if (cmd === 'perf' || cmd === '--perf') {
    const val = argv[3];
    const cfg = resolveConfig();
    if (val === undefined) {
      process.stdout.write(`showPerf: ${cfg.showPerf ? 'on' : 'off'}\nUse: perf on | perf off\n`);
      return true;
    }
    const nextPerf = normalizeBoolFlag(val);
    if (nextPerf === null) {
      process.stderr.write(`Unknown perf value "${val}". Use: on | off\n`);
      process.exitCode = 1;
      return true;
    }
    writeUserConfig({ showPerf: nextPerf });
    process.stdout.write(`showPerf -> ${nextPerf ? 'on' : 'off'}\n`);
    return true;
  }
  if (cmd === 'idle' || cmd === '--idle' || cmd === 'show-idle' || cmd === '--show-idle') {
    const val = argv[3];
    const cfg = resolveConfig();
    if (val === undefined) {
      process.stdout.write(`showIdle: ${cfg.showIdle ? 'on' : 'off'}\nUse: idle on | idle off\n`);
      return true;
    }
    const nextIdle = normalizeBoolFlag(val);
    if (nextIdle === null) {
      process.stderr.write(`Unknown idle value "${val}". Use: on | off\n`);
      process.exitCode = 1;
      return true;
    }
    writeUserConfig({ showIdle: nextIdle });
    process.stdout.write(`showIdle -> ${nextIdle ? 'on' : 'off'}\n`);
    return true;
  }
  if (cmd === 'lang' || cmd === '--lang') {
    const val = argv[3];
    if (!val) {
      const { lang } = resolveConfig();
      const eff = resolveEffectiveLang(lang);
      process.stdout.write(`lang: ${lang}${lang === 'auto' ? ` (${eff})` : ''}\nAvailable: auto | en | zh-CN | zh-Hant | ja | ko\n`);
      return true;
    }
    const nextLang = normalizeLang(val);
    if (!nextLang) {
      process.stderr.write(`Unknown language "${val}". Use: auto | en | zh-CN | zh-Hant | ja | ko\n`);
      process.exitCode = 1;
      return true;
    }
    writeUserConfig({ lang: nextLang });
    const eff = resolveEffectiveLang(nextLang);
    process.stdout.write(`lang -> ${nextLang}${nextLang === 'auto' ? ` (${eff})` : ''}\n`);
    return true;
  }
  if (cmd === 'gap' || cmd === '--gap') {
    const val = argv[3];
    const cfg = resolveConfig();
    const t = I18N[resolveEffectiveLang(cfg.lang)] || I18N.en;
    if (val === undefined) {
      process.stdout.write(`rowGap: ${cfg.rowGap ? t.gapOn : t.gapOff}\nUse: gap 1 | gap 0\n`);
      return true;
    }
    const rawGap = String(val).trim().toLowerCase();
    let nextGap = null;
    if (rawGap === '0' || rawGap === 'off' || rawGap === 'false' || rawGap === 'compact' || rawGap === '紧凑') nextGap = 0;
    else if (rawGap === '1' || rawGap === 'on' || rawGap === 'true' || rawGap === 'spacious' || rawGap === '宽松') nextGap = 1;
    if (nextGap === null) {
      process.stderr.write(`Unknown row gap "${val}". Use: 0 | 1\n`);
      process.exitCode = 1;
      return true;
    }
    writeUserConfig({ rowGap: nextGap });
    process.stdout.write(`rowGap -> ${nextGap ? t.gapOn : t.gapOff}\n`);
    return true;
  }
  if (cmd === 'mode' || cmd === '--mode') {
    const nextRaw = argv[3];
    const cfg = resolveConfig();
    const t = I18N[resolveEffectiveLang(cfg.lang)] || I18N.en;
    if (!nextRaw) {
      process.stdout.write(`mode: ${cfg.mode} — ${t.modeLabels[cfg.mode]} | theme: ${cfg.theme} | lang: ${cfg.lang} | rowGap: ${cfg.rowGap}\nUse: mode compact (1) | medium (2) | full (3)\n`);
      return true;
    }
    const normalized = normalizeMode(nextRaw);
    if (!normalized) {
      process.stderr.write(`Unknown mode "${nextRaw}". Use: compact (1) | medium (2) | full (3)\n`);
      process.exitCode = 1;
      return true;
    }
    writeUserConfig({ mode: normalized });
    process.stdout.write(`mode -> ${normalized} (${t.modeLabels[normalized]})\n`);
    return true;
  }
  return false;
}

function main() {
  if (handleCliSubcommand(process.argv)) return;

  let raw = '';
  try {
    raw = readFileSync(0, 'utf8');
  } catch {
    raw = '';
  }

  let payload = {};
  if (raw.trim()) {
    try {
      payload = JSON.parse(raw);
    } catch {
      payload = {};
    }
  }

  if (process.env.AGY_LENS_HUD_DEBUG === '1' || process.env.AGY_LENS_DEBUG === '1' || process.env.AGY_STATUSLINE_DEBUG === '1') {
    try {
      appendFileSync(DEBUG_LOG_PATH, `${JSON.stringify({ ts: new Date().toISOString(), payload })}\n`, 'utf8');
    } catch {}
  }

  const cfg = resolveConfig();
  const output = renderStatus(payload, cfg);
  process.stdout.write(output);
}

const isDirectRun = (() => {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
})();

if (isDirectRun) {
  try {
    main();
  } catch {
    process.stdout.write('\n');
  }
}
