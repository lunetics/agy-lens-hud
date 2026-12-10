import { resolveConfig, USER_CONFIG_PATH, writeUserConfig } from './config.mjs';
import { buildPalette, THEME_HEX } from './themes.mjs';
import { renderStatus } from './render.mjs';

const FIELDS = [
  { key: 'mode', label: 'Layout Mode', values: ['full', 'medium', 'compact'] },
  { key: 'theme', label: 'Theme', values: Object.keys(THEME_HEX) },
  { key: 'barStyle', label: 'Bar Style', values: ['blocks', 'dots', 'pill', 'solid', 'line'] },
  { key: 'barSize', label: 'Bar Size', values: ['sm', 'md', 'lg'] },
  { key: 'barGap', label: 'Bar Gap', values: [0, 1], format: v => (v ? '1 (spaced)' : '0 (connected)') },
  { key: 'rowGap', label: 'Row Gap', values: [0, 1], format: v => (v ? '1 (blank line)' : '0 (compact)') },
  { key: 'lang', label: 'Language', values: ['auto', 'en', 'zh-CN', 'zh-Hant', 'ja', 'ko'] },
  { key: 'icons', label: 'Icons', values: ['unicode', 'plain', 'nerd'] },
  { key: 'showPerf', label: 'Perf Telemetry', values: [false, true], format: v => (v ? 'on' : 'off') },
  { key: 'showIdle', label: 'Idle Badge', values: [false, true], format: v => (v ? 'on' : 'off') },
];

export function buildSamplePayload() {
  return {
    model: { id: 'gemini-4-neon-high', display_name: 'Gemini 4 Neon (High)', effort: 'high' },
    context_window: {
      context_window_size: 1_000_000,
      used_percentage: 18.4,
      total_input_tokens: 95_000,
      total_output_tokens: 406,
      current_usage: { input_tokens: 36_000, cache_read_input_tokens: 148_000, output_tokens: 406 },
    },
    cost: { total_api_duration_ms: 3900 },
    quota: [
      { id: 'gemini-5h', remaining_fraction: 0.85, reset_time: new Date(Date.now() + 180 * 60_000).toISOString() },
      { id: 'gemini-weekly', remaining_fraction: 0.90, reset_time: new Date(Date.now() + 80 * 3600_000).toISOString() },
    ],
    cycle_mode: 'auto',
    agent_state: 'idle',
    workspace: { current_dir: process.cwd(), project_dir: process.cwd() },
    terminal_width: process.stdout.columns || 120,
  };
}

export function runInteractiveConfig() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    process.stderr.write('Interactive config requires a TTY. Use subcommands (mode, theme, bar, bar-size, bar-gap, lang, perf, idle) instead.\n');
    process.exitCode = 1;
    return;
  }

  const state = { ...resolveConfig() };
  let cursor = 0;
  const sample = buildSamplePayload();
  const sampleActivity = { skills: [], mcps: [], tokens: { input: 3_800, cacheRead: 91_200, output: 19_000, turns: 4 } };

  const draw = () => {
    const P = buildPalette(state.theme);
    const out = [];
    out.push('\x1b[2J\x1b[H');
    out.push(`${P.bold}${P.model}✦ Agy Lens HUD — Interactive Config${P.reset}`);
    out.push(`${P.label}↑/↓ select  ·  ←/→ or Space change  ·  Enter save  ·  q / Esc cancel${P.reset}`);
    out.push('');

    for (let i = 0; i < FIELDS.length; i++) {
      const f = FIELDS[i];
      const active = i === cursor;
      const val = state[f.key];
      const valStr = f.format ? f.format(val) : String(val);
      const pointer = active ? `${P.model}❯${P.reset}` : ' ';
      const nameStr = active ? `${P.bold}${P.text}${f.label.padEnd(16)}${P.reset}` : `${P.label}${f.label.padEnd(16)}${P.reset}`;
      const renderedVal = active ? `${P.modeAuto}◀ ${valStr} ▶${P.reset}` : `${P.text}${valStr}${P.reset}`;
      out.push(`${pointer} ${nameStr} ${renderedVal}`);
    }

    out.push('');
    out.push(`${P.label}Live Preview:${P.reset}`);
    out.push(renderStatus(sample, state, { skipSaveCache: true, cache: {}, activity: sampleActivity }).trimEnd());
    out.push('');
    process.stdout.write(out.join('\n'));
  };

  const cleanup = () => {
    try {
      process.stdin.setRawMode(false);
    } catch {}
    process.stdin.pause();
    process.stdout.write('\x1b[?25h');
  };

  process.stdout.write('\x1b[?25l');
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.setEncoding('utf8');
  draw();

  process.stdin.on('data', key => {
    if (key === '\u0003' || key === 'q' || key === 'Q' || key === '\x1b') {
      cleanup();
      process.stdout.write('\nCancelled (no changes saved).\n');
      return;
    }
    if (key === '\r' || key === '\n') {
      cleanup();
      writeUserConfig({
        mode: state.mode,
        theme: state.theme,
        barStyle: state.barStyle,
        barSize: state.barSize,
        barGap: state.barGap,
        rowGap: state.rowGap,
        lang: state.lang,
        icons: state.icons,
        showPerf: state.showPerf,
        showIdle: state.showIdle,
      });
      process.stdout.write(`\nSaved to ${USER_CONFIG_PATH}\n`);
      return;
    }

    const f = FIELDS[cursor];
    if (key === '\x1b[A' || key === 'k') {
      cursor = (cursor - 1 + FIELDS.length) % FIELDS.length;
      draw();
    } else if (key === '\x1b[B' || key === 'j') {
      cursor = (cursor + 1) % FIELDS.length;
      draw();
    } else if (key === '\x1b[C' || key === 'l' || key === ' ') {
      const idx = f.values.indexOf(state[f.key]);
      state[f.key] = f.values[(idx + 1) % f.values.length];
      draw();
    } else if (key === '\x1b[D' || key === 'h') {
      const idx = f.values.indexOf(state[f.key]);
      state[f.key] = f.values[(idx - 1 + f.values.length) % f.values.length];
      draw();
    }
  });
}
