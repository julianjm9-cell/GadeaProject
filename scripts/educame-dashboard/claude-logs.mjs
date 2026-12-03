import { createReadStream } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

// Suma el consumo de todas las sesiones de Claude Code del equipo (app de escritorio, terminal y
// LA TERRAZA) a partir de sus registros locales. Solo lee modelo, fecha y contadores de tokens.
const count = value => Number.isFinite(value) && value >= 0 ? value : 0;

async function listLogs(folder, depth = 0) {
  let entries;
  try { entries = await readdir(folder, { withFileTypes: true }); } catch { return []; }
  const nested = await Promise.all(entries.map(entry => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return depth < 3 ? listLogs(path, depth + 1) : [];
    return entry.name.endsWith('.jsonl') ? [path] : [];
  }));
  return nested.flat();
}

async function parseLog(path) {
  const messages = new Map();
  const lines = createInterface({ input: createReadStream(path, { encoding: 'utf8' }), crlfDelay: Infinity });
  for await (const line of lines) {
    if (!line.includes('"usage"')) continue;
    let entry;
    try { entry = JSON.parse(line); } catch { continue; }
    const usage = entry.message?.usage, model = entry.message?.model;
    if (entry.type !== 'assistant' || !usage || !model || model.startsWith('<')) continue;
    const instant = new Date(entry.timestamp || '');
    if (!Number.isFinite(instant.getTime())) continue;
    const day = localDay(instant);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    // Una respuesta en streaming repite su uso en varias líneas: cuenta la última de cada mensaje.
    messages.set((entry.message.id || '') + ':' + (entry.requestId || entry.uuid), {
      day, model, input: count(usage.input_tokens), output: count(usage.output_tokens),
      cache: count(usage.cache_read_input_tokens) + count(usage.cache_creation_input_tokens) });
  }
  return [...messages.values()];
}

export function localDay(date = new Date()) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}

export function summarize(messages, now = new Date()) {
  const today = localDay(now);
  const weekStart = localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6));
  const empty = () => ({ tokens: 0, output: 0, messages: 0 });
  const result = { today: empty(), week: empty(), models: {} };
  for (const item of messages) {
    if (item.day < weekStart || item.day > today) continue;
    const tokens = item.input + item.output + item.cache;
    for (const bucket of item.day === today ? [result.today, result.week] : [result.week]) {
      bucket.tokens += tokens; bucket.output += item.output; bucket.messages += 1;
    }
    result.models[item.model] = (result.models[item.model] || 0) + tokens;
  }
  result.models = Object.entries(result.models).sort((a, b) => b[1] - a[1]).map(([model, tokens]) => ({ model, tokens }));
  return result;
}

export function createClaudeLogs({ folder = join(homedir(), '.claude', 'projects'), interval = 60_000 } = {}) {
  const files = new Map();
  let cached, nextCheck = 0, pending;
  async function refresh() {
    const paths = await listLogs(folder);
    const recent = Date.now() - 8 * 86_400_000;
    for (const path of paths) {
      let info;
      try { info = await stat(path); } catch { continue; }
      const known = files.get(path);
      if (info.mtimeMs < recent) { files.delete(path); continue; }
      if (known && known.mtimeMs === info.mtimeMs && known.size === info.size) continue;
      try { files.set(path, { mtimeMs: info.mtimeMs, size: info.size, messages: await parseLog(path) }); } catch { /* Registro en uso. */ }
    }
    for (const path of files.keys()) if (!paths.includes(path)) files.delete(path);
    cached = { ...summarize([...files.values()].flatMap(file => file.messages)), sessions: files.size, checkedAt: new Date().toISOString() };
    nextCheck = Date.now() + interval;
    return cached;
  }
  return function usage() {
    if (pending) return pending;
    if (cached && Date.now() < nextCheck) return Promise.resolve(cached);
    pending = refresh().catch(() => cached || null).finally(() => { pending = null; });
    return pending;
  };
}
