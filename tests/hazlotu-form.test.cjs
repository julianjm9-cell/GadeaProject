const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const read = path => readFileSync(join(__dirname, '..', path), 'utf8');
const original = read('marketing/app_landings_demo/hazlatu.html');
const calendar = read('backend/app/static/hazlotu-v2.html');

test('los logos indican y enlazan con la otra versión de HazloTú', () => {
  assert.match(original, /<a\b[^>]*href="\/hazlo-tu\/v2"[^>]*aria-label="[^"]*versión 2/i);
  assert.match(calendar, /<a\b[^>]*href="\/hazlo-tu"[^>]*aria-label="[^"]*versión original/i);
});

test('el formulario ejecuta el reintento sin duplicar la solicitud y anuncia la recepción', async () => {
  const field = (name, value) => ({ name, value, disabled: false, addEventListener(type, handle) { this[type] = handle; } });
  const date = field('date', '2026-12-08');
  date.setCustomValidity = message => { date.error = message; };
  const time = field('time', '16:00');
  const mode = field('mode', 'phone');
  const contact = field('contact', '');
  const inputs = [date, time, mode, contact];
  const button = {};
  const form = {
    ...field('', ''),
    hidden: true,
    elements: Object.assign([...inputs, button], { date, mode, contact }),
    querySelector: () => button,
    reset() { contact.value = ''; },
  };
  const status = { focus() { this.focused = true; } };
  const label = {};
  const submissions = [];
  runInNewContext(calendar.match(/<script>([\s\S]*?)<\/script>/)[1], {
    document: { getElementById: id => ({ appointment: form, 'appointment-status': status, 'contact-label': label })[id] },
    crypto: { randomUUID },
    FormData: function () { return inputs.filter(input => !input.disabled).map(({ name, value }) => [name, value]); },
    fetch: async (url, options) => {
      assert.equal(url, '/hazlo-tu/citas');
      assert.equal(options.method, 'POST');
      submissions.push(JSON.parse(options.body));
      if (submissions.length === 1) throw new TypeError('offline');
      if (submissions.length === 2) return { ok: false, json: async () => { throw new SyntaxError('HTML response'); } };
      return { ok: true, json: async () => ({ status: 'pending' }) };
    },
    TypeError,
  });
  assert.equal(form.hidden, false);
  date.valueAsDate = new Date('2026-12-12');
  date.change();
  assert.match(date.error, /lunes a viernes/);
  date.valueAsDate = new Date(date.value);
  date.change();
  assert.equal(date.error, '');
  mode.value = 'video';
  mode.change();
  assert.equal(contact.type, 'email');
  assert.equal(label.textContent, 'Correo de contacto');
  contact.value = 'demo@example.invalid';

  const event = { preventDefault() {} };
  await Promise.all([form.submit(event), form.submit(event)]);
  assert.equal(submissions.length, 1);
  assert.equal(form.hidden, false);
  assert.match(status.textContent, /No se pudo conectar/);

  await form.submit(event);
  assert.equal(submissions.length, 2);
  assert.match(status.textContent, /No se pudo enviar la solicitud/);
  assert.equal(form.hidden, false);

  await form.submit(event);
  assert.equal(submissions.length, 3);
  assert.deepEqual(submissions[0], submissions[1]);
  assert.deepEqual(submissions[0], submissions[2]);
  assert.equal(submissions[0].contact, 'demo@example.invalid');
  assert.match(status.textContent, /pendiente de confirmación/);
  assert.equal(form.hidden, true);
  assert.equal(status.focused, true);
});
