export function buildLineMeter(pct, width, invertColor, forceWarn, P, ic, barStyle = 'blocks', barGap = 0) {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const total = Math.max(2, Number(width) || 10);
  let filled = Math.round((clamped / 100) * total);
  if (clamped > 0 && filled === 0) filled = 1;
  if (clamped < 100 && filled === total) filled = total - 1;
  const empty = total - filled;
  let color;
  if (invertColor) {
    color = clamped <= 15 ? P.danger : clamped <= 40 ? P.warn : P.ok;
  } else {
    color = clamped >= 80 ? P.danger : (clamped >= 50 || forceWarn) ? P.warn : P.ok;
  }

  if (barStyle === 'pill') {
    const leftColor = filled > 0 ? color : P.muted;
    const rightColor = filled >= total ? color : P.muted;
    const midTotal = Math.max(0, total - 2);
    const midFilled = Math.max(0, Math.min(midTotal, filled - 1));
    const midEmpty = midTotal - midFilled;

    let out = `${leftColor}\u25D6`;
    if (midFilled > 0) out += `${color}${'■'.repeat(midFilled)}`;
    if (midEmpty > 0) out += `${P.muted}${'■'.repeat(midEmpty)}`;
    out += `${rightColor}\u25D7${P.reset}`;
    return out;
  }

  let fillGlyph = ic.meterFill;
  let emptyGlyph = ic.meterEmpty;
  let emptyColor = P.muted;
  let allowGap = false;
  if (barStyle === 'blocks') {
    fillGlyph = '■';
    emptyGlyph = '▪';
    allowGap = true;
  } else if (barStyle === 'dots') {
    fillGlyph = '●';
    emptyGlyph = '○';
    allowGap = true;
  } else if (barStyle === 'solid') {
    fillGlyph = '▆';
    emptyGlyph = '▆';
    emptyColor = P.track;
    allowGap = true;
  } else if (barStyle === 'line') {
    fillGlyph = '━';
    emptyGlyph = '─';
  } else if (barStyle === 'plain') {
    fillGlyph = '=';
    emptyGlyph = '-';
  }

  const useGap = allowGap && Number(barGap) > 0;
  if (useGap) {
    const cells = [];
    for (let i = 0; i < filled; i++) cells.push(`${color}${fillGlyph}`);
    for (let i = 0; i < empty; i++) cells.push(`${emptyColor}${emptyGlyph}`);
    return `${cells.join(' ')}${P.reset}`;
  }

  const leftPart = filled > 0 ? `${color}${fillGlyph.repeat(filled)}` : '';
  const rightPart = empty > 0 ? `${emptyColor}${emptyGlyph.repeat(empty)}` : '';
  return `${leftPart}${rightPart}${P.reset}`;
}
