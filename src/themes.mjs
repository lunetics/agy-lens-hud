function fg(hex) {
  const clean = String(hex || '').replace(/^#/, '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `\x1b[38;2;${r};${g};${b}m`;
}

export const THEME_HEX = {
  slate: {
    model: '#38BDF8',
    modeAuto: '#FB923C',
    modePlan: '#C084FC',
    dir: '#FACC15',
    branch: '#E879F9',
    stack: '#4ADE80',
    ok: '#4ADE80',
    warn: '#FBBF24',
    danger: '#FB7185',
    accent: '#38BDF8',
    label: '#94A3B8',
    muted: '#475569',
    track: '#303D52',
    text: '#E2E8F0',
  },
  amber: {
    model: '#F59E0B',
    modeAuto: '#FB7185',
    modePlan: '#C084FC',
    dir: '#FDE047',
    branch: '#F472B6',
    stack: '#A3E635',
    ok: '#86EFAC',
    warn: '#FB923C',
    danger: '#F87171',
    accent: '#38BDF8',
    label: '#A8A29E',
    muted: '#57534E',
    track: '#352F2B',
    text: '#E7E5E4',
  },
  mint: {
    model: '#2DD4BF',
    modeAuto: '#FB923C',
    modePlan: '#A78BFA',
    dir: '#FDE047',
    branch: '#F472B6',
    stack: '#4ADE80',
    ok: '#4ADE80',
    warn: '#FACC15',
    danger: '#FB7185',
    accent: '#38BDF8',
    label: '#94A3B8',
    muted: '#334155',
    track: '#213040',
    text: '#F1F5F9',
  },
  light: {
    model: '#0284C7',
    modeAuto: '#EA580C',
    modePlan: '#7C3AED',
    dir: '#B45309',
    branch: '#A21CAF',
    stack: '#15803D',
    ok: '#15803D',
    warn: '#B45309',
    danger: '#BE123C',
    accent: '#0284C7',
    label: '#475569',
    muted: '#CBD5E1',
    track: '#E2E8F0',
    text: '#0F172A',
  },
};

export function buildPalette(themeName) {
  const hex = THEME_HEX[themeName] || THEME_HEX.slate;
  return {
    reset: '\x1b[0m',
    bold: '\x1b[1m',
    model: fg(hex.model),
    modeAuto: fg(hex.modeAuto),
    modePlan: fg(hex.modePlan),
    dir: fg(hex.dir),
    branch: fg(hex.branch),
    stack: fg(hex.stack),
    ok: fg(hex.ok),
    warn: fg(hex.warn),
    danger: fg(hex.danger),
    accent: fg(hex.accent),
    label: fg(hex.label),
    muted: fg(hex.muted),
    track: fg(hex.track),
    text: fg(hex.text),
  };
}

export const ICONS = {
  unicode: {
    model: '✦ ',
    dir: '',
    branch: '',
    reset: '↻',
    warn: '⚠',
    meterFill: '■',
    meterEmpty: '▪',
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
    model: '✦ ',
    dir: '\uF07C ',
    branch: '\uE725 ',
    reset: '↻',
    warn: '⚠',
    meterFill: '■',
    meterEmpty: '▪',
  },
};
