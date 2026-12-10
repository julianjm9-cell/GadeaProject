// Stable task IDs connect the original request to every adjustment, across restarts.
export function taskLineage(batches = []) {
  const tasks = new Map(), children = new Map();
  for (const batch of batches) for (const task of batch.tasks || []) {
    tasks.set(task.id, { task, batch, job: batch.jobs?.[task.id] });
    if (task.continuar) {
      const ids = children.get(task.continuar) || new Set();
      ids.add(task.id);
      children.set(task.continuar, ids);
    }
  }
  function leaves(id, seen = new Set()) {
    if (seen.has(id)) return [];
    const next = new Set([...seen, id]);
    const descendants = [...(children.get(id) || [])];
    return descendants.length ? descendants.flatMap(child => leaves(child, next)) : [id];
  }
  function ancestors(id) {
    const ids = [], seen = new Set();
    while (id && !seen.has(id)) {
      ids.push(id); seen.add(id); id = tasks.get(id)?.task.continuar;
    }
    return ids;
  }
  return { tasks, children, leaves, ancestors };
}

export function taskReceipt(id, lineage, board) {
  const { batch, job } = lineage.tasks.get(id) || {};
  const push = board.pushes?.['implementacion/' + id];
  const external = job?.externalCompletion;
  if (/^[a-f0-9]{40}$/.test(push?.integratedRevision || '')) return {
    taskId: id, revision: push.integratedRevision, undoneRevision: push.undoneRevision,
  };
  if (/^[a-f0-9]{40}$/.test(external?.revision || '') && typeof external.summary === 'string') return {
    taskId: id, ...external,
  };
  if (batch?.cancelled || board.reviews?.['implementacion/' + id]?.decision === 'descartada') return { taskId: id, cancelled: true };
  return null;
}
