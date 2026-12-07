import { randomUUID } from 'node:crypto';

// Piloto automático de Encargos: un encargo nunca se queda parado sin decir por qué.
// O sigue solo (reintenta la subida, retoma la cola, pide al agente que corrija) o hace UNA pregunta al propietario.
// Nunca despliega en Hostinger: eso sigue necesitando la confirmación del propietario.
const key = 'autopilot-v1';
export const maxRounds = 2;
const transientUpload = /trabajo local pendiente|ocupad|en curso|se interrumpió|ECONN|ETIMEDOUT|timeout|tiempo de espera|red\b|conexión/i;
const questionLine = /^\s*PREGUNTA\s*:\s*/i;
const engineLimit = /límite de uso|sin crédito|rate.?limit|usage limit/i;
// Un reinicio del panel a mitad de trabajo tampoco cuenta como intento: se retoma desde la copia conservada.
const interruption = /se interrumpió|pudo llegar al ejecutor/i;

const rootOf = (data, taskId) => data.tasks[taskId]?.root || taskId;
const roundOf = (data, taskId) => data.tasks[taskId]?.round || 0;

export function adjustmentNote({ delivery, error, round }) {
  const failed = (delivery?.checks || []).filter(check => !check.passed).map(check => '- ' + check.command);
  const pending = (delivery?.draft?.pendientes || []).map(item => '- ' + item);
  return [
    `Ajuste automático ${round} de ${maxRounds}. Termina este encargo para que pueda subirse a GitHub sin intervención.`,
    error && 'Motivo por el que no se pudo subir: ' + error,
    pending.length && 'Pendientes que dejaste:\n' + pending.join('\n'),
    failed.length && 'Pruebas que no pasaron:\n' + failed.join('\n'),
    'Resuelve todo lo técnico tú mismo: código, pruebas y comprobaciones. Si una prueba no puede ejecutarse en tu entorno, sustitúyela por otra equivalente que sí puedas ejecutar y explícalo en las comprobaciones.',
    'No dejes notas informativas ni recordatorios como pendientes. Solo si algo necesita de verdad una decisión del propietario, escribe en pendientes UNA línea que empiece por «PREGUNTA:» con la pregunta concreta y las opciones.',
  ].filter(Boolean).join('\n\n').slice(0, 7000);
}

export function createAutopilot({ store, readDelivery, automatic, runner, adjust, now = () => Date.now() }) {
  const read = () => ({ tasks: {}, questions: {}, uploads: {}, resumed: {}, ...(store.operation(key) || {}) });
  const save = change => store.transaction(() => { const data = read(); change(data); store.writeOperation(key, data); return data; });
  // Solo encargos recientes: lo anterior a la activación (menos 12 h) ya se cerró a mano.
  if (!store.operation(key)) store.writeOperation(key, { since: new Date(now() - 12 * 3600_000).toISOString() });
  const recent = batch => !read().since || (batch.finishedAt || batch.queuedAt || batch.startedAt || '') >= read().since;
  let pumping;

  function settled(batch, taskId) {
    const job = batch.jobs?.[taskId];
    if (/^[a-f0-9]{40}$/.test(job?.externalCompletion?.revision || '')) return true;
    const deliveryKey = 'implementacion/' + taskId;
    if (store.board().pushes?.[deliveryKey]?.integratedRevision) return true;
    return store.board().reviews?.[deliveryKey]?.decision === 'descartada';
  }

  async function handle(batch, task, continued) {
    if (continued.has(task.id) || settled(batch, task.id)) return;
    const data = read();
    if (data.questions[task.id]) return; // ya espera la respuesta del propietario
    const deliveryKey = 'implementacion/' + task.id;
    const review = store.board().reviews?.[deliveryKey];
    if (review?.decision === 'cambios') return; // ya hay un ajuste en camino
    const attempt = automatic?.status()?.[task.id];
    if (['waiting', 'uploading'].includes(attempt?.state)) return;
    const delivery = await readDelivery(deliveryKey);
    if (delivery?.implementation?.verified && !attempt) return; // la subida automática lo recogerá
    if (attempt?.state === 'published' || attempt?.state === 'undone') return;

    // 1) Subida bloqueada por algo pasajero: se reintenta sola cada pocos minutos.
    if (delivery?.implementation?.verified && attempt?.state === 'failed' && transientUpload.test(attempt.message || '')) {
      const last = data.uploads[task.id];
      if (last && now() - last.at < 3 * 60_000) return;
      if ((last?.count || 0) >= 40) return ask(task, `La subida a GitHub lleva mucho tiempo bloqueada: ${attempt.message} ¿Qué hago?`);
      save(d => { d.uploads[task.id] = { at: now(), count: (last?.count || 0) + 1 }; });
      try { automatic.retry(task.id); } catch {}
      return;
    }

    // 2) El agente pidió una decisión con «PREGUNTA:».
    const questions = (delivery?.draft?.pendientes || []).filter(item => questionLine.test(item)).map(item => item.replace(questionLine, ''));
    if (questions.length) return ask(task, questions.join('\n'));

    // 3) Ajuste automático, hasta dos rondas; después, una pregunta.
    const error = batch.jobs?.[task.id]?.error || delivery?.error || attempt?.message || batch.error || '';
    // Un motor sin cuota no es un fallo del encargo: se reintenta (con el otro motor si puede) sin gastar ronda.
    const limited = engineLimit.test(error) || interruption.test(error);
    if (limited) {
      const wait = data.waits?.[rootOf(data, task.id)];
      if (wait && now() - wait.at < 20 * 60_000) return;
      if ((wait?.count || 0) >= 36) return ask(task, `Los motores llevan horas sin cuota: ${error} ¿Lo dejo en espera o lo descarto?`);
      save(d => { d.waits = { ...d.waits, [rootOf(d, task.id)]: { at: now(), count: (wait?.count || 0) + 1 } }; });
    }
    const round = roundOf(data, task.id) + (limited ? 0 : 1);
    if (!delivery?.implementation?.base || round > maxRounds) {
      const reasons = [error, ...(delivery?.draft?.pendientes || [])].filter(Boolean).slice(0, 4).join(' · ');
      return ask(task, `${round > maxRounds ? `Lo he intentado ${maxRounds} veces y` : 'Este encargo'} no se puede terminar solo: ${reasons || 'no hay una entrega que continuar.'} ` +
        'Dime cómo seguir (por ejemplo: «hazlo con Claude», «quita esa parte», «súbelo tal cual» o «descártalo»).');
    }
    const id = randomUUID();
    const newTask = 'auto-' + id;
    save(d => { d.tasks[newTask] = { root: rootOf(d, task.id), round, from: task.id, at: new Date(now()).toISOString() }; });
    try {
      await adjust({ key: deliveryKey, id, taskId: newTask, contexto: adjustmentNote({ delivery, error: limited ? '' : error, round: Math.max(round, 1) }),
        automatic: true, ...(engineLimit.test(error) && /claude/i.test(error) ? { avoid: 'claude-local' } : {}) });
    } catch (failure) {
      save(d => { delete d.tasks[newTask]; });
      if (failure.status !== 409) return ask(task, `No he podido preparar el ajuste automático: ${failure.message} ¿Cómo sigo?`);
    }
  }

  function ask(task, text) {
    save(d => { d.questions[task.id] = { text: text.slice(0, 1500), at: new Date(now()).toISOString() }; });
  }

  async function pump() {
    if (pumping) return pumping;
    pumping = (async () => {
      const all = store.batches().filter(batch => batch.mode === 'implementacion' && !batch.cancelled);
      const continued = new Set(all.flatMap(batch => batch.tasks.map(task => task.continuar)).filter(Boolean));
      const batches = all.filter(recent);
      for (const batch of batches) {
        // Una cola interrumpida (reinicio, corte) se retoma sola una vez por lote.
        if (batch.state === 'paused' && !read().resumed[batch.id] && !all.some(item => item.state === 'running')) {
          save(d => { d.resumed[batch.id] = new Date(now()).toISOString(); });
          try { await runner.resume(batch.id); } catch {}
          continue;
        }
        if (batch.state !== 'finished') continue;
        for (const task of batch.tasks) await handle(batch, task, continued);
      }
    })().finally(() => { pumping = undefined; });
    return pumping;
  }

  return {
    pump,
    status: () => { const data = read(); return { tasks: data.tasks, questions: data.questions, maxRounds }; },
    // La respuesta del propietario cierra la pregunta y empieza un ajuste con sus palabras (ronda nueva).
    answered(taskId) { save(d => { delete d.questions[taskId]; }); },
    wait: () => pumping,
  };
}
