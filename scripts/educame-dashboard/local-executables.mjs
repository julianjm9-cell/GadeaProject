import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export function localExecutable(name) {
  const override = process.env[name === 'codex' ? 'EDUCAME_CODEX_EXECUTABLE' : 'EDUCAME_CLAUDE_EXECUTABLE'];
  if (override) return override;
  if (process.platform !== 'win32') return name;
  const candidates = (process.env.PATH || '').split(';').filter(Boolean).map(path => join(path, name + '.exe'));
  const packages = name === 'codex' ? join(process.env.ProgramFiles || 'C:/Program Files', 'WindowsApps') :
    join(process.env.LOCALAPPDATA || '', 'Microsoft/WinGet/Packages');
  try {
    const directories = readdirSync(packages).filter(dir => name === 'codex' ?
      /^OpenAI\.Codex_/.test(dir) : /^Anthropic\.ClaudeCode_/.test(dir)).sort().reverse();
    candidates.push(...directories.map(dir => join(packages, dir, ...(name === 'codex' ? ['app', 'resources'] : []), name + '.exe')));
  } catch { /* PATH remains available on installations without package access. */ }
  if (name === 'claude') candidates.push(join(process.env.USERPROFILE || '', '.local/bin/claude.exe'));
  return candidates.find(path => existsSync(path)) || name + '.exe';
}
