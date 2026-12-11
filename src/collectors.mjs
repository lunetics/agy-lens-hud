import { closeSync, existsSync, openSync, readdirSync, readFileSync, readSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { CACHE_PATH, CLI_DIR, CONFIG_DIR, HOME, readJsonSafe } from './config.mjs';

export function shortenMcpName(name) {
  return String(name || '')
    .replace(/-desktop-mcp$/i, '')
    .replace(/-mcp$/i, '')
    .replace(/-server$/i, '');
}

export function loadCache() {
  return readJsonSafe(CACHE_PATH, {}) || {};
}

export function saveCache(cache) {
  try {
    const keys = Object.keys(cache).filter(k => k !== 'quotaBurn' && k !== 'turnPerfBySession');
    if (keys.length > 24) {
      for (const k of keys.slice(0, keys.length - 24)) delete cache[k];
    }
    const tmpPath = `${CACHE_PATH}.${process.pid}.tmp`;
    writeFileSync(tmpPath, JSON.stringify(cache), 'utf8');
    renameSync(tmpPath, CACHE_PATH);
  } catch {}
}

export function readGitInfo(dirPath) {
  const empty = { branch: '', isWorktree: false };
  if (!dirPath) return empty;
  try {
    let cur = dirPath;
    for (let depth = 0; depth < 8; depth++) {
      const dotGit = join(cur, '.git');
      if (existsSync(dotGit)) {
        const st = statSync(dotGit);
        let gitDir = dotGit;
        let isWorktree = false;
        if (st.isFile()) {
          const line = readFileSync(dotGit, 'utf8').trim();
          const m = line.match(/^gitdir:\s*(.+)$/);
          if (m) {
            gitDir = resolve(cur, m[1].trim());
            isWorktree = /[/\\]worktrees[/\\]/.test(gitDir);
          }
        }
        const headPath = join(gitDir, 'HEAD');
        if (existsSync(headPath)) {
          const head = readFileSync(headPath, 'utf8').trim();
          const refMatch = head.match(/^ref:\s*refs\/heads\/(.+)$/);
          return { branch: refMatch ? refMatch[1] : head.slice(0, 7), isWorktree };
        }
        return { branch: '', isWorktree };
      }
      const parent = dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }
  } catch {}
  return empty;
}

function listSkillNamesInDir(dir, targetSet) {
  try {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      if (entry.isDirectory() || entry.isSymbolicLink()) {
        if (existsSync(join(dir, entry.name, 'SKILL.md'))) targetSet.add(entry.name);
      }
    }
  } catch {}
}

export function scanLoadedInventory(projectDir, cache) {
  const key = `inv:${projectDir || ''}`;
  const now = Date.now();
  const cached = cache[key];
  if (cached && now - cached.ts < 30_000) return cached.data;

  const plugins = [];
  const pluginsDir = join(CONFIG_DIR, 'plugins');
  if (existsSync(pluginsDir)) {
    try {
      for (const entry of readdirSync(pluginsDir, { withFileTypes: true })) {
        if (entry.name.startsWith('.')) continue;
        if (entry.isDirectory() || entry.isSymbolicLink()) plugins.push(entry.name);
      }
    } catch {}
  }

  const mcpSet = new Set();
  const globalMcpDir = join(HOME, '.gemini', 'antigravity', 'mcp');
  if (existsSync(globalMcpDir)) {
    try {
      for (const entry of readdirSync(globalMcpDir, { withFileTypes: true })) {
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

export function resolveTranscriptPath(payload) {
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

const MIN_TRANSCRIPT_DURATION_MS = 2_000;
const MAX_TRANSCRIPT_DURATION_MS = 600_000;
const MIN_TRANSCRIPT_OUT_TOKENS = 50;
const MAX_TRANSCRIPT_TOK_PER_SEC = 5_000;

function parseIsoMs(raw) {
  if (typeof raw !== 'string' || !raw) return 0;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) && ms > 0 ? ms : 0;
}

function buildValidPerfSample(durationMs, outTokens) {
  if (!Number.isFinite(durationMs) || durationMs < MIN_TRANSCRIPT_DURATION_MS || durationMs > MAX_TRANSCRIPT_DURATION_MS) {
    return null;
  }
  if (!Number.isFinite(outTokens) || outTokens < MIN_TRANSCRIPT_OUT_TOKENS) return null;
  const tokPerSec = Math.round(outTokens / (durationMs / 1000));
  if (!Number.isFinite(tokPerSec) || tokPerSec <= 0 || tokPerSec > MAX_TRANSCRIPT_TOK_PER_SEC) return null;
  return { durationMs, outTokens, tokPerSec };
}

function closeOpenPerfStep(perfState) {
  const step = perfState?.openStep;
  if (!step) return;
  if (step.lastGenericMs > step.startMs) {
    const sample = buildValidPerfSample(step.lastGenericMs - step.startMs, step.outTokens);
    if (sample) perfState.lastClosed = sample;
  }
  perfState.openStep = null;
}

function resolveTranscriptPerf(perfState, mtimeMs) {
  const step = perfState?.openStep;
  if (step) {
    if (step.lastGenericMs > step.startMs) {
      const sample = buildValidPerfSample(step.lastGenericMs - step.startMs, step.outTokens);
      if (sample) return sample;
    } else if (!step.hasTools && Number.isFinite(mtimeMs) && mtimeMs > step.startMs) {
      const sample = buildValidPerfSample(mtimeMs - step.startMs, step.outTokens);
      if (sample) return sample;
    }
  }
  return perfState?.lastClosed || null;
}

function scanChunkInto(chunk, skills, mcps, tokens, perfState) {
  const skillRe = /\/skills\/([A-Za-z0-9._-]+)\/SKILL\.md/g;
  let m;
  while ((m = skillRe.exec(chunk)) !== null) skills.add(m[1]);

  const mcpCallRe = /"name"\s*:\s*"mcp_([A-Za-z0-9-]+)_/g;
  while ((m = mcpCallRe.exec(chunk)) !== null) mcps.add(shortenMcpName(m[1]));

  const lazyMcpRe = /"ServerName"\s*:\s*"\\?"?([A-Za-z0-9_-]+)/g;
  while ((m = lazyMcpRe.exec(chunk)) !== null) mcps.add(shortenMcpName(m[1].split('_')[0]));

  for (const line of chunk.split('\n')) {
    if (!line) continue;
    const isPlanner = line.includes('"PLANNER_RESPONSE"');
    const isGeneric = !isPlanner && line.includes('"GENERIC"');
    const isUser = !isPlanner && !isGeneric && line.includes('"USER_INPUT"');
    if (!isPlanner && !isGeneric && !isUser) continue;
    if (isGeneric && (!perfState?.openStep || !line.includes('"created_at"'))) continue;
    if (isUser && !perfState?.openStep) continue;
    try {
      const entry = JSON.parse(line);
      if (entry?.type === 'USER_INPUT') {
        if (perfState) closeOpenPerfStep(perfState);
        continue;
      }
      if (entry?.type === 'GENERIC') {
        if (perfState?.openStep) {
          const gMs = parseIsoMs(entry.created_at);
          if (gMs > perfState.openStep.lastGenericMs) perfState.openStep.lastGenericMs = gMs;
        }
        continue;
      }
      if (entry?.type !== 'PLANNER_RESPONSE') continue;
      if (perfState) closeOpenPerfStep(perfState);
      const inp = Number(entry.input_tokens) || 0;
      const cr = Number(entry.cache_read_tokens) || 0;
      const out = Number(entry.output_tokens) || 0;
      if (inp > 0 || cr > 0 || out > 0) {
        tokens.input += inp;
        tokens.cacheRead += cr;
        tokens.output += out;
        tokens.turns += 1;
      }
      if (perfState && (entry.status == null || entry.status === 'DONE') && out > 0) {
        const startMs = parseIsoMs(entry.created_at);
        if (startMs > 0) {
          const hasTools = (Array.isArray(entry.tool_calls) && entry.tool_calls.length > 0)
            || (Array.isArray(entry.truncated_fields) && entry.truncated_fields.includes('tool_calls'));
          perfState.openStep = { startMs, outTokens: out, hasTools, lastGenericMs: 0 };
        }
      }
    } catch {}
  }
}

export function scanSessionActivity(transcriptPath, cache) {
  const empty = { skills: [], mcps: [], tokens: { input: 0, cacheRead: 0, output: 0, turns: 0 }, lastPerf: null };
  if (!transcriptPath) return empty;
  let st;
  try {
    st = statSync(transcriptPath);
  } catch {
    return empty;
  }
  const key = `tr:${transcriptPath}`;
  const cached = cache[key];
  if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size && cached.data?.tokens && cached.perfState !== undefined) {
    return cached.data;
  }

  const canIncrement = Boolean(
    cached
    && cached.data?.tokens
    && cached.perfState !== undefined
    && Number.isFinite(cached.offset)
    && cached.offset > 0
    && st.size >= cached.offset
  );

  const skills = new Set(canIncrement ? cached.data.skills : []);
  const mcps = new Set(canIncrement ? cached.data.mcps : []);
  const tokens = canIncrement
    ? { ...cached.data.tokens }
    : { input: 0, cacheRead: 0, output: 0, turns: 0 };
  const perfState = canIncrement && cached.perfState
    ? {
        openStep: cached.perfState.openStep ? { ...cached.perfState.openStep } : null,
        lastClosed: cached.perfState.lastClosed ? { ...cached.perfState.lastClosed } : null,
      }
    : { openStep: null, lastClosed: null };

  let nextOffset = canIncrement ? cached.offset : 0;
  try {
    if (canIncrement) {
      const deltaBytes = st.size - cached.offset;
      if (deltaBytes > 0) {
        const buf = Buffer.allocUnsafe(deltaBytes);
        const fd = openSync(transcriptPath, 'r');
        let bytesRead = 0;
        try {
          bytesRead = readSync(fd, buf, 0, deltaBytes, cached.offset);
        } finally {
          closeSync(fd);
        }
        const chunk = buf.subarray(0, bytesRead).toString('utf8');
        const lastNl = chunk.lastIndexOf('\n');
        if (lastNl >= 0) {
          const complete = chunk.slice(0, lastNl + 1);
          scanChunkInto(complete, skills, mcps, tokens, perfState);
          nextOffset = cached.offset + Buffer.byteLength(complete, 'utf8');
        } else {
          // Single line appended without trailing newline yet; parse it and advance only if complete JSON
          try {
            JSON.parse(chunk);
            scanChunkInto(chunk, skills, mcps, tokens, perfState);
            nextOffset = cached.offset + bytesRead;
          } catch {}
        }
      }
    } else {
      const raw = readFileSync(transcriptPath, 'utf8');
      const lastNl = raw.lastIndexOf('\n');
      if (lastNl >= 0) {
        const complete = raw.slice(0, lastNl + 1);
        scanChunkInto(complete, skills, mcps, tokens, perfState);
        nextOffset = Buffer.byteLength(complete, 'utf8');
        const tail = raw.slice(lastNl + 1);
        if (tail.trim()) {
          try {
            JSON.parse(tail);
            scanChunkInto(tail, skills, mcps, tokens, perfState);
            nextOffset = st.size;
          } catch {}
        }
      } else if (raw.trim()) {
        scanChunkInto(raw, skills, mcps, tokens, perfState);
        nextOffset = st.size;
      }
    }
  } catch {
    return empty;
  }

  const lastPerf = resolveTranscriptPerf(perfState, st.mtimeMs);
  const data = { skills: [...skills], mcps: [...mcps], tokens, lastPerf };
  cache[key] = { mtimeMs: st.mtimeMs, size: st.size, offset: nextOffset, perfState, data };
  return data;
}

export function formatDurationShort(ms) {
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

function formatTurnPerfResult(turnMs, tokPerSec, cfg) {
  if (!Number.isFinite(turnMs) || turnMs <= 0) return null;
  const durationSec = turnMs / 1000;
  const slowThreshold = Number(cfg?.slowTurnSec) > 0 ? Number(cfg.slowTurnSec) : 0;
  const isSlow = slowThreshold > 0 && durationSec >= slowThreshold;
  const isCritical = slowThreshold > 0 && durationSec >= slowThreshold * 2;
  return { durationSec, tokPerSec, isSlow, isCritical };
}

export function computeTurnPerf(payload, cache, cfg, activity = null) {
  try {
    const totalApiMs = Number(payload?.cost?.total_api_duration_ms);
    const totalOut = Number(payload?.context_window?.total_output_tokens);
    if (!Number.isFinite(totalApiMs) || totalApiMs <= 0) {
      const fallback = activity?.lastPerf;
      if (!fallback || !Number.isFinite(fallback.durationMs) || fallback.durationMs <= 0) return null;
      const fallbackRate = Number.isFinite(fallback.tokPerSec) && fallback.tokPerSec > 0 ? fallback.tokPerSec : null;
      return formatTurnPerfResult(fallback.durationMs, fallbackRate, cfg);
    }

    const sessionId = String(payload?.conversation_id || payload?.session_id || 'default');
    const store = cache.turnPerfBySession && typeof cache.turnPerfBySession === 'object'
      ? cache.turnPerfBySession
      : {};
    const prev = store[sessionId] && typeof store[sessionId] === 'object' ? store[sessionId] : null;
    const sameSession = Boolean(
      prev
      && totalApiMs >= (prev.totalApiMs || 0)
      && (!Number.isFinite(totalOut) || totalOut >= (prev.totalOut || 0))
    );

    let turnMs = sameSession ? prev.lastTurnMs : null;
    let tokPerSec = sameSession ? prev.lastTokPerSec : null;

    if (sameSession) {
      const dApi = totalApiMs - prev.totalApiMs;
      const dOut = Number.isFinite(totalOut) ? totalOut - (prev.totalOut || 0) : 0;
      if (dApi >= 200) {
        turnMs = dApi;
        tokPerSec = dOut > 0 ? Math.round(dOut / (dApi / 1000)) : null;
      }
    } else {
      turnMs = totalApiMs;
      tokPerSec = Number.isFinite(totalOut) && totalOut > 0 && totalApiMs >= 200
        ? Math.round(totalOut / (totalApiMs / 1000))
        : null;
    }

    store[sessionId] = {
      ts: Date.now(),
      totalApiMs,
      totalOut: Number.isFinite(totalOut) ? totalOut : 0,
      lastTurnMs: turnMs,
      lastTokPerSec: tokPerSec,
    };
    const ids = Object.keys(store);
    if (ids.length > 10) {
      ids.sort((a, b) => (store[a]?.ts || 0) - (store[b]?.ts || 0));
      for (const oldId of ids.slice(0, ids.length - 10)) delete store[oldId];
    }
    cache.turnPerfBySession = store;

    return formatTurnPerfResult(turnMs, tokPerSec, cfg);
  } catch {
    return null;
  }
}
