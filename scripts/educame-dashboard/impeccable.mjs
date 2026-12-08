// Revisión de diseño con Impeccable (npm `impeccable`, Apache-2.0) para los encargos de interfaz.
// Solo bloquea el contraste que empeora con el cambio; el resto de avisos llegan como sugerencias.
import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';

export const version = '4.13.2';
export const marker = 'Impeccable · sugerencia: ';
const run = promisify(execFile);
// Solo nombres simples: las rutas llegan a una orden de shell (npx.cmd) y las crea un agente.
const ui = /^(?:apps\/[\w-]+|marketing|admin|scripts\/educame-dashboard)\/(?:(?!tests\/|node_modules\/|vendor\/)[\w./-])*\.(?:html|css)$/;

export const uiFiles = files => [...new Set(files.map(file => file.replaceAll('\\', '/')))].filter(file => ui.test(file));
export const blocking = finding => finding.antipattern === 'low-contrast' && !finding.advisory;
const key = finding => [finding.antipattern, finding.file, finding.snippet || finding.name].join('|');

// Hallazgos que no estaban antes. Se cuentan por repetición: una segunda copia del mismo fallo también es nueva.
export function newFindings(before, after) {
  const seen = new Map();
  for (const finding of before) seen.set(key(finding), (seen.get(key(finding)) || 0) + 1);
  return after.filter(finding => {
    const left = seen.get(key(finding)) || 0;
    if (left) { seen.set(key(finding), left - 1); return false; }
    return true;
  });
}

export const describe = finding => `${finding.name || finding.antipattern} en ${finding.file}${finding.line ? ':' + finding.line : ''}` +
  (finding.snippet ? ` — ${finding.snippet}` : '') + (finding.selector ? ` (${finding.selector})` : '');

// Hojas de estilo locales enlazadas por un HTML, resueltas como las resuelve Impeccable (desde la carpeta del HTML).
export function linkedStyles(file, html) {
  const out = [];
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    if (!/rel=["']?stylesheet/i.test(tag)) continue;
    const href = tag.match(/href=["']([^"']+)["']/i)?.[1];
    if (!href || /^(?:[a-z]+:)?\/\//i.test(href)) continue;
    out.push(join(dirname(file), href.split(/[?#]/)[0].replace(/^\//, '')).replaceAll('\\', '/'));
  }
  return out.filter(path => /^[\w./-]+$/.test(path) && !path.split('/').includes('..'));
}

export function createAudit({ exec = run } = {}) {
  const git = async (args, cwd) => (await exec('git', args, { cwd, windowsHide: true, maxBuffer: 16 * 1024 * 1024 })).stdout;
  const show = (cwd, ref, file) => exec('git', ['show', ref + ':' + file], { cwd, windowsHide: true, encoding: 'buffer', maxBuffer: 32 * 1024 * 1024 })
    .then(({ stdout }) => stdout, () => null);

  async function detect(cwd, targets) {
    if (!targets.length) return [];
    // npx.cmd necesita shell en Windows; uiFiles ya limita las rutas a letras, números, «.», «_», «-» y «/».
    const quoted = targets.filter(target => /^[\w./-]+$/.test(target)).map(target => '"' + target + '"').join(' ');
    const result = await exec(`npx --yes impeccable@${version} detect --json ${quoted}`, [], { cwd, shell: true, windowsHide: true, timeout: 150_000, maxBuffer: 16 * 1024 * 1024 })
      .catch(error => error.code === 2 ? error : Promise.reject(error));
    const findings = JSON.parse(String(result.stdout || '[]').trim() || '[]');
    return findings.map(finding => ({ ...finding, file: String(finding.file || '').replaceAll('\\', '/').replace(cwd.replaceAll('\\', '/') + '/', '') }));
  }

  return async function audit(cwd) {
    const base = (await git(['merge-base', 'HEAD', 'refs/heads/main'], cwd).catch(() => git(['rev-parse', 'HEAD'], cwd))).trim();
    const changed = uiFiles([...(await git(['diff', '--name-only', '-z', base], cwd)).split('\0'),
      ...(await git(['ls-files', '--others', '--exclude-standard', '-z'], cwd)).split('\0')].filter(Boolean));
    if (!changed.length) return { files: [], blocking: [], suggestions: [] };
    // Un CSS cambiado se revisa a través de los HTML de su zona que lo enlazan.
    const pages = new Set(changed.filter(file => file.endsWith('.html')));
    const styles = changed.filter(file => file.endsWith('.css'));
    if (styles.length) {
      const area = [...new Set(styles.map(file => file.split('/').slice(0, file.startsWith('apps/') || file.startsWith('scripts/') ? 2 : 1).join('/')))];
      for (const file of (await git(['ls-files', '-z', '--', ...area.map(dir => dir + '/*.html')], cwd)).split('\0').filter(Boolean)) {
        if (/\/(?:tests|vendor)\//.test(file)) continue;
        const html = await readFile(join(cwd, file), 'utf8').catch(() => '');
        if (linkedStyles(file, html).some(style => styles.includes(style))) pages.add(file);
      }
    }
    const targets = [...pages].filter(file => file.endsWith('.html')).concat(styles.filter(file => ![...pages].some(page => page.endsWith('.html'))));
    const after = await detect(cwd, targets);
    // La versión anterior se reconstruye en una carpeta temporal con el HTML y sus hojas enlazadas.
    const temp = await mkdtemp(join(tmpdir(), 'impeccable-'));
    try {
      const present = [];
      for (const target of targets) {
        const html = await show(cwd, base, target);
        if (!html) continue;
        present.push(target);
        for (const file of [target, ...(target.endsWith('.html') ? linkedStyles(target, html.toString('utf8')) : [])]) {
          const content = file === target ? html : await show(cwd, base, file);
          if (!content) continue;
          await mkdir(dirname(join(temp, file)), { recursive: true });
          await writeFile(join(temp, file), content);
        }
      }
      const before = await detect(temp, present);
      const fresh = newFindings(before, after);
      return { files: targets, blocking: fresh.filter(blocking), suggestions: fresh.filter(finding => !blocking(finding)) };
    } finally { await rm(temp, { recursive: true, force: true }); }
  };
}

// Sugerencias que la comprobación imprimió al pasar, para añadirlas a las notas de la entrega.
export const suggestionsFrom = text => [...new Set(String(text || '').split(/\r?\n/).filter(line => line.includes(marker))
  .map(line => line.slice(line.indexOf(marker) + marker.length).trim()).filter(Boolean))].slice(0, 12);
