import { randomUUID } from 'node:crypto';

// Piloto automático de Encargos: cada encargo es un OBJETIVO y el bucle no para hasta cumplirlo.
// Criterio de terminado comprobable: las pruebas que LA TERRAZA ejecuta fuera del sandbox pasan y la revisión
// independiente no deja pendientes; entonces se sube solo a GitHub. Mientras no se cumpla, otra iteración
// sobre la misma copia con el historial de intentos (relevo estructurado). Si dos iteraciones seguidas acaban
// igual, cambia de motor; si sigue sin avanzar, o el agente pide una decisión, hace UNA pregunta.
// Nunca despliega en Hostinger: eso sigue necesitando la confirmación del propietario.
const key = 'autopilot-v1';
export const maxRounds = 10;
const transientUpload = /trabajo local pendiente|ocupad|en curso|se interrumpió|ECONN|ETIMEDOUT|timeout|tiempo de espera|red\b|conexión/i;
const questionLine = /^\s*PREGUNTA\s*:\s*/i;
const engineLimit = /límite de uso|sin crédito|rate.?limit|usage limit/i;
// Un reinicio del panel a mitad de trabajo tampoco cuenta como intento: se retoma desde la copia conservada.
const interruption = /se interrumpió|pudo llegar al ejecutor/i;

const impossibleLine = /^\s*IMPOSIBLE\s*:\s*/i;
const rootOf = (data, taskId) => data.tasks[taskId]?.root || taskId;
// Una respuesta del propietario continúa el mismo objetivo: su raíz es la del encargo que continúa.
const rootFor = (data, task) => data.tasks[task.id]?.root || (task.continuar ? rootOf(data, task.continuar) : task.id);
const normalize = text => String(text).toLowerCase().replace(/[\d\s«»"'.,:;()·-]+/g, ' ').trim();
// Firma del estado de una iteración: si se repite, el bucle no está avanzando.
export const signature = ({ delivery, error }) => JSON.stringify([
  [...(delivery?.draft?.pendientes || [])].map(normalize).sort(),
  (delivery?.checks || []).filter(check => !check.passed).map(check => check.command).sort(),
  normalize(error || '')]);
const roundOf = (data, taskId) => data.tasks[taskId]?.round || 0;

export function adjustmentNote({ delivery, error, round, goal }) {
  const failed = (delivery?.checks || []).filter(check => !check.passed).map(check => '- ' + check.command);
  const pending = (delivery?.draft?.pendientes || []).map(item => '- ' + item);
  const history = (goal?.log || []).slice(-5).map(entry => `- Iteración ${entry.round} (${entry.engine || 'motor'}): ` +
    ([...entry.pendientes, ...entry.fallos.map(command => 'falló ' + command), entry.error].filter(Boolean).join(' · ').slice(0, 400) || 'sin pendientes'));
  return [
    `Iteración ${round} de ${maxRounds} hacia el objetivo. No pares hasta cumplirlo.`,
    goal?.objetivo && 'OBJETIVO\n' + goal.objetivo.slice(0, 1500),
    'Terminado significa: las pruebas que LA TERRAZA ejecuta fuera de tu sandbox pasan y la revisión independiente no deja pendientes. Entonces se sube solo a GitHub.',
    history.length && 'Intentos anteriores (no repitas lo que no funcionó; si un punto se repite, ataca su causa de otra forma):\n' + history.join('\n'),
    error && 'Motivo por el que no se pudo subir: ' + error,
    pending.length && 'Pendientes que dejaste:\n' + pending.join('\n'),
    failed.length && 'Pruebas que no pasaron:\n' + failed.join('\n'),
    'Resuelve todo lo técnico tú mismo: código, pruebas y comprobaciones. Si una prueba no puede ejecutarse en tu entorno, sustitúyela por otra equivalente que sí puedas ejecutar y explícalo en las comprobaciones.',
    'No dejes notas informativas ni recordatorios como pendientes. Solo si algo necesita de verdad una decisión del propietario, escribe en pendientes UNA línea que empiece por «PREGUNTA:» con la pregunta concreta y las opciones. Si el objetivo es imposible tal como está pedido, escribe una línea «IMPOSIBLE:» con el motivo.',
  ].filter(Boolean).join('\n\n').slice(0, 7000);
}

export function createAutopilot({ store, readDelivery, automatic, runner, adjust, now = () => Date.now() }) {
  const read = () => ({ tasks: {}, questions: {}, uploads: {}, resumed: {}, goals: {}, ...(store.operation(key) || {}) });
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

    // 2) El agente pidió una decisión con «PREGUNTA:» o declara el objetivo imposible.
    const questions = (delivery?.draft?.pendientes || []).filter(item => questionLine.test(item)).map(item => item.replace(questionLine, ''));
    if (questions.length) return ask(task, questions.join('\n'));
    const impossible = (delivery?.draft?.pendientes || []).filter(item => impossibleLine.test(item)).map(item => item.replace(impossibleLine, ''));
    if (impossible.length) return ask(task, `El agente dice que el objetivo no se puede cumplir así: ${impossible.join(' · ')} ¿Lo cambio, lo reduzco o lo descarto?`);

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
    const root = rootFor(data, task);
    const engine = delivery?.provider || batch.engine;
    // Registro del objetivo: qué quedó en cada iteración. Es el relevo que lee la siguiente.
    let goal = data.goals[root] || { objetivo: rootTask(root)?.encargo || task.encargo, log: [], stalls: 0 };
    if (!limited && !goal.log.some(entry => entry.task === task.id)) {
      const firma = signature({ delivery, error });
      const stalls = goal.log.at(-1)?.firma === firma ? (goal.stalls || 0) + 1 : 0;
      goal = { ...goal, stalls, log: [...goal.log, { task: task.id, round: Math.max(round - 1, 0), engine, firma, at: new Date(now()).toISOString(),
        pendientes: (delivery?.draft?.pendientes || []).slice(0, 6), fallos: (delivery?.checks || []).filter(check => !check.passed).map(check => check.command).slice(0, 6),
        error: error.slice(0, 300) }].slice(-12) };
      save(d => { d.goals = { ...d.goals, [root]: goal }; });
    }
    const reasons = () => [error, ...(delivery?.draft?.pendientes || [])].filter(Boolean).slice(0, 4).join(' · ');
    // Sin avance con los dos motores (dos iteraciones iguales tras cambiar de motor): pregunta con el historial.
    if (goal.stalls >= 2) return ask(task, `He hecho ${goal.log.length} iteraciones y las últimas acaban igual, también con el otro motor: ${reasons()} ` +
      'Dime cómo seguir (por ejemplo: «quita esa parte», «hazlo de otra forma: …», «súbelo tal cual» o «descártalo»).');
    if (!delivery?.implementation?.base || round > maxRounds) {
      return ask(task, `${round > maxRounds ? `He agotado las ${maxRounds} iteraciones del objetivo y` : 'Este encargo'} no se puede terminar solo: ${reasons() || 'no hay una entrega que continuar.'} ` +
        'Dime cómo seguir (por ejemplo: «hazlo con Claude», «quita esa parte», «súbelo tal cual» o «descártalo»).');
    }
    // Atascado una vez: la siguiente iteración la hace el otro motor.
    const avoid = engineLimit.test(error) && /claude/i.test(error) ? 'claude-local' : goal.stalls === 1 && !limited ? engine : undefined;
    const id = randomUUID();
    const newTask = 'auto-' + id;
    save(d => { d.tasks[newTask] = { root, round, from: task.id, at: new Date(now()).toISOString() }; });
    try {
      await adjust({ key: deliveryKey, id, taskId: newTask, contexto: adjustmentNote({ delivery, error: limited ? '' : error, round: Math.max(round, 1), goal }),
        automatic: true, ...(avoid ? { avoid } : {}) });
    } catch (failure) {
      save(d => { delete d.tasks[newTask]; });
      if (failure.status !== 409) return ask(task, `No he podido preparar el ajuste automático: ${failure.message} ¿Cómo sigo?`);
    }
  }

  function rootTask(root) {
    for (const batch of store.batches()) for (const task of batch.tasks) if (task.id === root) return task;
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
          if (read().resumeWait?.[batch.id]?.until > now()) continue;
          try {
            await runner.resume(batch.id);
            save(d => {
              d.resumed[batch.id] = new Date(now()).toISOString();
              if (d.resumeWait) delete d.resumeWait[batch.id];
            });
          } catch (error) {
            // Una publicación en curso o un proveedor desconectado impiden empezar.
            // No consumen el único intento de reanudación del lote.
            if (error.status === 409) continue;
            save(d => {
              d.resumeWait ??= {};
              d.resumeWait[batch.id] = { until: now() + 60000,
                message: error.status ? error.message : 'No se ha podido retomar el lote.' };
              if (error.status !== 503) d.resumed[batch.id] = new Date(now()).toISOString();
            });
          }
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
    status: () => { const data = read(); return { since: data.since, tasks: data.tasks, questions: data.questions, maxRounds,
      resumed: data.resumed, resumeWait: data.resumeWait || {},
      goals: Object.fromEntries(Object.entries(data.goals || {}).map(([root, goal]) => [root, { iterations: goal.log.length, stalls: goal.stalls || 0,
        pending: goal.log.at(-1)?.pendientes?.length || 0 }])) }; },
    // La respuesta del propietario cierra la pregunta y empieza un ajuste con sus palabras (ronda nueva).
    answered(taskId) { save(d => {
      delete d.questions[taskId];
      const root = rootOf(d, taskId);
      if (d.goals?.[root]) d.goals[root].stalls = 0; // tu respuesta da otra dirección: el contador de atascos empieza de nuevo
    }); },
    wait: () => pumping,
  };
}
