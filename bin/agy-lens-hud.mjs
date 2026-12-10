#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const cmd = String(args[0] || '').trim().toLowerCase();

function readPkgVersion() {
  try {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    return `${pkg.name || 'agy-lens-hud'} v${pkg.version || '0.0.0'}`;
  } catch {
    return 'agy-lens-hud';
  }
}

function runScript(relPath, restArgs) {
  const res = spawnSync(process.execPath, [join(ROOT, relPath), ...restArgs], { stdio: 'inherit' });
  process.exitCode = res.status ?? 0;
}

if (cmd === 'init' || cmd === 'install') {
  runScript('scripts/install.mjs', args.slice(1));
} else if (cmd === 'uninstall' || cmd === 'remove') {
  runScript('scripts/uninstall.mjs', args.slice(1));
} else if (cmd === '-v' || cmd === '--version' || cmd === 'version') {
  process.stdout.write(`${readPkgVersion()}\n`);
} else if (cmd === '-h' || cmd === '--help' || cmd === 'help') {
  process.stdout.write(`${readPkgVersion()} — Antigravity CLI HUD (alias: agy-lens)

Usage:
  agy-lens init [--mode full|medium|compact] [--lang auto|en|zh-CN|zh-Hant|ja|ko] [--theme slate|amber|mint|light] [--icons unicode|plain|nerd] [--bar blocks|dots|pill|solid|line] [--bar-size sm|md|lg] [--bar-gap 0|1] [--gap 0|1] [--perf|--no-perf] [--idle|--no-idle] [--padding 0|1]
  agy-lens config [path|show|reset]
  agy-lens mode [compact|medium|full]
  agy-lens theme [slate|amber|mint|light]
  agy-lens icons [unicode|plain|nerd]
  agy-lens bar [blocks|dots|pill|solid|line]
  agy-lens bar-size [sm|md|lg]
  agy-lens bar-gap [0|1]
  agy-lens perf [on|off]
  agy-lens idle [on|off]
  agy-lens lang [auto|en|zh-CN|zh-Hant|ja|ko]
  agy-lens gap [0|1]
  agy-lens doctor
  agy-lens uninstall [--purge]
  agy-lens --version
`);
} else if (cmd === '' && process.stdin.isTTY) {
  runScript('scripts/statusline.mjs', ['doctor']);
} else {
  runScript('scripts/statusline.mjs', args);
}
