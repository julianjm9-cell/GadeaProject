import { existsSync, readdirSync } from 'node:fs';
import { join, isAbsolute } from 'node:path';

export function localExecutable(name, { env = process.env, platform = process.platform, exists = existsSync, list = readdirSync } = {}) {
  const override = env[name === 'codex' ? 'EDUCAME_CODEX_EXECUTABLE' : 'EDUCAME_CLAUDE_EXECUTABLE'];
  if (override && (!isAbsolute(override) || exists(override))) return override;
  if (platform !== 'win32') return name;
  const candidates = (env.PATH || '').split(';').filter(Boolean).map(path => join(path, name + '.exe'));
  const packages = name === 'codex' ? join(env.ProgramFiles || 'C:/Program Files', 'WindowsApps') :
    join(env.LOCALAPPDATA || '', 'Microsoft/WinGet/Packages');
  try {
    const directories = list(packages).filter(dir => name === 'codex' ?
      /^OpenAI\.Codex_/.test(dir) : /^Anthropic\.ClaudeCode_/.test(dir)).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    candidates.push(...directories.map(dir => join(packages, dir, ...(name === 'codex' ? ['app', 'resources'] : []), name + '.exe')));
  } catch { /* PATH remains available on installations without package access. */ }
  if (name === 'claude') candidates.push(join(env.USERPROFILE || '', '.local/bin/claude.exe'));
  return candidates.find(path => exists(path)) || name + '.exe';
}
