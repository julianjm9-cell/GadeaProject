const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtemp, rm, readFile } = require('node:fs/promises');
const { createReadStream } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

test('el editor valida el plan del agente y calcula los tramos sin silencios', async () => {
  const m = await import('../scripts/educame-dashboard/video-editor.mjs');
  const plan = m.parsePlan('Aquí tienes: {"formato":"vertical-fondo","duracionMaxima":60,"velocidad":9,"subtitulos":true,"rm":"-rf","resumen":"Reel"}');
  assert.equal(plan.options.formato, 'vertical-fondo');
  assert.equal(plan.options.duracionMaxima, 60);
  assert.equal(plan.options.velocidad, 2, 'la velocidad se limita a 2×');
  assert.equal(plan.options.rm, undefined, 'las claves desconocidas no llegan a ffmpeg');
  assert.equal(plan.resumen, 'Reel');
  assert.throws(() => m.parsePlan('sin json'), /plan de edición/);
  assert.equal(m.normalizeOptions({ formato: '; del' }).formato, 'original');

  const log = 'silence_start: 1.5\nsilence_end: 3.5 | silence_duration: 2\nsilence_start: 7.8\n';
  const silences = m.parseSilences(log);
  assert.deepEqual(silences, [{ start: 1.5, end: 3.5 }, { start: 7.8, end: Infinity }]);
  assert.deepEqual(m.keepSegments({ duration: 9, silences }), [{ start: 0, end: 1.65 }, { start: 3.35, end: 7.95 }]);
  assert.deepEqual(m.keepSegments({ duration: 9, silences: [], inicio: 2, fin: 5 }), [{ start: 2, end: 5 }]);
  assert.equal(m.parseDuration('  Duration: 00:01:02.50, start'), 62.5);

  const args = m.renderArgs({ input: 'in.mp4', output: 'out.mp4', options: m.normalizeOptions({ formato: 'vertical', duracionMaxima: 30 }),
    segments: [{ start: 0, end: 1 }, { start: 2, end: 3 }] });
  const graph = args[args.indexOf('-filter_complex') + 1];
  assert.match(graph, /between\(t,0,1\)\+between\(t,2,3\)/);
  assert.match(graph, /crop=1080:1920/);
  assert.match(graph, /loudnorm/);
  assert.equal(args[args.indexOf('-t') + 1], '30');
});

const ffmpeg = process.platform === 'win32' ? null : 'ffmpeg';

test('el editor sube, quita el silencio y entrega un vídeo vertical con ffmpeg real', async t => {
  const m = await import('../scripts/educame-dashboard/video-editor.mjs');
  const binary = m.findFfmpeg() || ffmpeg;
  if (!binary || spawnSync(binary, ['-version']).status !== 0) return t.skip('ffmpeg no está instalado en este equipo');
  const folder = await mkdtemp(join(tmpdir(), 'video-editor-'));
  try {
    const source = join(folder, 'bruto.mp4');
    // 2 s de tono, 3 s de silencio y 2 s de tono: el resultado debe durar unos 4 s.
    const made = spawnSync(binary, ['-y', '-hide_banner', '-f', 'lavfi', '-i', 'testsrc=size=640x360:rate=25:duration=7',
      '-f', 'lavfi', '-i', "aevalsrc='if(between(t,2,5),0,0.5*sin(2*PI*440*t))':s=44100:d=7",
      '-shortest', '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', source]);
    assert.equal(made.status, 0, 'se genera el vídeo de prueba');
    const plans = [];
    const editor = m.createVideoEditor({ directory: folder, ffmpeg: () => binary,
      plan: async prompt => { plans.push(prompt); return '{"quitarSilencios":true,"formato":"vertical","resumen":"Reel sin pausas"}'; } });
    const request = createReadStream(source);
    request.headers = {};
    const uploaded = await editor.upload(request, 'bruto.mp4');
    assert.equal(uploaded.state, 'subido');
    await editor.edit({ id: uploaded.id, instruction: 'quita los silencios y ponlo en vertical' });
    let job;
    for (let i = 0; i < 120; i++) {
      job = (await editor.list()).jobs.find(item => item.id === uploaded.id);
      if (['listo', 'error'].includes(job.state)) break;
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    assert.equal(job.state, 'listo', job.message);
    assert.equal(job.resumen, 'Reel sin pausas');
    assert.match(plans[0], /quita los silencios/);
    assert.ok(job.outputDuration > 3 && job.outputDuration < 5.5, 'dura unos 4 s: ' + job.outputDuration);
    const probe = spawnSync(binary, ['-hide_banner', '-i', join(folder, 'video-editor', uploaded.id, 'editado.mp4')], { encoding: 'utf8' });
    assert.match(probe.stderr, /1080x1920/);
    await assert.rejects(editor.edit({ id: 'no-existe' }), /Súbelo de nuevo/);

    // Un reinicio conserva el trabajo terminado.
    const again = m.createVideoEditor({ directory: folder, ffmpeg: () => binary });
    assert.equal((await again.list()).jobs[0].state, 'listo');
    assert.equal((await again.remove(uploaded.id)).removed, true);
    assert.equal((await again.list()).jobs.length, 0);
    await assert.rejects(readFile(join(folder, 'video-editor', uploaded.id, 'job.json')));
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
