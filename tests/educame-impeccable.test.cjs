const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = file => import(pathToFileURL(path.join(__dirname, '../scripts/educame-dashboard', file)));

test('Impeccable revisa solo HTML y CSS de interfaz con nombres simples', async () => {
  const { uiFiles } = await load('impeccable.mjs');
  assert.deepEqual(uiFiles(['apps/profesor/index.html', 'apps/profesor/assets/home.css', 'apps/profesor/tests/x.html',
    'backend/app/static/a.css', 'apps/profesor/app.js', 'marketing/a b.html', 'apps/e25/a&calc.css', 'scripts/educame-dashboard/panel.css']),
  ['apps/profesor/index.html', 'apps/profesor/assets/home.css', 'scripts/educame-dashboard/panel.css']);
});

test('Impeccable bloquea solo el contraste nuevo y deja lo demás como sugerencia', async () => {
  const { newFindings, blocking, suggestionsFrom, marker, linkedStyles } = await load('impeccable.mjs');
  const old = { antipattern: 'low-contrast', file: 'a.html', snippet: '3.7:1' };
  const fresh = { antipattern: 'low-contrast', file: 'a.html', snippet: '1.4:1' };
  const glow = { antipattern: 'dark-glow', file: 'a.html', snippet: 'glow' };
  const added = newFindings([old], [old, fresh, glow, { ...old }]);
  assert.deepEqual(added, [fresh, glow, old]);
  assert.deepEqual(added.filter(blocking), [fresh, old]);
  assert.equal(blocking({ ...fresh, advisory: true }), false);
  assert.deepEqual(suggestionsFrom('x\n' + marker + 'Brillo en a.html\n' + marker + 'Brillo en a.html\n'), ['Brillo en a.html']);
  assert.deepEqual(linkedStyles('apps/p/index.html', '<link rel="stylesheet" href="./assets/a.css?v=1"><link href="/x/b.css" rel=stylesheet>' +
    '<link rel="stylesheet" href="https://cdn/x.css"><link rel="stylesheet" href="../../../../etc.css"><link rel="icon" href="i.png">'),
  ['apps/p/assets/a.css', 'apps/p/x/b.css']);
});

test('Los encargos que cambian HTML o CSS añaden la revisión de diseño', async () => {
  const { qualityCommands } = await load('quality-plan.mjs');
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-'));
  fs.mkdirSync(path.join(cwd, 'tests'));
  fs.writeFileSync(path.join(cwd, 'tests/impeccable-interfaz.check.cjs'), '');
  assert.ok((await qualityCommands(cwd, 'eso', ['apps/e25/index.html'])).includes('node --test tests/impeccable-interfaz.check.cjs'));
  assert.ok(!(await qualityCommands(cwd, 'eso', ['apps/e25/app.js'])).includes('node --test tests/impeccable-interfaz.check.cjs'));
  fs.rmSync(cwd, { recursive: true, force: true });
});

test('Las órdenes con varias suites reciben tiempo por archivo', async () => {
  const { checkTimeout } = await load('quality-plan.mjs');
  assert.equal(checkTimeout('npm.cmd test'), 600_000);
  assert.equal(checkTimeout('node --test tests/a.test.cjs'), 180_000);
  assert.equal(checkTimeout('node --test --test-isolation=none tests/a.test.cjs tests/b.test.cjs'), 360_000);
  assert.equal(checkTimeout('node --test ' + 'tests/a.test.cjs '.repeat(7)), 900_000);
});
