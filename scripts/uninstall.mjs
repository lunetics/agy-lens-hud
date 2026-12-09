#!/usr/bin/env node
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function uninstallAgyLensHud({
  cliDir = process.env.ANTIGRAVITY_CLI_DATA_DIR || join(homedir(), '.gemini', 'antigravity-cli'),
  purge = false,
} = {}) {
  const settingsPath = join(cliDir, 'settings.json');
  const configPath = join(cliDir, 'agy-lens-hud.json');
  const runtimeRoot = join(cliDir, 'agy-lens-hud');
  let clearedStatusLine = false;
  let removedRuntime = false;
  let removedConfig = false;

  if (existsSync(settingsPath)) {
    const settings = JSON.parse(readFileSync(settingsPath, 'utf8'));
    const cmd = String(settings?.statusLine?.command || '');
    if (/agy-lens-hud|agy-lens/i.test(cmd)) {
      settings.statusLine = { type: '', command: '', enabled: false };
      writeFileSync(settingsPath, `${JSON.stringify(settings, null, 2)}\n`, 'utf8');
      clearedStatusLine = true;
    }
  }

  if (existsSync(runtimeRoot)) {
    rmSync(runtimeRoot, { recursive: true, force: true });
    removedRuntime = true;
  }

  if (purge && existsSync(configPath)) {
    rmSync(configPath, { force: true });
    removedConfig = true;
  }

  return { settingsPath, configPath, runtimeRoot, clearedStatusLine, removedRuntime, removedConfig };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  try {
    const purge = process.argv.includes('--purge');
    const res = uninstallAgyLensHud({ purge });
    console.log(res.clearedStatusLine
      ? `Cleared Agy Lens HUD statusLine in ${res.settingsPath}.`
      : `statusLine in ${res.settingsPath} does not point to Agy Lens HUD; left untouched.`);
    if (res.removedRuntime) console.log(`Removed runtime directory ${res.runtimeRoot}.`);
    if (res.removedConfig) console.log(`Removed ${res.configPath}.`);
    else if (existsSync(res.configPath)) console.log(`Kept ${res.configPath} (pass --purge to delete it).`);
  } catch (err) {
    console.error(`Uninstall failed: ${err.message}`);
    process.exitCode = 1;
  }
}
