// Bitácora común de Claude y Codex: `npm run bitacora` (o `node scripts/bitacora.mjs 40`).
// Lee el historial de Git y muestra quién hizo cada cambio, qué zona tocó y qué relevos siguen abiertos.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });

export function agentOf(subject, trailers) {
  const agent = /^Agente:\s*(.+)$/im.exec(trailers)?.[1]?.trim();
  if (agent) return agent;
  if (/Co-Authored-By:\s*Claude/i.test(trailers)) return 'Claude';
  if (/Co-Authored-By:\s*(Codex|OpenAI)/i.test(trailers) || /^codex[:/]/i.test(subject)) return 'Codex';
  return /^Merge /.test(subject) ? 'Integración' : 'Sin firmar';
}

export function areaOf(files) {
  const areas = new Set(files.map(file => {
    if (file.startsWith('scripts/educame-dashboard')) return 'terraza';
    if (file.startsWith('apps/')) return file.split('/')[1];
    if (file.startsWith('backend/')) return 'backend';
    if (file.startsWith('docs/relevos/')) return 'relevos';
    return file.split('/')[0];
  }));
  return [...areas].slice(0, 4).join(', ');
}

export function isOpenHandoff(name, names, content = '') {
  return !/-(respuesta|cierre)\.md$/.test(name) &&
    !names.includes(name.replace(/\.md$/, '-cierre.md')) &&
    !/^Estado:\s*cerrado\s*$/im.test(content);
}

function main() {
  const limit = Math.min(200, Number(process.argv[2]) || 25);
  const log = git('log', '-' + limit, '--name-only', '--format=%x1e%h%x1f%ad%x1f%s%x1f%(trailers:only,unfold)%x1f', '--date=short');
  const rows = log.split('\x1e').filter(Boolean).map(block => {
    const [hash, date, subject, trailers, files] = block.split('\x1f');
    return { hash, date, subject, agent: agentOf(subject, trailers), area: areaOf(files.split(/\r?\n/).filter(Boolean)) };
  });
  const branch = git('branch', '--show-current').trim();
  const ahead = (() => { try { return git('rev-list', '--left-right', '--count', 'origin/main...HEAD').trim().split(/\s+/); } catch { return null; } })();
  console.log('Rama: ' + branch + (ahead ? ' · ' + ahead[1] + ' por delante y ' + ahead[0] + ' por detrás de origin/main' : ''));
  const pending = git('status', '--porcelain').split(/\r?\n/).filter(Boolean).length;
  if (pending) console.log('Cambios sin commit en esta copia: ' + pending);
  console.log('\nFecha       Commit   Agente       Zona                 Cambio');
  for (const row of rows) {
    console.log([row.date, row.hash.padEnd(8), row.agent.padEnd(12), row.area.slice(0, 20).padEnd(20), row.subject].join(' '));
  }
  const folder = new URL('../docs/relevos/', import.meta.url);
  if (existsSync(folder)) {
    const files = readdirSync(folder).filter(name => name.endsWith('.md'));
    const open = files.filter(name => isOpenHandoff(name, files, readFileSync(new URL(name, folder), 'utf8')));
    console.log('\nRelevos abiertos: ' + (open.length ? open.join(', ') : 'ninguno'));
  }
  console.log('Estado y próximos bloques: docs/FASE2-PUNTO-PARTIDA.md');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
