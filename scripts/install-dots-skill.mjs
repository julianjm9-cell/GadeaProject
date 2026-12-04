import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export async function installDotsSkill({ root = fileURLToPath(new URL('../', import.meta.url)), home = homedir() } = {}) {
  root = resolve(root);
  const target = join(home, '.agents', 'skills', 'educame-terraza');
  const source = join(root, '.agents', 'skills', 'educame-terraza');
  const marker = join(target, '.educame-managed');
  const existing = await readFile(join(target, 'SKILL.md'), 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (existing && !await readFile(marker, 'utf8').catch(() => '')) throw Error('Ya existe una skill personal educame-terraza; consérvala y revisa la instalación manualmente.');
  await mkdir(join(target, 'scripts'), { recursive: true });
  await writeFile(join(target, 'SKILL.md'), await readFile(join(source, 'SKILL.md')));
  // Paths are JS string literals, never interpolated into a shell command.
  const clientUrl = pathToFileURL(join(root, 'scripts', 'educame-dots.mjs')).href;
  const config = join(root, '.educame-agents', 'dots-client.json');
  await writeFile(join(target, 'scripts', 'terraza.mjs'), `import { main } from ${JSON.stringify(clientUrl)};\nmain(process.argv.slice(2), ${JSON.stringify(config)}).catch(error => { console.error(error.message); process.exitCode = 1; });\n`);
  await writeFile(marker, JSON.stringify({ root, installedAt: new Date().toISOString() }));
  return { installed: true, directory: target, root };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  installDotsSkill().then(result => console.log(JSON.stringify(result))).catch(error => { console.error(error.message); process.exitCode = 1; });
}
