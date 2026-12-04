import { existsSync, readdirSync } from 'node:fs';
import { join, isAbsolute } from 'node:path';
import { execFileSync } from 'node:child_process';

function registeredCodexPackages(env) {
  try {
    // WindowsApps can deny directory enumeration to a normal launcher while
    // its registered package binaries remain executable. Query Windows' public
    // package inventory; do not rely on the environment of the Codex app.
    const shell = join(env.SystemRoot || 'C:/Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe');
    const output = execFileSync(shell, ['-NoProfile', '-NonInteractive', '-Command',
      "@(Get-AppxPackage -Name 'OpenAI.Codex').PackageFullName | ConvertTo-Json -Compress"],
    { encoding: 'utf8', windowsHide: true, timeout: 8000, stdio: ['ignore', 'pipe', 'ignore'] });
    const value = JSON.parse(output.trim() || 'null');
    return Array.isArray(value) ? value : value ? [value] : [];
  } catch { return []; }
}

export function localExecutable(name, { env = process.env, platform = process.platform, exists = existsSync, list = readdirSync,
  registeredPackages = registeredCodexPackages } = {}) {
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
  if (name === 'codex' && !candidates.some(path => exists(path))) {
    const registered = registeredPackages(env).filter(dir => typeof dir === 'string' && /^OpenAI\.Codex_[^\\/\0]+$/.test(dir))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    candidates.push(...registered.map(dir => join(packages, dir, 'app', 'resources', 'codex.exe')));
  }
  if (name === 'claude') candidates.push(join(env.USERPROFILE || '', '.local/bin/claude.exe'));
  return candidates.find(path => exists(path)) || name + '.exe';
}
