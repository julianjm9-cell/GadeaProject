import { access } from 'node:fs/promises';
import { join } from 'node:path';
import { uiFiles } from './impeccable.mjs';

export function checkTimeout(command) {
  if (/^(?:npm(?:\.cmd)?\s+test(?:\s|$)|node(?:\.exe)?\s+tests[\\/]run-unit\.cjs(?:\s|$))/.test(command.trim())) return 600_000;
  // Una orden que agrupa varias suites (las que propone el agente) recibe tiempo por archivo: con el equipo ocupado,
  // siete suites en 3 minutos agotaban el tiempo aunque todas pasaran.
  const files = (command.match(/\.test\.(?:cjs|mjs|js)\b/g) || []).length;
  return Math.min(Math.max(files, 1) * 180_000, 900_000);
}

export async function qualityCommands(cwd, app, files) {
  const candidates = {
    control: ['tests/educame-chat-queue.test.cjs', 'tests/educame-knowledge.test.cjs', 'tests/educame-providers.test.cjs'],
    profesor: ['apps/profesor/tests/all-games-catalog.test.cjs', 'apps/profesor/tests/challenge-games.test.cjs', 'apps/profesor/tests/mini-games.test.cjs'],
    eso: ['tests/eso-games-catalog.test.cjs', 'tests/eso-recovery-browser.test.cjs'],
    ingles: ['tests/cambridge-route-progress-browser.test.cjs', 'tests/cambridge-missions-browser.test.cjs'],
  };
  if (app === 'control') files = files.map(file => file.replace(/\\/g, '/'));
  const touched = name => files.some(file => file.split('/').pop() === name);
  if (app === 'control') {
    const adapter = touched('claude-local.mjs') || touched('api-agent.mjs');
    if (adapter) candidates.control.push('tests/educame-claude-local.test.cjs');
    if (adapter || touched('codex.mjs')) candidates.control.push('tests/educame-codex-fallback.test.cjs');
    if (touched('chat.mjs') || touched('chat-images.mjs')) candidates.control.push('tests/educame-chat-images.test.cjs');
  }
  const selected = [];
  for (const file of candidates[app] || []) if (await access(join(cwd, file)).then(() => true, () => false)) selected.push('node --test ' + file);
  const dashboardBrowser = 'tests/educame-dashboard-browser.test.cjs';
  if (app === 'control') {
    for (const file of new Set(files)) {
      if (/^tests\/educame-[\w-]+-browser\.test\.cjs$/.test(file) &&
          await access(join(cwd, file)).then(() => true, () => false)) {
        selected.push('node --test --test-isolation=none ' + file);
      }
    }
  }
  if (app === 'control' && !files.includes(dashboardBrowser) && files.some(file => /\.(?:css|html|js)$/.test(file)) &&
      await access(join(cwd, dashboardBrowser)).then(() => true, () => false)) {
    const extra = touched('chat.js') || touched('workspace.js') ? '|Reconecta Claude|Motores API' : '';
    selected.push('node --test --test-name-pattern="Chat|Memoria|Publicación' + extra + '" ' + dashboardBrowser);
  }
  if (app === 'profesor' && files.some(file => /\.(?:css|html|js)$/.test(file)) &&
      await access(join(cwd, 'tests/safari-compatibility-browser.test.cjs')).then(() => true, () => false)) {
    selected.push('node --test tests/safari-compatibility-browser.test.cjs');
  }
  // Revisión de diseño (Impeccable): bloquea solo el contraste que empeora; lo demás queda como sugerencia.
  const design = 'tests/impeccable-interfaz.check.cjs';
  const designCheck = uiFiles(files).length > 0 && await access(join(cwd, design)).then(() => true, () => false);
  if (!selected.length && await access(join(cwd, 'tests/run-unit.cjs')).then(() => true, () => false)) selected.push('npm.cmd test');
  // Las pruebas que el agente creó o cambió se ejecutan aquí, fuera de su sandbox (que no puede abrir navegadores).
  for (const file of files) if (/^(?:apps\/[\w-]+\/)?tests\/[\w.-]+\.test\.cjs$/.test(file) && !selected.some(command => command.endsWith(' ' + file)) &&
      await access(join(cwd, file)).then(() => true, () => false)) selected.push('node --test ' + file);
  if (designCheck) selected.push('node --test ' + design);
  return selected;
}

export const specialistAcceptance = {
  juegos: 'Comprueba cada juego solicitado: objetivo, respuestas correctas y variantes admitidas, error, reintento, final, guardado y tacto/teclado. Reutiliza las ilustraciones de la ficha y coloca las respuestas dentro del escenario. No aceptes una imagen de fondo como única mejora.',
  marketing: 'Comprueba que cada afirmación describa una función existente. Revisa enlaces, imágenes cargadas, contraste, foco, móvil, títulos y metadatos. No publiques en redes ni afirmes resultados de posicionamiento.',
  mantenimiento: 'Reproduce el fallo original, comprueba su causa y añade o ejecuta una regresión que falle antes del arreglo cuando corresponda. Verifica guardado, recarga y errores tardíos si se toca estado.',
  adaptacion: 'Conserva el núcleo y separa el público, las rutas y los datos de la variante. Comprueba el recorrido de entrada y la compatibilidad del contenido existente.',
  revision: 'Revisa el código y la petición original con independencia. Corrige defectos reproducibles, comprueba las pruebas y registra lo que siga pendiente. No aceptes solo la descripción del implementador.',
  codex: 'Comprueba el flujo completo pedido, conserva los controles y los datos existentes y distingue la copia local, GitHub y el despliegue.',
};
