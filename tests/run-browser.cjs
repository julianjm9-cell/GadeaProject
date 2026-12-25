const { spawn, spawnSync } = require('node:child_process');
const { mkdirSync, createWriteStream } = require('node:fs');
const { resolve, dirname, basename, join } = require('node:path');

const suites = {
  estudio: ['safari-compatibility', 'cambridge-route-progress', 'cambridge-listening-audio', 'cambridge-listening-next', 'cambridge-studio',
    'cambridge-missions', 'cambridge-readability', 'diplomator-task', 'eso-game-save', 'eso-library-layout', 'eso-readability', 'eso-recovery', 'lighthouse', 'study-appearance', 'gadeos', 'profesor-pilot-mobile', 'profesor-advanced-solutions'],
  gestion: ['educame-pending', 'educame-dashboard', 'educame-queue', 'educame-app-catalog', 'educame-dots', 'admin-private-apps', 'deployment-status',
    'chat-images', 'educame-content', 'educame-management', 'hazlotu-access', 'account-mail'],
  'ruta-webkit': ['cambridge-route-progress'],
};

// Cada archivo tiene un proceso propio y un límite que también incluye su limpieza.
// Un test cancelado puede dejar un comando del navegador pendiente; nunca se trata como éxito.
function runFile(file, { cwd = resolve(__dirname, '..'), timeoutMs = 600000, logPath, output = process.stdout } = {}) {
  return new Promise(resolveResult => {
    if (logPath) mkdirSync(dirname(logPath), { recursive: true });
    const log = logPath && createWriteStream(logPath);
    const { NODE_TEST_CONTEXT, ...env } = process.env;
    const child = spawn(process.execPath, ['--test', '--test-concurrency=1', file], {
      cwd, env, windowsHide: true, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'],
    });
    let timedOut = false, force, launchError;
    const copy = bytes => { output?.write(bytes); log?.write(bytes); };
    child.stdout.on('data', copy); child.stderr.on('data', copy);
    function stop(signal) {
      if (!child.pid) return;
      if (process.platform === 'win32') {
        spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, timeout: 5000, stdio: 'ignore' });
      } else {
        try { process.kill(-child.pid, signal); } catch { /* El proceso ya terminó. */ }
      }
    }
    const timer = setTimeout(() => {
      timedOut = true;
      copy(Buffer.from(`\nLÍMITE SUPERADO: ${basename(file)} (${timeoutMs} ms). Se detiene su árbol de procesos.\n`));
      stop('SIGTERM'); force = setTimeout(() => stop('SIGKILL'), 3000);
    }, timeoutMs);
    const interrupt = () => { timedOut = true; stop('SIGTERM'); force = setTimeout(() => stop('SIGKILL'), 3000); };
    process.once('SIGINT', interrupt); process.once('SIGTERM', interrupt);
    child.on('error', error => { launchError = error.message; });
    child.on('close', (code, signal) => {
      if (timedOut) stop('SIGKILL');
      clearTimeout(timer); clearTimeout(force);
      process.removeListener('SIGINT', interrupt); process.removeListener('SIGTERM', interrupt);
      const result = { file, passed: code === 0 && !timedOut && !launchError, code, signal, timedOut, ...(launchError ? { error: launchError } : {}) };
      if (log) log.end(() => resolveResult(result)); else resolveResult(result);
    });
  });
}

async function main() {
  const suite = process.argv[2];
  if (!Object.hasOwn(suites, suite)) throw new Error('Elige estudio, gestion o ruta-webkit.');
  for (const name of suites[suite]) {
    const file = 'tests/' + name + '-browser.test.cjs';
    console.log(`\n=== ${suite}: ${file} ===`);
    const result = await runFile(file, { logPath: join(__dirname, '../tmp/ci', suite, name + '.log') });
    if (!result.passed) {
      console.error(`FALLO: ${file} · salida ${result.code} · límite ${result.timedOut}`);
      process.exitCode = 1; return;
    }
  }
  console.log(`\nSUITE COMPLETA: ${suite} · ${suites[suite].length} archivos aprobados.`);
}

module.exports = { runFile };
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
