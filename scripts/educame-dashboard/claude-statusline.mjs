import { writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

let input = '';
for await (const chunk of process.stdin) {
  input += chunk;
  if (input.length > 200000) process.exit(1);
}
try {
  const data = JSON.parse(input);
  const windows = ['five_hour', 'seven_day'].flatMap(name => {
    const item = data.rate_limits?.[name];
    return Number.isFinite(item?.used_percentage) && item.used_percentage >= 0 && item.used_percentage <= 100 ?
      [{ name, usedPercent: item.used_percentage, resetsAt: item.resets_at || null }] : [];
  });
  if (windows.length && process.argv[2]) {
    const target = process.argv[2], temporary = target + '.' + process.pid + '.tmp';
    await mkdir(dirname(target), { recursive: true });
    await writeFile(temporary, JSON.stringify({ windows, checkedAt: new Date().toISOString() }), { mode: 0o600 });
    await rename(temporary, target);
  }
  process.stdout.write(windows.map(item => item.name + ' ' + Math.round(100 - item.usedPercent) + '% disponible').join(' · ') || 'Claude Code');
} catch { process.stdout.write('Claude Code'); }
