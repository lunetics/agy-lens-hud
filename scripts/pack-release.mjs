#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const version = pkg.version;
const baseName = `${pkg.name}-v${version}`;
const distDir = join(ROOT, 'dist');
const stageRoot = join(distDir, '.stage');
const stageDir = join(stageRoot, baseName);

const INCLUDE = [
  'plugin.json',
  'package.json',
  'LICENSE',
  'README.md',
  'README.zh-CN.md',
  'install.sh',
  'uninstall.sh',
  'bin',
  'hooks',
  'scripts',
  'skills',
  'assets',
];

rmSync(distDir, { recursive: true, force: true });
mkdirSync(stageDir, { recursive: true });

for (const rel of INCLUDE) {
  cpSync(join(ROOT, rel), join(stageDir, rel), { recursive: true });
}

const tarPath = join(distDir, `${baseName}.tar.gz`);
const zipPath = join(distDir, `${baseName}.zip`);

const tarRes = spawnSync('tar', ['-czf', tarPath, '-C', stageRoot, baseName], { stdio: 'inherit' });
if (tarRes.status !== 0) process.exit(tarRes.status ?? 1);

const zipRes = spawnSync('zip', ['-rq', zipPath, baseName], { cwd: stageRoot, stdio: 'inherit' });
if (zipRes.status !== 0) process.exit(zipRes.status ?? 1);

rmSync(stageRoot, { recursive: true, force: true });

const sha256 = filePath => createHash('sha256').update(readFileSync(filePath)).digest('hex');
const checksumLines = [
  `${sha256(tarPath)}  ${baseName}.tar.gz`,
  `${sha256(zipPath)}  ${baseName}.zip`,
];
const shaPath = join(distDir, `${baseName}.sha256`);
writeFileSync(shaPath, `${checksumLines.join('\n')}\n`, 'utf8');

console.log(`Built release archives for v${version}:`);
console.log(`- ${tarPath}`);
console.log(`- ${zipPath}`);
console.log(`- ${shaPath}`);
