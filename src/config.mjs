import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { normalizeLang } from './i18n.mjs';
import { THEME_HEX } from './themes.mjs';

export const HOME = homedir();
export const CLI_DIR = process.env.ANTIGRAVITY_CLI_DATA_DIR || join(HOME, '.gemini', 'antigravity-cli');
export const CONFIG_DIR = join(HOME, '.gemini', 'config');
export const SETTINGS_PATH = join(CLI_DIR, 'settings.json');
export const USER_CONFIG_PATH = process.env.AGY_LENS_HUD_CONFIG || process.env.AGY_LENS_CONFIG || join(CLI_DIR, 'agy-lens-hud.json');
export const LEGACY_CONFIG_PATHS = [
  join(CLI_DIR, 'agy-lens.json'),
  join(CLI_DIR, 'statusline-config.json'),
];
export const CACHE_PATH = process.env.AGY_LENS_HUD_CACHE || join(tmpdir(), 'agy-lens-hud-cache-v1.json');
export const DEBUG_LOG_PATH = process.env.AGY_LENS_HUD_DEBUG_FILE || join(tmpdir(), 'agy-lens-hud-debug.jsonl');

export const DEFAULT_CONFIG = {
  mode: 'full',
  lang: 'auto',
  theme: 'slate',
  icons: 'unicode',
  barStyle: 'blocks',
  barSize: 'md',
  barGap: 0,
  rowGap: 0,
  showPerf: false,
  showIdle: false,
  slowTurnSec: 15,
  compactWarnTokens: 200000,
  cacheLowPct: 30,
  quotaBurnWarn: true,
  quotaBurnThresholdPct: 70,
};

export function normalizeMode(raw) {
  const v = String(raw || '').trim().toLowerCase();
  if (v === 'compact' || v === '1' || v === '简洁' || v === 'simple' || v === 'min') return 'compact';
  if (v === 'medium' || v === '2' || v === '中等' || v === 'mid' || v === 'balanced') return 'medium';
  if (v === 'full' || v === '3' || v === '完全' || v === '完全体' || v === 'all') return 'full';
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

export function normalizeBarStyle(raw) {
  const v = String(raw || '').trim().toLowerCase();
  if (v === 'blocks' || v === 'block' || v === 'auto' || v === 'default' || v === '刻度' || v === '格' || v === '方格' || v === '默认') return 'blocks';
  if (v === 'dots' || v === 'dot' || v === 'circle' || v === '圆点' || v === '圓點' || v === '点') return 'dots';
  if (v === 'pill' || v === 'capsule' || v === 'round' || v === 'rounded' || v === '圆角' || v === '圆头' || v === '胶囊') return 'pill';
  if (v === 'solid' || v === 'half' || v === 'tall' || v === 'bar' || v === '实条' || v === '实心' || v === '半高' || v === '半块') return 'solid';
  if (v === 'line' || v === 'thin' || v === '细线' || v === '线条') return 'line';
  return '';
}

export function normalizeBarSize(raw) {
  const v = String(raw || '').trim().toLowerCase();
  if (v === 'sm' || v === 's' || v === 'small' || v === 'compact' || v === '小') return 'sm';
  if (v === 'md' || v === 'm' || v === 'medium' || v === 'default' || v === '中') return 'md';
  if (v === 'lg' || v === 'l' || v === 'large' || v === 'wide' || v === '大') return 'lg';
  return '';
}

export function normalizeBarGap(raw) {
  if (typeof raw === 'number') return raw > 0 ? 1 : 0;
  if (typeof raw === 'boolean') return raw ? 1 : 0;
  const v = String(raw ?? '').trim().toLowerCase();
  if (v === '1' || v === 'true' || v === 'on' || v === 'spaced' || v === 'loose' || v === 'gap' || v === '间隔' || v === '断开' || v === '松') return 1;
  if (v === '0' || v === 'false' || v === 'off' || v === 'tight' || v === 'connected' || v === '直连' || v === '连续' || v === '紧') return 0;
  return null;
}

export function normalizeBoolFlag(raw) {
  if (typeof raw === 'boolean') return raw;
  const v = String(raw ?? '').trim().toLowerCase();
  if (v === '1' || v === 'true' || v === 'on' || v === 'yes' || v === '开' || v === '开启') return true;
  if (v === '0' || v === 'false' || v === 'off' || v === 'no' || v === '关' || v === '关闭') return false;
  return null;
}

const BAR_SIZE_WIDTHS = {
  sm: { context: 6, compactContext: 5, quota: 5 },
  md: { context: 10, compactContext: 8, quota: 8 },
  lg: { context: 14, compactContext: 10, quota: 10 },
};

export function resolveBarWidths(barSize) {
  const size = normalizeBarSize(barSize) || DEFAULT_CONFIG.barSize;
  return BAR_SIZE_WIDTHS[size] || BAR_SIZE_WIDTHS.md;
}

export function resolveEffectiveBarStyle(cfg) {
  const icons = normalizeIcons(cfg?.icons) || DEFAULT_CONFIG.icons;
  if (icons === 'plain') return 'plain';
  return normalizeBarStyle(cfg?.barStyle) || DEFAULT_CONFIG.barStyle;
}

export function readJsonSafe(filePath, fallback = null) {
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

export function findExistingConfigPath() {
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
  const barStyle = normalizeBarStyle(env.AGY_LENS_HUD_BAR_STYLE || env.AGY_LENS_BAR_STYLE || env.AGY_LENS_HUD_BAR)
    || normalizeBarStyle(cfg.barStyle)
    || DEFAULT_CONFIG.barStyle;
  const barSize = normalizeBarSize(env.AGY_LENS_HUD_BAR_SIZE || env.AGY_LENS_BAR_SIZE)
    || normalizeBarSize(cfg.barSize)
    || DEFAULT_CONFIG.barSize;
  const envBarGap = normalizeBarGap(env.AGY_LENS_HUD_BAR_GAP ?? env.AGY_LENS_BAR_GAP);
  const cfgBarGap = normalizeBarGap(cfg.barGap);
  const barGap = envBarGap ?? cfgBarGap ?? DEFAULT_CONFIG.barGap;
  const rawGap = env.AGY_LENS_HUD_GAP ?? env.AGY_LENS_GAP ?? env.AGY_STATUSLINE_GAP ?? cfg.rowGap;
  const rowGap = rawGap === undefined ? DEFAULT_CONFIG.rowGap : (Number(rawGap) > 0 ? 1 : 0);

  const envPerf = normalizeBoolFlag(env.AGY_LENS_HUD_PERF ?? env.AGY_LENS_PERF);
  const cfgPerf = normalizeBoolFlag(cfg.showPerf);
  const showPerf = envPerf ?? cfgPerf ?? DEFAULT_CONFIG.showPerf;

  const envIdle = normalizeBoolFlag(env.AGY_LENS_HUD_SHOW_IDLE ?? env.AGY_LENS_SHOW_IDLE ?? env.AGY_LENS_HUD_IDLE);
  const cfgIdle = normalizeBoolFlag(cfg.showIdle);
  const showIdle = envIdle ?? cfgIdle ?? DEFAULT_CONFIG.showIdle;

  const slowTurnSec = Number.isFinite(Number(cfg.slowTurnSec))
    ? Math.max(0, Number(cfg.slowTurnSec))
    : DEFAULT_CONFIG.slowTurnSec;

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

  return {
    mode,
    lang,
    theme,
    icons,
    barStyle,
    barSize,
    barGap,
    rowGap,
    showPerf,
    showIdle,
    slowTurnSec,
    compactWarnTokens,
    cacheLowPct,
    quotaBurnWarn,
    quotaBurnThresholdPct,
  };
}

export function writeUserConfig(patch) {
  const prev = readJsonSafe(findExistingConfigPath(), {}) || {};
  const next = { ...DEFAULT_CONFIG, ...prev, ...patch };
  mkdirSync(dirname(USER_CONFIG_PATH), { recursive: true });
  writeFileSync(USER_CONFIG_PATH, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  return next;
}

export function resetUserConfig() {
  const next = { ...DEFAULT_CONFIG };
  mkdirSync(dirname(USER_CONFIG_PATH), { recursive: true });
  writeFileSync(USER_CONFIG_PATH, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  return next;
}
