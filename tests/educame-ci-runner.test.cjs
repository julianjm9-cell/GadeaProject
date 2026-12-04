const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, writeFile, readFile, rm } = require('node:fs/promises');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { runFile } = require('./run-browser.cjs');

test('el ejecutor de navegador conserva fallos y corta un proceso atascado sin anunciar éxito', { timeout: 15000 }, async t => {
  const directory = await mkdtemp(join(tmpdir(), 'educame-ci-runner-'));
  t.after(() => rm(directory, { recursive: true, force: true, maxRetries: 5 }));
  const file = join(directory, 'fixture.test.cjs'); const logPath = join(directory, 'result.log');
  await writeFile(file, "require('node:test').test('normal',()=>{});");
  assert.equal((await runFile(file, { logPath, output: null, timeoutMs: 3000 })).passed, true);
  await writeFile(file, "require('node:test').test('fallo',()=>{throw Error('fallo-real')});");
  const failed = await runFile(file, { logPath, output: null, timeoutMs: 3000 });
  assert.equal(failed.passed, false); assert.equal(failed.timedOut, false);
  assert.match(await readFile(logPath, 'utf8'), /fallo-real/);
  const pidPath = join(directory, 'child.pid');
  await writeFile(file, `const child=require('node:child_process').spawn(process.execPath,['-e',"process.on('SIGTERM',()=>{});setInterval(()=>{},1000)"],{stdio:'inherit'});require('node:fs').writeFileSync(${JSON.stringify(pidPath)},String(child.pid));child.unref();setInterval(()=>{},1000);require('node:test').test('pendiente',()=>new Promise(()=>{}));`);
  const stuck = await runFile(file, { logPath, output: null, timeoutMs: 1000 });
  assert.equal(stuck.passed, false); assert.equal(stuck.timedOut, true);
  assert.match(await readFile(logPath, 'utf8'), /LÍMITE SUPERADO/);
  const pid = Number(await readFile(pidPath, 'utf8'));
  async function alive() {
    try { process.kill(pid, 0); } catch (error) { if (error.code === 'ESRCH') return false; throw error; }
    if (process.platform === 'linux') {
      try { return !/\) Z /.test(await readFile(`/proc/${pid}/stat`, 'utf8')); }
      catch (error) { if (error.code === 'ENOENT' || error.code === 'ESRCH') return false; throw error; }
    }
    return true;
  }
  for (let attempt=0; attempt<20 && await alive(); attempt++) await new Promise(done=>setTimeout(done,100));
  assert.equal(await alive(), false, 'el proceso descendiente también termina');
});
