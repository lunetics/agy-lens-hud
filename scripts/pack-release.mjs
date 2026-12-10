#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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

// Single source of truth from package.json "files" + package.json itself
const includeSet = new Set(['package.json', ...(Array.isArray(pkg.files) ? pkg.files : []).map(p => p.replace(/\/+$/, ''))]);

rmSync(distDir, { recursive: true, force: true });
mkdirSync(stageDir, { recursive: true });

for (const rel of includeSet) {
  const srcPath = join(ROOT, rel);
  if (!existsSync(srcPath)) {
    throw new Error(`Missing release entry listed in package.json files: ${rel}`);
  }
  cpSync(srcPath, join(stageDir, rel), { recursive: true });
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
