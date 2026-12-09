#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const cmd = String(args[0] || '').trim().toLowerCase();

function runScript(relPath, restArgs) {
  const res = spawnSync(process.execPath, [join(ROOT, relPath), ...restArgs], { stdio: 'inherit' });
  process.exitCode = res.status ?? 0;
}

if (cmd === 'init' || cmd === 'install') {
  runScript('scripts/install.mjs', args.slice(1));
} else if (cmd === 'uninstall' || cmd === 'remove') {
  runScript('scripts/uninstall.mjs', args.slice(1));
} else if (cmd === '-h' || cmd === '--help' || cmd === 'help') {
  process.stdout.write(`Agy Lens HUD CLI

Usage:
  agy-lens-hud init [--mode full|medium|compact] [--lang zh-CN|en] [--theme slate|amber|mint|light] [--icons unicode|plain|nerd] [--gap 1|0] [--padding 0|1]
  agy-lens-hud mode [compact|medium|full]
  agy-lens-hud theme [slate|amber|mint|light]
  agy-lens-hud icons [unicode|plain|nerd]
  agy-lens-hud lang [zh-CN|en]
  agy-lens-hud gap [1|0]
  agy-lens-hud doctor
  agy-lens-hud uninstall [--purge]
`);
} else if (cmd === '' && process.stdin.isTTY) {
  runScript('scripts/statusline.mjs', ['doctor']);
} else {
  runScript('scripts/statusline.mjs', args);
}
