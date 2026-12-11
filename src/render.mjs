import { basename } from 'node:path';
import { resolveBarWidths, resolveEffectiveBarStyle } from './config.mjs';
import { I18N, resolveEffectiveLang } from './i18n.mjs';
import { buildPalette, ICONS } from './themes.mjs';
import { buildLineMeter } from './meters.mjs';
import {
  computeFiveHourBurnEta,
  computeTurnPerf,
  loadCache,
  parseQuotas,
  readGitInfo,
  resolveTranscriptPath,
  saveCache,
  scanLoadedInventory,
  scanSessionActivity,
} from './collectors.mjs';

const ANSI_RE = /\x1b\[[0-9;]*m/g;

export function stripAnsi(str) {
  return String(str).replace(ANSI_RE, '');
}

function charWidth(cp) {
  if (
    (cp >= 0x1100 && cp <= 0x115f) ||
    (cp >= 0x2e80 && cp <= 0xa4cf) ||
    (cp >= 0xac00 && cp <= 0xd7a3) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xfe10 && cp <= 0xfe6f) ||
    (cp >= 0xff00 && cp <= 0xff60) ||
    (cp >= 0xffe0 && cp <= 0xffe6) ||
    (cp >= 0x1f300 && cp <= 0x1faff)
  ) {
    return 2;
  }
  return 1;
}

export function displayWidth(str) {
  let w = 0;
  for (const ch of stripAnsi(str)) w += charWidth(ch.codePointAt(0));
  return w;
}

function truncateAnsi(str, maxCols, resetSeq) {
  if (!Number.isFinite(maxCols) || maxCols <= 8) return str;
  if (displayWidth(str) <= maxCols) return str;
  let out = '';
  let w = 0;
  let i = 0;
  const target = maxCols - 1;
  while (i < str.length) {
    if (str[i] === '\x1b' && str[i + 1] === '[') {
      const end = str.indexOf('m', i);
      if (end !== -1) {
        out += str.slice(i, end + 1);
        i = end + 1;
        continue;
      }
    }
    const cp = str.codePointAt(i);
    const ch = String.fromCodePoint(cp);
    const cw = charWidth(cp);
    if (w + cw > target) break;
    out += ch;
    w += cw;
    i += ch.length;
  }
  return `${out}…${resetSeq}`;
}

export function abbreviateMiddle(str, maxLen) {
  const s = String(str || '');
  if (!Number.isFinite(maxLen) || maxLen <= 0 || s.length <= maxLen) return s;
  if (maxLen <= 10) return `${s.slice(0, maxLen - 1)}…`;
  const keepTail = Math.min(12, Math.max(6, Math.floor((maxLen - 1) * 0.42)));
  const keepHead = Math.max(4, maxLen - 1 - keepTail);
  return `${s.slice(0, keepHead)}…${s.slice(s.length - keepTail)}`;
}

export function formatTokens(n) {
  if (!Number.isFinite(n) || n < 0) return '0';
  if (n >= 1_000_000) {
    const val = (n / 1_000_000).toFixed(1).replace(/\.0$/, '');
    return `${val}M`;
  }
  if (n >= 1_000) {
    const val = n / 1_000;
    return val >= 100 ? `${Math.round(val)}K` : `${val.toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(Math.round(n));
}

function renderRow(items, maxCols, P) {
  const sep = ` ${P.muted}│${P.reset} `;
  const sepCompact = `${P.muted}│${P.reset}`;
  const active = items.filter(it => it && it.text);
  if (active.length === 0) return '';
  const list = [...active];
  const joinLine = arr => arr.map(it => it.text).join(sep);

  while (list.length > 1 && displayWidth(joinLine(list)) > maxCols) {
    let maxPri = -1;
    let dropIdx = -1;
    for (let i = list.length - 1; i >= 0; i--) {
      const pri = Number(list[i].priority) || 1;
      if (pri > maxPri) {
        maxPri = pri;
        dropIdx = i;
      }
    }
    if (maxPri <= 1 || dropIdx === -1) break;
    list.splice(dropIdx, 1);
  }

  let rendered = joinLine(list);
  if (displayWidth(rendered) > maxCols) {
    rendered = list.map(it => it.text).join(sepCompact);
  }
  return truncateAnsi(rendered, maxCols, P.reset);
}

function formatModel(modelObj, t) {
  if (!modelObj) return t.noModel;
  let name = String(modelObj.display_name || modelObj.id || t.unknownModel).trim();
  const effort = modelObj.effort ? String(modelObj.effort).trim() : '';
  if (effort && !new RegExp(`\\(${effort}\\)`, 'i').test(name)) name = `${name} (${effort})`;
  return name;
}

function formatModeAndState(payload, cfg, P) {
  const parts = [];
  const mode = String(payload?.cycle_mode || payload?.mode || '').trim().toLowerCase();
  if (mode) {
    const modeMap = {
      plan: `${P.modePlan}Plan${P.reset}`,
      'accept-edits': `${P.warn}Accept-Edits${P.reset}`,
      auto: `${P.modeAuto}Auto${P.reset}`,
      default: `${P.accent}Default${P.reset}`,
    };
    parts.push(modeMap[mode] || `${P.accent}${mode}${P.reset}`);
  }

  const state = String(payload?.agent_state || '').trim().toLowerCase();
  if (state && state !== 'idle') {
    const stateMap = {
      thinking: `${P.modePlan}Thinking${P.reset}`,
      working: `${P.model}Working${P.reset}`,
      tool: `${P.warn}Tool${P.reset}`,
      tool_use: `${P.warn}Tool${P.reset}`,
      reviewing: `${P.dir}Reviewing${P.reset}`,
      initializing: `${P.label}Init${P.reset}`,
      auth: `${P.warn}Auth${P.reset}`,
      error: `${P.danger}${P.bold}Error${P.reset}`,
      blocked: `${P.danger}Blocked${P.reset}`,
    };
    parts.push(stateMap[state] || `${P.accent}${state}${P.reset}`);
  } else if (cfg?.showIdle) {
    parts.push(`${P.ok}Idle${P.reset}`);
  }
  return parts.join(` ${P.muted}·${P.reset} `);
}

function formatSandbox(payload, t, P) {
  const sb = payload?.sandbox;
  if (!sb) return '';
  if (typeof sb === 'string') {
    const s = sb.trim().toLowerCase();
    if (!s || s === 'off' || s === 'disabled' || s === 'none') return '';
    return `${P.label}${t.sandbox}:${sb}${P.reset}`;
  }
  if (typeof sb === 'object' && sb.enabled) {
    return `${P.label}${t.sandbox}${sb.network === false ? `(${t.noNet})` : ''}${P.reset}`;
  }
  return '';
}

function formatContextInfo(cw, cfg, t, P, ic, effectiveBarStyle, barWidths) {
  const ctxWidth = cfg.mode === 'compact' ? barWidths.compactContext : barWidths.context;
  if (!cw || typeof cw !== 'object') {
    return {
      bar: buildLineMeter(0, ctxWidth, false, false, P, ic, effectiveBarStyle, cfg.barGap),
      summary: `${P.ok}0%${P.reset} ${P.label}(${t.ready})${P.reset}`,
      compactAlert: '',
    };
  }
  const size = Number(cw.context_window_size) || 0;
  const cu = cw.current_usage && typeof cw.current_usage === 'object' ? cw.current_usage : null;

  let usedTokens = null;
  let cacheRead = 0;
  let hasUsageSample = false;
  if (cu) {
    const inp = Number(cu.input_tokens) || 0;
    cacheRead = Number(cu.cache_read_input_tokens) || 0;
    const cacheCreate = Number(cu.cache_creation_input_tokens) || 0;
    usedTokens = inp + cacheRead + cacheCreate;
    hasUsageSample = usedTokens > 0;
  }

  let pct = cw.used_percentage != null && Number.isFinite(Number(cw.used_percentage))
    ? Number(cw.used_percentage)
    : null;

  if (pct === null && usedTokens !== null && size > 0) pct = (usedTokens / size) * 100;
  if (usedTokens === null && pct !== null && size > 0) usedTokens = Math.round((pct / 100) * size);
  if (usedTokens === null && Number(cw.total_input_tokens) > 0) {
    usedTokens = Number(cw.total_input_tokens);
    if (pct === null && size > 0) pct = (usedTokens / size) * 100;
  }

  const pctNum = pct !== null ? Math.round(pct) : 0;
  const hitCompactWarn = cfg.compactWarnTokens > 0 && usedTokens !== null && usedTokens >= cfg.compactWarnTokens;
  const pctColor = pctNum >= 80 ? P.danger : (pctNum >= 50 || hitCompactWarn) ? P.warn : P.ok;
  const bar = buildLineMeter(pctNum, ctxWidth, false, hitCompactWarn, P, ic, effectiveBarStyle, cfg.barGap);

  let cacheRendered = '';
  let cacheAlert = false;
  if (hasUsageSample && usedTokens > 0) {
    const cachePct = Math.min(100, Math.round((cacheRead / usedTokens) * 100));
    if (cfg.cacheLowPct > 0 && usedTokens >= 20_000 && cachePct < cfg.cacheLowPct) {
      cacheAlert = true;
      const alertColor = cachePct < 15 ? P.danger : P.warn;
      cacheRendered = `${alertColor}${ic.warn} ${t.cache} ${cachePct}%${P.reset}`;
    } else if (cacheRead > 0) {
      cacheRendered = `${P.label}${t.cache} ${cachePct}%${P.reset}`;
    }
  }

  let detail = '';
  if (size > 0) {
    const usedStr = usedTokens !== null ? formatTokens(usedTokens) : '0';
    detail = `${usedStr}/${formatTokens(size)}`;
  } else if (usedTokens !== null && usedTokens > 0) {
    detail = `${formatTokens(usedTokens)} tok`;
  } else if (pct === null) {
    detail = t.ready;
  }

  let summary = `${pctColor}${pctNum}%${P.reset}`;
  if (detail && cacheRendered && (cfg.mode === 'full' || cacheAlert)) {
    summary += ` ${P.label}(${detail} · ${P.reset}${cacheRendered}${P.label})${P.reset}`;
  } else if (detail) {
    summary += ` ${P.label}(${detail})${P.reset}`;
  }

  const compactAlert = hitCompactWarn ? `${P.warn}${ic.warn} ${t.suggestCompact}${P.reset}` : '';
  return { bar, summary, compactAlert };
}

function formatPerfChips(payload, activity, perf, cfg, t, P, ic) {
  if (!cfg?.showPerf) return { tok: '', speed: '' };

  const trTok = activity?.tokens;
  const cw = payload?.context_window;
  let totalIn = 0;
  let cacheRead = 0;
  let totalOut = 0;

  if (trTok && trTok.turns > 0) {
    totalIn = trTok.input + trTok.cacheRead;
    cacheRead = trTok.cacheRead;
    totalOut = trTok.output;
  } else if (cw && typeof cw === 'object') {
    const cu = cw.current_usage && typeof cw.current_usage === 'object' ? cw.current_usage : null;
    const totIn = Number(cw.total_input_tokens) || 0;
    const totOut = Number(cw.total_output_tokens) || 0;
    const cuIn = cu ? (Number(cu.input_tokens) || 0) + (Number(cu.cache_read_input_tokens) || 0) + (Number(cu.cache_creation_input_tokens) || 0) : 0;
    const cuCr = cu ? (Number(cu.cache_read_input_tokens) || 0) : 0;
    const cuOut = cu ? (Number(cu.output_tokens) || 0) : 0;
    totalIn = Math.max(totIn, cuIn);
    cacheRead = totIn > cuIn ? 0 : cuCr;
    totalOut = Math.max(totOut, cuOut);
  }

  let tok = '';
  const grandTotal = totalIn + totalOut;
  if (grandTotal > 0) {
    const cacheTag = cacheRead > 0 && totalIn > 0
      ? `·${Math.min(100, Math.round((cacheRead / totalIn) * 100))}%`
      : '';
    tok = `${P.label}${t.tokLabel} ${P.text}${formatTokens(grandTotal)}${P.label} (${t.tokIn} ${formatTokens(totalIn)}${cacheTag}/${t.tokOut} ${formatTokens(totalOut)})${P.reset}`;
  }

  let speed = '';
  if (perf) {
    const secStr = perf.durationSec >= 10 ? `${Math.round(perf.durationSec)}s` : `${perf.durationSec.toFixed(1)}s`;
    const speedPart = perf.tokPerSec ? ` · ${perf.tokPerSec} t/s` : '';
    const color = perf.isCritical ? P.danger : perf.isSlow ? P.warn : P.label;
    const prefix = perf.isSlow ? `${ic.warn} ` : '';
    speed = `${color}${prefix}${t.speedLabel}${secStr}${speedPart}${P.reset}`;
  }

  return { tok, speed };
}

function formatQuotaChip(label, bucket, withBar, t, P, ic, burnAlert = null, effectiveBarStyle = 'blocks', quotaWidth = 8, barGap = 0) {
  if (!bucket) return '';
  const { remainPct, countdown } = bucket;
  const color = remainPct <= 15 || burnAlert?.critical ? P.danger : (remainPct <= 40 || burnAlert) ? P.warn : P.ok;
  const barPart = withBar ? `${buildLineMeter(remainPct, quotaWidth, true, false, P, ic, effectiveBarStyle, barGap)} ` : '';

  const metaParts = [];
  if (countdown) {
    const resetGap = ic.reset === '↻' ? ' ' : '';
    metaParts.push(`${ic.reset}${resetGap}${countdown}`);
  }
  if (burnAlert?.etaText) {
    const bColor = burnAlert.critical ? P.danger : P.warn;
    metaParts.push(`${bColor}${ic.warn}~${burnAlert.etaText}${t.burnSuffix}${P.reset}${P.label}`);
  }
  const metaPart = metaParts.length > 0 ? ` ${P.label}(${metaParts.join(' · ')})${P.reset}` : '';

  return `${P.label}${label}${P.reset} ${barPart}${color}${remainPct}%${P.reset}${metaPart}`;
}

function buildWorkspaceLabel(payload, maxBranchLen, P, ic) {
  const currentDir = payload?.workspace?.current_dir || payload?.cwd || '';
  if (!currentDir) return '';
  const dirName = basename(currentDir) || currentDir;
  const gitInfo = readGitInfo(currentDir);
  const rawBranch = String(payload?.vcs?.branch || '') || gitInfo.branch;
  const dirty = payload?.vcs?.dirty === true ? '*' : '';
  const wtPrefix = gitInfo.isWorktree ? `${P.warn}[worktree]${P.reset} ` : '';

  if (!rawBranch) return `${wtPrefix}${P.dir}${ic.dir}${dirName}${P.reset}`;
  const branch = maxBranchLen > 0 ? abbreviateMiddle(rawBranch, maxBranchLen) : rawBranch;
  return `${wtPrefix}${P.dir}${ic.dir}${dirName}${P.reset} ${P.branch}(${ic.branch}${branch}${dirty})${P.reset}`;
}

function joinRows(rows, rowGap) {
  const valid = rows.filter(Boolean);
  if (valid.length === 0) return '\n';
  const glue = rowGap > 0 ? '\n \n' : '\n';
  return `${valid.join(glue)}\n`;
}

export function renderStatus(payload, cfg, options = {}) {
  const { mode, rowGap } = cfg;
  const effectiveLang = resolveEffectiveLang(cfg.lang, options.env);
  const t = I18N[effectiveLang] || I18N.en;
  const P = buildPalette(cfg.theme);
  const ic = ICONS[cfg.icons] || ICONS.unicode;
  const effectiveBarStyle = resolveEffectiveBarStyle(cfg);
  const barWidths = resolveBarWidths(cfg.barSize);
  const termWidth = Number(payload.terminal_width) > 20 ? Number(payload.terminal_width) : 120;
  const projectDir = payload?.workspace?.project_dir || payload?.workspace?.current_dir || payload?.cwd || '';

  const cache = options.cache ?? loadCache();
  let inv = { plugins: [], mcps: [], skillCount: 0, rules: [], stack: [] };
  try {
    inv = options.inventory ?? scanLoadedInventory(projectDir, cache);
  } catch {}

  let activity = { skills: [], mcps: [], tokens: { input: 0, cacheRead: 0, output: 0, turns: 0 } };
  try {
    activity = options.activity ?? scanSessionActivity(resolveTranscriptPath(payload), cache);
  } catch {}

  const modelText = `${P.bold}${P.model}${ic.model}${formatModel(payload.model, t)}${P.reset}`;
  const modeStateText = formatModeAndState(payload, cfg, P);
  const sandboxText = formatSandbox(payload, t, P);
  const ctx = formatContextInfo(payload.context_window, cfg, t, P, ic, effectiveBarStyle, barWidths);
  const quotas = parseQuotas(payload, options.now);
  const burnAlert = computeFiveHourBurnEta(quotas.fiveHour, cache, cfg, options.now);
  const perf = cfg.showPerf ? computeTurnPerf(payload, cache, cfg, activity) : null;
  const perfChips = formatPerfChips(payload, activity, perf, cfg, t, P, ic);
  if (!options.skipSaveCache) saveCache(cache);

  const runningSubs = Array.isArray(payload.subagents)
    ? payload.subagents.filter(s => s && s.status === 'running').length
    : 0;
  const tasks = Number(payload.task_count) || 0;
  const queued = Number(payload.pending_input_count) || 0;
  const confirmPending = payload.tool_confirmation_pending === true;
  const costUsd = payload?.cost && Number(payload.cost.total_usd) > 0 ? Number(payload.cost.total_usd) : 0;

  const dynamicBranchCap = reservedCols => {
    const avail = termWidth - reservedCols;
    if (avail >= 52) return 0;
    return Math.max(18, avail);
  };

  if (mode === 'compact') {
    const ws = buildWorkspaceLabel(payload, dynamicBranchCap(76), P, ic);
    const skillSignal = activity.skills.length > 0
      ? `${P.warn}${t.usedShort}:${activity.skills.slice(-2).join(',')}${P.reset}`
      : `${P.label}${t.skills} ${P.accent}${inv.skillCount}${P.reset}`;

    const items = [
      { text: modelText, priority: 1 },
      { text: `${ctx.bar} ${ctx.summary}`, priority: 1 },
      { text: ctx.compactAlert, priority: 1 },
      { text: confirmPending ? `${P.danger}${P.bold}${ic.warn} ${t.confirm}${P.reset}` : '', priority: 1 },
      { text: formatQuotaChip('5h', quotas.fiveHour, false, t, P, ic, burnAlert), priority: 2 },
      { text: ws, priority: 2 },
      { text: skillSignal, priority: 2 },
      { text: runningSubs > 0 ? `${P.warn}${t.subagents} ${runningSubs}${P.reset}` : '', priority: 3 },
      { text: tasks > 0 ? `${P.warn}${t.bgTasks} ${tasks}${P.reset}` : '', priority: 3 },
    ];
    return `${renderRow(items, termWidth, P)}\n`;
  }

  if (mode === 'medium') {
    const ws = buildWorkspaceLabel(payload, dynamicBranchCap(78), P, ic);
    const row1 = renderRow([
      { text: modelText, priority: 1 },
      { text: modeStateText, priority: 2 },
      { text: `${ctx.bar} ${ctx.summary}`, priority: 1 },
      { text: ctx.compactAlert, priority: 1 },
      { text: formatQuotaChip('5h', quotas.fiveHour, false, t, P, ic, burnAlert), priority: 2 },
      { text: ws, priority: 2 },
      { text: confirmPending ? `${P.danger}${P.bold}${ic.warn} ${t.confirm}${P.reset}` : '', priority: 1 },
      { text: runningSubs > 0 ? `${P.warn}${t.subagents} ${runningSubs}${P.reset}` : '', priority: 3 },
      { text: tasks > 0 ? `${P.warn}${t.bgTasks} ${tasks}${P.reset}` : '', priority: 3 },
    ], termWidth, P);

    const hasActive = activity.skills.length > 0 || activity.mcps.length > 0;
    const activeParts = [];
    if (activity.skills.length > 0) {
      const shown = activity.skills.slice(-3);
      const more = activity.skills.length > 3 ? `+${activity.skills.length - 3}` : '';
      activeParts.push(`${t.skills}:${shown.join(',')}${more}`);
    }
    if (activity.mcps.length > 0) activeParts.push(`MCP:${activity.mcps.slice(-3).join(',')}`);

    const row2 = renderRow([
      {
        text: `${P.label}${t.capPad}${P.reset}${P.text}${t.skills} ${P.accent}${inv.skillCount}${P.reset} ${P.muted}·${P.reset} ${P.text}${t.plugins} ${P.accent}${inv.plugins.length}${P.reset} ${P.muted}·${P.reset} ${P.text}MCP ${P.accent}${inv.mcps.length}${P.reset}`,
        priority: 1,
      },
      {
        text: inv.rules.length > 0 ? `${P.label}${t.rules}${P.reset}  ${P.text}${inv.rules.slice(0, 2).join(', ')}${P.reset}` : '',
        priority: 2,
      },
      {
        text: hasActive ? `${P.warn}${t.usedShort}${P.reset}  ${P.text}${activeParts.join(' · ')}${P.reset}` : '',
        priority: 1,
      },
      {
        text: !hasActive && inv.stack.length > 0 ? `${P.label}${t.stack}${P.reset}  ${P.stack}${inv.stack.slice(0, 2).join('/')}${P.reset}` : '',
        priority: 3,
      },
      { text: perfChips.speed, priority: 2 },
      { text: perfChips.tok, priority: 3 },
    ], termWidth, P);

    return joinRows([row1, row2], rowGap);
  }

  // FULL (3 lines)
  const ws = buildWorkspaceLabel(payload, dynamicBranchCap(56), P, ic);
  const stackText = inv.stack.length > 0 ? `${P.stack}${inv.stack.slice(0, 2).join('/')}${P.reset}` : '';

  const row1 = renderRow([
    { text: modelText, priority: 1 },
    { text: modeStateText, priority: 2 },
    { text: ws, priority: 1 },
    { text: stackText, priority: 3 },
    { text: confirmPending ? `${P.danger}${P.bold}${ic.warn} ${t.confirm}${P.reset}` : '', priority: 1 },
    { text: runningSubs > 0 ? `${P.warn}${t.subagents} ${runningSubs}${P.reset}` : '', priority: 2 },
    { text: tasks > 0 ? `${P.warn}${t.bgTasks} ${tasks}${P.reset}` : '', priority: 3 },
    { text: queued > 0 ? `${P.warn}${t.queue} ${queued}${P.reset}` : '', priority: 3 },
    { text: sandboxText, priority: 3 },
  ], termWidth, P);

  const row2 = renderRow([
    { text: `${P.label}${t.contextPad}${P.reset}${ctx.bar} ${ctx.summary}`, priority: 1 },
    { text: ctx.compactAlert, priority: 1 },
    { text: formatQuotaChip('5h', quotas.fiveHour, true, t, P, ic, burnAlert, effectiveBarStyle, barWidths.quota, cfg.barGap), priority: 1 },
    { text: formatQuotaChip('7d', quotas.weekly, true, t, P, ic, null, effectiveBarStyle, barWidths.quota, cfg.barGap), priority: 2 },
    { text: costUsd > 0 ? `${P.label}$${costUsd.toFixed(3)}${P.reset}` : '', priority: 3 },
  ], termWidth, P);

  const hasActive = activity.skills.length > 0 || activity.mcps.length > 0;
  let row3;
  if (hasActive) {
    const activeParts = [];
    if (activity.skills.length > 0) {
      const shown = activity.skills.slice(-3);
      const more = activity.skills.length > 3 ? `+${activity.skills.length - 3}` : '';
      activeParts.push(`${t.skills}: ${shown.join(', ')}${more}`);
    }
    if (activity.mcps.length > 0) activeParts.push(`MCP: ${activity.mcps.slice(-3).join(', ')}`);
    const rulesPart = inv.rules.length > 0 ? ` ${P.muted}·${P.reset} ${P.label}${t.rules} ${inv.rules.length}${P.reset}` : '';
    row3 = renderRow([
      { text: `${P.warn}${t.activePad}${P.reset}${P.text}${activeParts.join(` ${P.muted}·${P.text} `)}${P.reset}`, priority: 1 },
      { text: `${P.label}${t.loadedPad}${P.reset}${P.text}${t.skills} ${P.accent}${inv.skillCount}${P.reset} ${P.muted}·${P.reset} ${P.text}${t.plugins} ${P.accent}${inv.plugins.length}${P.reset}${rulesPart}`, priority: 2 },
      { text: perfChips.speed, priority: 2 },
      { text: perfChips.tok, priority: 3 },
    ], termWidth, P);
  } else {
    const mcpNames = inv.mcps.length > 0 ? ` ${P.label}(${inv.mcps.slice(0, 4).join(', ')})${P.reset}` : '';
    const invFull = `${P.label}${t.capPad}${P.reset}${P.text}${t.skills} ${P.accent}${inv.skillCount}${P.reset} ${P.muted}·${P.reset} ${P.text}${t.plugins} ${P.accent}${inv.plugins.length}${P.reset} ${P.muted}·${P.reset} ${P.text}MCP ${P.accent}${inv.mcps.length}${P.reset}${mcpNames}`;
    const invShort = `${P.label}${t.capPad}${P.reset}${P.text}${t.skills} ${P.accent}${inv.skillCount}${P.reset} ${P.muted}·${P.reset} ${P.text}${t.plugins} ${P.accent}${inv.plugins.length}${P.reset} ${P.muted}·${P.reset} ${P.text}MCP ${P.accent}${inv.mcps.length}${P.reset}`;
    const hasPerf = Boolean(perfChips.tok || perfChips.speed);
    const useShort = displayWidth(invFull) > termWidth - (hasPerf ? 48 : 28);
    row3 = renderRow([
      { text: useShort ? invShort : invFull, priority: 1 },
      { text: perfChips.tok, priority: 3 },
      { text: perfChips.speed, priority: 2 },
      { text: inv.rules.length > 0 ? `${P.label}${t.rules}${P.reset}  ${P.text}${inv.rules.slice(0, 2).join(', ')}${P.reset}` : '', priority: 3 },
    ], termWidth, P);
  }

  return joinRows([row1, row2, row3], rowGap);
}
