// Fuente única de skills: .agents/skills (Codex). Copia a .claude/skills (Claude Code).
// `npm run skills` sincroniza; `npm run skills -- --check` falla si difieren (lo usa la prueba).
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
export const source = join(root, '.agents', 'skills');
export const target = join(root, '.claude', 'skills');

function files(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

export function differences(from = source, to = target) {
  const a = new Map(files(from).map(path => [relative(from, path), readFileSync(path, 'utf8').replace(/\r\n/g, '\n')]));
  const b = new Map(files(to).map(path => [relative(to, path), readFileSync(path, 'utf8').replace(/\r\n/g, '\n')]));
  return [...new Set([...a.keys(), ...b.keys()])].filter(key => a.get(key) !== b.get(key)).sort();
}

export function sync(from = source, to = target) {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(to)) if (!existsSync(join(from, name))) rmSync(join(to, name), { recursive: true, force: true });
  for (const name of readdirSync(from)) cpSync(join(from, name), join(to, name), { recursive: true, force: true });
}

export function skillNames(dir = source) {
  return readdirSync(dir).filter(name => existsSync(join(dir, name, 'SKILL.md')));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--check')) {
    const diff = differences();
    if (diff.length) { console.error('Skills sin sincronizar: ' + diff.join(', ') + '. Ejecuta npm run skills.'); process.exit(1); }
    console.log('Skills sincronizadas: ' + skillNames().join(', '));
  } else {
    sync();
    console.log('Copiadas a .claude/skills: ' + skillNames().join(', '));
  }
}
