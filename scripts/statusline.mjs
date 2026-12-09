#!/usr/bin/env node
import { appendFileSync, existsSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOME = homedir();
const CLI_DIR = process.env.ANTIGRAVITY_CLI_DATA_DIR || join(HOME, '.gemini', 'antigravity-cli');
const CONFIG_DIR = join(HOME, '.gemini', 'config');
const SETTINGS_PATH = join(CLI_DIR, 'settings.json');
const USER_CONFIG_PATH = process.env.AGY_LENS_HUD_CONFIG || process.env.AGY_LENS_CONFIG || join(CLI_DIR, 'agy-lens-hud.json');
const LEGACY_CONFIG_PATHS = [
  join(CLI_DIR, 'agy-lens.json'),
  join(CLI_DIR, 'statusline-config.json'),
];
const CACHE_PATH = process.env.AGY_LENS_HUD_CACHE || join(tmpdir(), 'agy-lens-hud-cache-v1.json');
const DEBUG_LOG_PATH = process.env.AGY_LENS_HUD_DEBUG_FILE || join(tmpdir(), 'agy-lens-hud-debug.jsonl');

export const DEFAULT_CONFIG = {
  mode: 'full',
  lang: 'zh-CN',
  theme: 'slate',
  icons: 'unicode',
  rowGap: 1,
  compactWarnTokens: 200000,
  cacheLowPct: 30,
  quotaBurnWarn: true,
  quotaBurnThresholdPct: 70,
};

function fg(hex) {
  const clean = String(hex || '').replace(/^#/, '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `\x1b[38;2;${r};${g};${b}m`;
}

export const THEME_HEX = {
  slate: {
    model: '#67E8F9',
    dir: '#7AA2F7',
    branch: '#C4B5FD',
    stack: '#5EEAD4',
    ok: '#4ADE80',
    warn: '#FBBF24',
    danger: '#FB7185',
    accent: '#38BDF8',
    label: '#94A3B8',
    muted: '#475569',
    text: '#E2E8F0',
  },
  amber: {
    model: '#F59E0B',
    dir: '#FDBA74',
    branch: '#E9D5FF',
    stack: '#A3E635',
    ok: '#86EFAC',
    warn: '#FB923C',
    danger: '#F87171',
    accent: '#FCD34D',
    label: '#A8A29E',
    muted: '#57534E',
    text: '#E7E5E4',
  },
  mint: {
    model: '#34D399',
    dir: '#38BDF8',
    branch: '#A78BFA',
    stack: '#2DD4BF',
    ok: '#4ADE80',
    warn: '#FACC15',
    danger: '#FB7185',
    accent: '#67E8F9',
    label: '#94A3B8',
    muted: '#334155',
    text: '#F1F5F9',
  },
  light: {
    model: '#0369A1',
    dir: '#1D4ED8',
    branch: '#6D28D9',
    stack: '#0F766E',
    ok: '#15803D',
    warn: '#B45309',
    danger: '#BE123C',
    accent: '#0284C7',
    label: '#475569',
    muted: '#CBD5E1',
    text: '#0F172A',
  },
};

function buildPalette(themeName) {
  const hex = THEME_HEX[themeName] || THEME_HEX.slate;
  return {
    reset: '\x1b[0m',
    bold: '\x1b[1m',
    model: fg(hex.model),
    dir: fg(hex.dir),
    branch: fg(hex.branch),
    stack: fg(hex.stack),
    ok: fg(hex.ok),
    warn: fg(hex.warn),
    danger: fg(hex.danger),
    accent: fg(hex.accent),
    label: fg(hex.label),
    muted: fg(hex.muted),
    text: fg(hex.text),
  };
}

const ICONS = {
  unicode: {
    model: '◆ ',
    dir: '',
    branch: '',
    reset: '↻',
    warn: '⚠',
    meterFill: '━',
    meterEmpty: '─',
  },
  plain: {
    model: '',
    dir: '',
    branch: '',
    reset: '~',
    warn: '!',
    meterFill: '=',
    meterEmpty: '-',
  },
  nerd: {
    model: '\uEE9C ',
    dir: '\uF07C ',
    branch: '\uE725 ',
    reset: '↻',
    warn: '⚠',
    meterFill: '━',
    meterEmpty: '─',
  },
};

const I18N = {
  'zh-CN': {
    noModel: '未选模型',
    unknownModel: '未知模型',
    ready: '就绪',
    contextPad: '上下文  ',
    capPad: '能力    ',
    activePad: '已触发  ',
    loadedPad: '已加载  ',
    usedShort: '已用',
    skills: '技能',
    plugins: '插件',
    rules: '规则',
    stack: '栈',
    cache: '缓存',
    subagents: '子代理',
    bgTasks: '后台',
    queue: '队列',
    sandbox: '沙盒',
    noNet: '无网',
    confirm: '待确认',
    suggestCompact: '建议 /compact',
    burnSuffix: '耗尽',
    modeLabels: { compact: '简洁 (1行)', medium: '中等 (2行)', full: '完全 (3行)' },
    gapOn: '宽松 (1空行)',
    gapOff: '紧凑 (无空行)',
  },
  en: {
    noModel: 'No Model',
    unknownModel: 'Unknown',
    ready: 'ready',
    contextPad: 'Context ',
    capPad: 'Loaded  ',
    activePad: 'Active  ',
    loadedPad: 'Total   ',
    usedShort: 'Used',
    skills: 'Skills',
    plugins: 'Plugins',
    rules: 'Rules',
    stack: 'Stack',
    cache: 'cache',
    subagents: 'Sub',
    bgTasks: 'BG',
    queue: 'Queue',
    sandbox: 'Sandbox',
    noNet: 'no-net',
    confirm: 'Confirm',
    suggestCompact: 'Try /compact',
    burnSuffix: 'left',
    modeLabels: { compact: 'compact (1-line)', medium: 'medium (2-line)', full: 'full (3-line)' },
    gapOn: 'spacious (1 blank line)',
    gapOff: 'tight (no blank line)',
  },
};

const ANSI_RE = /\x1b\[[0-9;]*m/g;

export function normalizeMode(raw) {
  const v = String(raw || '').trim().toLowerCase();
  if (v === 'compact' || v === '1' || v === '简洁' || v === 'simple' || v === 'min') return 'compact';
  if (v === 'medium' || v === '2' || v === '中等' || v === 'mid' || v === 'balanced') return 'medium';
  if (v === 'full' || v === '3' || v === '完全' || v === '完全体' || v === 'all') return 'full';
  return '';
}

export function normalizeLang(raw) {
  const v = String(raw || '').trim().toLowerCase();
  if (v === 'en' || v === 'en-us' || v === 'english' || v === '英文') return 'en';
  if (v === 'zh' || v === 'zh-cn' || v === 'zh_cn' || v === 'cn' || v === 'chinese' || v === '中文') return 'zh-CN';
  return '';
}

export function normalizeTheme(raw) {
  const v = String(raw || '').trim().toLowerCase();
  if (Object.hasOwn(THEME_HEX, v)) return v;
  return '';
}

export function normalizeIcons(raw) {
  const v = String(raw || '').trim().toLowerCase();
  if (v === 'unicode' || v === 'default' || v === 'on') return 'unicode';
  if (v === 'plain' || v === 'ascii' || v === 'off' || v === 'none') return 'plain';
  if (v === 'nerd' || v === 'nf' || v === 'nerdfont') return 'nerd';
  return '';
}

function readJsonSafe(filePath, fallback = null) {
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function findExistingConfigPath() {
  if (existsSync(USER_CONFIG_PATH)) return USER_CONFIG_PATH;
  for (const p of LEGACY_CONFIG_PATHS) {
    if (existsSync(p)) return p;
  }
  return USER_CONFIG_PATH;
}

export function resolveConfig(env = process.env) {
  const cfg = readJsonSafe(findExistingConfigPath(), null) || {};
  const mode = normalizeMode(env.AGY_LENS_HUD_MODE || env.AGY_LENS_MODE || env.AGY_STATUSLINE_MODE)
    || normalizeMode(cfg.mode)
    || DEFAULT_CONFIG.mode;
  const lang = normalizeLang(env.AGY_LENS_HUD_LANG || env.AGY_LENS_LANG)
    || normalizeLang(cfg.lang)
    || DEFAULT_CONFIG.lang;
  const theme = normalizeTheme(env.AGY_LENS_HUD_THEME || env.AGY_LENS_THEME)
    || normalizeTheme(cfg.theme)
    || DEFAULT_CONFIG.theme;
  const icons = normalizeIcons(env.AGY_LENS_HUD_ICONS || env.AGY_LENS_ICONS)
    || normalizeIcons(cfg.icons)
    || DEFAULT_CONFIG.icons;
  const rawGap = env.AGY_LENS_HUD_GAP ?? env.AGY_LENS_GAP ?? env.AGY_STATUSLINE_GAP ?? cfg.rowGap;
  const rowGap = rawGap === undefined ? DEFAULT_CONFIG.rowGap : (Number(rawGap) > 0 ? 1 : 0);

  const compactWarnTokens = Number.isFinite(Number(cfg.compactWarnTokens))
    ? Math.max(0, Number(cfg.compactWarnTokens))
    : DEFAULT_CONFIG.compactWarnTokens;
  const cacheLowPct = Number.isFinite(Number(cfg.cacheLowPct))
    ? Math.max(0, Math.min(100, Number(cfg.cacheLowPct)))
    : DEFAULT_CONFIG.cacheLowPct;
  const quotaBurnWarn = cfg.quotaBurnWarn !== false;
  const quotaBurnThresholdPct = Number.isFinite(Number(cfg.quotaBurnThresholdPct))
    ? Math.max(0, Math.min(100, Number(cfg.quotaBurnThresholdPct)))
    : DEFAULT_CONFIG.quotaBurnThresholdPct;

  return { mode, lang, theme, icons, rowGap, compactWarnTokens, cacheLowPct, quotaBurnWarn, quotaBurnThresholdPct };
}

function writeUserConfig(patch) {
  const prev = readJsonSafe(findExistingConfigPath(), {}) || {};
  const next = { ...DEFAULT_CONFIG, ...prev, ...patch };
  writeFileSync(USER_CONFIG_PATH, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  return next;
}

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

function renderRow(items, maxCols, P) {
  const sep = `  ${P.muted}│${P.reset}  `;
  const sepCompact = ` ${P.muted}│${P.reset} `;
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

function shortenMcpName(name) {
  return String(name || '')
    .replace(/-desktop-mcp$/i, '')
    .replace(/-mcp$/i, '')
    .replace(/-server$/i, '');
}

function loadCache() {
  return readJsonSafe(CACHE_PATH, {}) || {};
}

function saveCache(cache) {
  try {
    const keys = Object.keys(cache).filter(k => k !== 'quotaBurn');
    if (keys.length > 24) {
      for (const k of keys.slice(0, keys.length - 24)) delete cache[k];
    }
    writeFileSync(CACHE_PATH, JSON.stringify(cache), 'utf8');
  } catch {}
}

export function readGitInfo(startDir) {
  if (!startDir) return { branch: '', isWorktree: false };
  let cur = resolve(startDir);
  for (let depth = 0; depth < 8; depth++) {
    const dotGit = join(cur, '.git');
    try {
      const st = statSync(dotGit);
      let gitDir = dotGit;
      let isWorktree = false;
      if (st.isFile()) {
        const ptr = readFileSync(dotGit, 'utf8').trim();
        const match = ptr.match(/^gitdir:\s*(.+)$/i);
        if (match) {
          gitDir = resolve(cur, match[1].trim());
          isWorktree = /[\\/]worktrees[\\/]/i.test(gitDir) || !/[\\/]modules[\\/]/i.test(gitDir);
        }
      }
      const head = readFileSync(join(gitDir, 'HEAD'), 'utf8').trim();
      const branch = head.startsWith('ref: ') ? head.slice(5).replace(/^refs\/heads\//, '') : head.slice(0, 7);
      return { branch, isWorktree };
    } catch {
      const parent = dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }
  }
  return { branch: '', isWorktree: false };
}

function listSkillNamesInDir(dirPath, targetSet) {
  if (!dirPath || !existsSync(dirPath)) return;
  try {
    for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      if (existsSync(join(dirPath, entry.name, 'SKILL.md'))) targetSet.add(entry.name);
    }
  } catch {}
}

function scanLoadedInventory(projectDir, cache) {
  const now = Date.now();
  const key = `inv:${projectDir || ''}`;
  const cached = cache[key];
  if (cached && now - cached.ts < 5000) return cached.data;

  const plugins = [];
  const pluginsDir = join(CONFIG_DIR, 'plugins');
  if (existsSync(pluginsDir)) {
    try {
      for (const entry of readdirSync(pluginsDir, { withFileTypes: true })) {
        if (entry.name.startsWith('.')) continue;
        if (existsSync(join(pluginsDir, entry.name, 'plugin.json'))) plugins.push(entry.name);
      }
    } catch {}
  }

  const mcpSet = new Set();
  const cliMcpDir = join(CLI_DIR, 'mcp');
  if (existsSync(cliMcpDir)) {
    try {
      for (const entry of readdirSync(cliMcpDir, { withFileTypes: true })) {
        if (entry.name.startsWith('.')) continue;
        if (entry.isDirectory() || entry.isSymbolicLink()) {
          const short = shortenMcpName(entry.name.split('_')[0] || entry.name);
          if (short) mcpSet.add(short);
        }
      }
    } catch {}
  }
  if (projectDir) {
    const projMcp = readJsonSafe(join(projectDir, '.mcp.json'), null);
    if (projMcp?.mcpServers && typeof projMcp.mcpServers === 'object') {
      for (const name of Object.keys(projMcp.mcpServers)) mcpSet.add(shortenMcpName(name));
    }
  }

  const skillSet = new Set();
  listSkillNamesInDir(join(CLI_DIR, 'skills'), skillSet);
  listSkillNamesInDir(join(CLI_DIR, 'builtin', 'skills'), skillSet);
  listSkillNamesInDir(join(CONFIG_DIR, 'skills'), skillSet);
  listSkillNamesInDir(join(HOME, '.agents', 'skills'), skillSet);
  for (const p of plugins) listSkillNamesInDir(join(pluginsDir, p, 'skills'), skillSet);
  if (projectDir) {
    listSkillNamesInDir(join(projectDir, '.agents', 'skills'), skillSet);
    listSkillNamesInDir(join(projectDir, '.agent', 'skills'), skillSet);
    listSkillNamesInDir(join(projectDir, '.gemini', 'skills'), skillSet);
    listSkillNamesInDir(join(projectDir, '.claude', 'skills'), skillSet);
  }

  const rules = [];
  const stack = [];
  if (projectDir && existsSync(projectDir)) {
    for (const rf of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) {
      if (existsSync(join(projectDir, rf))) rules.push(rf);
    }
    for (const rd of [
      join(projectDir, '.gemini', 'rules'),
      join(projectDir, '.agent', 'rules'),
      join(projectDir, '.agents', 'rules'),
    ]) {
      if (existsSync(rd)) {
        try {
          const count = readdirSync(rd).filter(f => !f.startsWith('.') && f.endsWith('.md')).length;
          if (count > 0) rules.push(`rules(${count})`);
        } catch {}
      }
    }

    if (existsSync(join(projectDir, 'pom.xml'))) stack.push('Java/Maven');
    else if (existsSync(join(projectDir, 'build.gradle')) || existsSync(join(projectDir, 'build.gradle.kts'))) stack.push('Java/Gradle');
    if (existsSync(join(projectDir, 'tsconfig.json'))) stack.push('TS');
    else if (existsSync(join(projectDir, 'package.json'))) stack.push('Node');
    if (existsSync(join(projectDir, 'go.mod'))) stack.push('Go');
    if (existsSync(join(projectDir, 'Cargo.toml'))) stack.push('Rust');
    if (existsSync(join(projectDir, 'pyproject.toml')) || existsSync(join(projectDir, 'requirements.txt'))) stack.push('Python');
    if (existsSync(join(projectDir, 'composer.json'))) stack.push('PHP');
  }

  const data = { plugins, mcps: [...mcpSet], skillCount: skillSet.size, rules, stack };
  cache[key] = { ts: now, data };
  return data;
}

function resolveTranscriptPath(payload) {
  try {
    if (payload?.transcript_path && existsSync(payload.transcript_path)) return payload.transcript_path;
    const convId = payload?.conversation_id || payload?.session_id;
    if (convId) {
      const candidate = join(CLI_DIR, 'brain', convId, '.system_generated', 'logs', 'transcript.jsonl');
      if (existsSync(candidate)) return candidate;
    }
  } catch {}
  return '';
}

function scanSessionActivity(transcriptPath, cache) {
  const empty = { skills: [], mcps: [] };
  if (!transcriptPath) return empty;
  let st;
  try {
    st = statSync(transcriptPath);
  } catch {
    return empty;
  }
  const key = `tr:${transcriptPath}`;
  const cached = cache[key];
  if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size) return cached.data;

  const skills = new Set();
  const mcps = new Set();
  try {
    const raw = readFileSync(transcriptPath, 'utf8');
    const skillRe = /\/skills\/([A-Za-z0-9._-]+)\/SKILL\.md/g;
    let m;
    while ((m = skillRe.exec(raw)) !== null) skills.add(m[1]);

    const mcpCallRe = /"name"\s*:\s*"mcp_([A-Za-z0-9-]+)_/g;
    while ((m = mcpCallRe.exec(raw)) !== null) mcps.add(shortenMcpName(m[1]));

    const lazyMcpRe = /"ServerName"\s*:\s*"\\?"?([A-Za-z0-9_-]+)/g;
    while ((m = lazyMcpRe.exec(raw)) !== null) mcps.add(shortenMcpName(m[1].split('_')[0]));
  } catch {
    return empty;
  }

  const data = { skills: [...skills], mcps: [...mcps] };
  cache[key] = { mtimeMs: st.mtimeMs, size: st.size, data };
  return data;
}

function buildLineMeter(pct, width, invertColor, forceWarn, P, ic) {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const filled = Math.round((clamped / 100) * width);
  const empty = width - filled;
  let color;
  if (invertColor) {
    color = clamped <= 15 ? P.danger : clamped <= 40 ? P.warn : P.ok;
  } else {
    color = clamped >= 80 ? P.danger : (clamped >= 50 || forceWarn) ? P.warn : P.ok;
  }
  return `${color}${ic.meterFill.repeat(filled)}${P.muted}${ic.meterEmpty.repeat(empty)}${P.reset}`;
}

function formatModel(modelObj, t) {
  if (!modelObj) return t.noModel;
  let name = String(modelObj.display_name || modelObj.id || t.unknownModel).trim();
  const effort = modelObj.effort ? String(modelObj.effort).trim() : '';
  if (effort && !new RegExp(`\\(${effort}\\)`, 'i').test(name)) name = `${name} (${effort})`;
  return name;
}

function formatModeAndState(payload, P) {
  const parts = [];
  const mode = String(payload?.cycle_mode || payload?.mode || '').trim().toLowerCase();
  if (mode) {
    const modeMap = {
      plan: `${P.branch}PLAN${P.reset}`,
      'accept-edits': `${P.warn}ACCEPT-EDITS${P.reset}`,
      auto: `${P.ok}AUTO${P.reset}`,
      default: `${P.accent}DEFAULT${P.reset}`,
    };
    parts.push(modeMap[mode] || `${P.accent}${mode.toUpperCase()}${P.reset}`);
  }

  const state = String(payload?.agent_state || '').trim().toLowerCase();
  if (state && state !== 'idle') {
    const stateMap = {
      thinking: `${P.branch}Thinking${P.reset}`,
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

function formatContextInfo(cw, cfg, t, P, ic) {
  if (!cw || typeof cw !== 'object') {
    return {
      bar: buildLineMeter(0, cfg.mode === 'compact' ? 8 : 10, false, false, P, ic),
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
  const bar = buildLineMeter(pctNum, cfg.mode === 'compact' ? 8 : 10, false, hitCompactWarn, P, ic);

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

function formatDurationShort(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const totalMin = Math.floor(ms / 60_000);
  if (totalMin < 1) return '<1m';
  const days = Math.floor(totalMin / 1440);
  const hours = Math.floor((totalMin % 1440) / 60);
  const mins = totalMin % 60;
  if (days > 0) return hours > 0 ? `${days}d${hours}h` : `${days}d`;
  if (hours > 0) return mins > 0 ? `${hours}h${mins}m` : `${hours}h`;
  return `${mins}m`;
}

function parseResetMs(raw) {
  if (raw == null) return 0;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw > 1e12 ? raw : raw * 1000;
  const str = String(raw).trim();
  if (!str) return 0;
  const num = Number(str);
  if (Number.isFinite(num) && num > 0) return num > 1e12 ? num : num * 1000;
  const ts = Date.parse(str);
  return Number.isFinite(ts) ? ts : 0;
}

export function parseQuotas(payload, now = Date.now()) {
  try {
    const raw = payload?.quota ?? payload?.quotas;
    if (!raw) return { fiveHour: null, weekly: null };

    const entries = [];
    if (Array.isArray(raw)) {
      for (const item of raw) {
        if (!item || typeof item !== 'object') continue;
        const id = String(item.id || item.bucket || item.name || item.key || '').toLowerCase();
        entries.push({ id, item });
      }
    } else if (typeof raw === 'object') {
      for (const [k, v] of Object.entries(raw)) {
        if (v && typeof v === 'object') entries.push({ id: k.toLowerCase(), item: v });
      }
    }
    if (entries.length === 0) return { fiveHour: null, weekly: null };

    const modelStr = `${payload?.model?.id || ''} ${payload?.model?.display_name || ''}`.toLowerCase();
    const is3p = /(claude|sonnet|opus|haiku|gpt|anthropic|openai)/.test(modelStr);
    const prefix = is3p ? '3p' : 'gemini';

    const extractBucket = kind => {
      const patterns = kind === '5h'
        ? [`${prefix}-5h`, `${prefix}_5h`, '5h', 'five_hour', 'fivehour']
        : [`${prefix}-weekly`, `${prefix}_weekly`, `${prefix}-7d`, 'weekly', '7d'];

      let chosen = null;
      for (const pat of patterns) {
        chosen = entries.find(e => e.id === pat || e.id.includes(pat));
        if (chosen) break;
      }
      if (!chosen) return null;

      const it = chosen.item;
      let remainPct = null;
      if (it.remaining_fraction != null && Number.isFinite(Number(it.remaining_fraction))) {
        remainPct = Number(it.remaining_fraction) * 100;
      } else if (it.remaining_percentage != null && Number.isFinite(Number(it.remaining_percentage))) {
        remainPct = Number(it.remaining_percentage);
      } else if (it.remaining != null && Number.isFinite(Number(it.remaining))) {
        const v = Number(it.remaining);
        remainPct = v <= 1 ? v * 100 : v;
      } else if (it.used_percentage != null && Number.isFinite(Number(it.used_percentage))) {
        remainPct = 100 - Number(it.used_percentage);
      }
      if (remainPct === null) return null;

      const exactRemainPct = Math.max(0, Math.min(100, remainPct));
      const roundedPct = Math.round(exactRemainPct);
      const resetMs = parseResetMs(it.reset_time ?? it.resets_at ?? it.reset_at ?? it.resetTime);
      const countdown = resetMs > now ? formatDurationShort(resetMs - now) : '';
      return { id: chosen.id, remainPct: roundedPct, exactRemainPct, resetMs, countdown };
    };

    return { fiveHour: extractBucket('5h'), weekly: extractBucket('weekly') };
  } catch {
    return { fiveHour: null, weekly: null };
  }
}

export function computeFiveHourBurnEta(bucket, cache, cfg, now = Date.now()) {
  try {
    if (!cfg.quotaBurnWarn || !bucket || bucket.exactRemainPct <= 0 || !bucket.resetMs) return null;
    const remainWindowMs = bucket.resetMs - now;
    if (remainWindowMs <= 0) return null;

    const prev = cache.quotaBurn && typeof cache.quotaBurn === 'object' ? cache.quotaBurn : null;
    const sameBucket = prev && prev.id === bucket.id && Math.abs((prev.resetMs || 0) - bucket.resetMs) < 120_000;
    let samples = sameBucket && Array.isArray(prev.samples) ? prev.samples : [];

    if (samples.length > 0 && bucket.exactRemainPct > samples[samples.length - 1].pct + 1) samples = [];

    const cutoff = now - 60 * 60_000;
    samples = samples.filter(s => s && s.ts >= cutoff && s.ts <= now);

    const last = samples[samples.length - 1];
    if (!last || Math.abs(last.pct - bucket.exactRemainPct) >= 0.5 || now - last.ts >= 60_000) {
      samples.push({ ts: now, pct: bucket.exactRemainPct });
      if (samples.length > 20) samples = samples.slice(samples.length - 20);
    }

    cache.quotaBurn = { id: bucket.id, resetMs: bucket.resetMs, samples };

    if (bucket.remainPct >= cfg.quotaBurnThresholdPct) return null;
    if (samples.length < 2) return null;

    const oldest = samples[0];
    const dtMs = now - oldest.ts;
    const dropPct = oldest.pct - bucket.exactRemainPct;
    if (dtMs < 3 * 60_000 || dropPct < 3) return null;

    const dropPerMs = dropPct / dtMs;
    const etaMs = bucket.exactRemainPct / dropPerMs;
    if (!Number.isFinite(etaMs) || etaMs <= 0) return null;
    if (etaMs >= remainWindowMs * 0.9) return null;

    return { etaText: formatDurationShort(etaMs), critical: etaMs < 30 * 60_000 };
  } catch {
    return null;
  }
}

function formatQuotaChip(label, bucket, withBar, t, P, ic, burnAlert = null) {
  if (!bucket) return '';
  const { remainPct, countdown } = bucket;
  const color = remainPct <= 15 || burnAlert?.critical ? P.danger : (remainPct <= 40 || burnAlert) ? P.warn : P.ok;
  const barPart = withBar ? `${buildLineMeter(remainPct, 8, true, false, P, ic)} ` : '';

  const metaParts = [];
  if (countdown) metaParts.push(`${ic.reset}${countdown}`);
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
  const t = I18N[cfg.lang] || I18N['zh-CN'];
  const P = buildPalette(cfg.theme);
  const ic = ICONS[cfg.icons] || ICONS.unicode;
  const termWidth = Number(payload.terminal_width) > 20 ? Number(payload.terminal_width) : 120;
  const projectDir = payload?.workspace?.project_dir || payload?.workspace?.current_dir || payload?.cwd || '';

  const cache = options.cache ?? loadCache();
  let inv = { plugins: [], mcps: [], skillCount: 0, rules: [], stack: [] };
  try {
    inv = options.inventory ?? scanLoadedInventory(projectDir, cache);
  } catch {}

  let activity = { skills: [], mcps: [] };
  try {
    activity = options.activity ?? scanSessionActivity(resolveTranscriptPath(payload), cache);
  } catch {}

  const modelText = `${P.bold}${P.model}${ic.model}${formatModel(payload.model, t)}${P.reset}`;
  const modeStateText = formatModeAndState(payload, P);
  const sandboxText = formatSandbox(payload, t, P);
  const ctx = formatContextInfo(payload.context_window, cfg, t, P, ic);
  const quotas = parseQuotas(payload, options.now);
  const burnAlert = computeFiveHourBurnEta(quotas.fiveHour, cache, cfg, options.now);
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
    { text: `${P.label}${t.contextPad}${P.reset}${ctx.bar}  ${ctx.summary}`, priority: 1 },
    { text: ctx.compactAlert, priority: 1 },
    { text: formatQuotaChip('5h', quotas.fiveHour, true, t, P, ic, burnAlert), priority: 1 },
    { text: formatQuotaChip('7d', quotas.weekly, true, t, P, ic), priority: 2 },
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
    ], termWidth, P);
  } else {
    const mcpNames = inv.mcps.length > 0 ? ` ${P.label}(${inv.mcps.slice(0, 4).join(', ')})${P.reset}` : '';
    const invFull = `${P.label}${t.capPad}${P.reset}${P.text}${t.skills} ${P.accent}${inv.skillCount}${P.reset} ${P.muted}·${P.reset} ${P.text}${t.plugins} ${P.accent}${inv.plugins.length}${P.reset} ${P.muted}·${P.reset} ${P.text}MCP ${P.accent}${inv.mcps.length}${P.reset}${mcpNames}`;
    const invShort = `${P.label}${t.capPad}${P.reset}${P.text}${t.skills} ${P.accent}${inv.skillCount}${P.reset} ${P.muted}·${P.reset} ${P.text}${t.plugins} ${P.accent}${inv.plugins.length}${P.reset} ${P.muted}·${P.reset} ${P.text}MCP ${P.accent}${inv.mcps.length}${P.reset}`;
    const useShort = displayWidth(invFull) > termWidth - 28;
    row3 = renderRow([
      { text: useShort ? invShort : invFull, priority: 1 },
      { text: inv.rules.length > 0 ? `${P.label}${t.rules}${P.reset}  ${P.text}${inv.rules.slice(0, 2).join(', ')}${P.reset}` : '', priority: 2 },
    ], termWidth, P);
  }

  return joinRows([row1, row2, row3], rowGap);
}

function runDoctor() {
  const cfg = resolveConfig();
  const t = I18N[cfg.lang] || I18N['zh-CN'];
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
  lines.push(`- Config file : ${existsSync(USER_CONFIG_PATH) ? ok : warn} ${USER_CONFIG_PATH}`);
  lines.push(`- Active cfg  : mode=${cfg.mode}, theme=${cfg.theme}, icons=${cfg.icons}, lang=${cfg.lang}, rowGap=${cfg.rowGap}`);
  lines.push(`- Alerts      : compactWarn=${formatTokens(cfg.compactWarnTokens)}, cacheLow=${cfg.cacheLowPct}%, quotaBurn=${cfg.quotaBurnWarn}(<${cfg.quotaBurnThresholdPct}%)`);

  const inv = scanLoadedInventory(process.cwd(), {});
  lines.push(`- Inventory   : ${t.skills} ${inv.skillCount} · ${t.plugins} ${inv.plugins.length} (${inv.plugins.join(', ') || 'none'}) · MCP ${inv.mcps.length} (${inv.mcps.join(', ') || 'none'})`);
  lines.push('');
  lines.push(`${P.label}Preview (${cfg.mode} / ${cfg.theme} / ${cfg.lang}):${P.reset}`);
  const sample = {
    model: { id: 'gemini-4-neon-high', display_name: 'Gemini 4 Neon (High)', effort: 'high' },
    context_window: {
      context_window_size: 1_000_000,
      used_percentage: 18.4,
      current_usage: { input_tokens: 36_000, cache_read_input_tokens: 148_000, output_tokens: 2_400 },
    },
    quota: [
      { id: 'gemini-5h', remaining_fraction: 0.85, reset_time: new Date(Date.now() + 180 * 60_000).toISOString() },
      { id: 'gemini-weekly', remaining_fraction: 0.90, reset_time: new Date(Date.now() + 80 * 3600_000).toISOString() },
    ],
    cycle_mode: 'auto',
    workspace: { current_dir: process.cwd(), project_dir: process.cwd() },
    terminal_width: process.stdout.columns || 120,
  };
  lines.push(renderStatus(sample, cfg, { skipSaveCache: true, cache: {} }).trimEnd());
  process.stdout.write(`${lines.join('\n')}\n`);
}

function handleCliSubcommand(argv) {
  const cmd = String(argv[2] || '').trim().toLowerCase();
  if (cmd === 'doctor' || cmd === '--doctor') {
    runDoctor();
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
  if (cmd === 'lang' || cmd === '--lang') {
    const val = argv[3];
    if (!val) {
      const { lang } = resolveConfig();
      process.stdout.write(`lang: ${lang}\nAvailable: zh-CN | en\n`);
      return true;
    }
    const nextLang = normalizeLang(val);
    if (!nextLang) {
      process.stderr.write(`Unknown language "${val}". Use: zh-CN | en\n`);
      process.exitCode = 1;
      return true;
    }
    writeUserConfig({ lang: nextLang });
    process.stdout.write(`lang -> ${nextLang}\n`);
    return true;
  }
  if (cmd === 'gap' || cmd === '--gap') {
    const val = argv[3];
    const cfg = resolveConfig();
    const t = I18N[cfg.lang] || I18N['zh-CN'];
    if (val === undefined) {
      process.stdout.write(`rowGap: ${cfg.rowGap ? t.gapOn : t.gapOff}\nUse: gap 1 | gap 0\n`);
      return true;
    }
    const nextGap = (val === '0' || val === 'off' || val === 'false' || val === '紧凑') ? 0 : 1;
    writeUserConfig({ rowGap: nextGap });
    process.stdout.write(`rowGap -> ${nextGap ? t.gapOn : t.gapOff}\n`);
    return true;
  }
  if (cmd === 'mode' || cmd === '--mode') {
    const nextRaw = argv[3];
    const cfg = resolveConfig();
    const t = I18N[cfg.lang] || I18N['zh-CN'];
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
