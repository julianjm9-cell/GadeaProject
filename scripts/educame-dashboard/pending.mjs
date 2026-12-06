import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const blocks = ['B0 · Estado y operación', 'B1 · Herramientas y memoria', 'B2 · Medición y errores', 'B3 · Juegos y contenido', 'B4 · Marketing', 'B5 · Automatización', 'B6 · Nuevas apps', 'Ideas'];
const assignments = [0,1,1,1,5,3,3,3,3,3,3,4,4,4,4,4,2,2,1,5,0,6,6,1,1];
const report = new URL('../../docs/FASE2-INVENTARIO-Y-HERRAMIENTAS-2026-12-06.md', import.meta.url);
export const pendingGuide = readFileSync(report, 'utf8');
export const initialPending = pendingGuide.split(/\r?\n/).filter(line => /^\| F2-\d\d \|/.test(line)).map((line, index) => {
  const [, id, title, detail] = line.split('|').map(s => s.trim());
  return { id: id.toLowerCase(), title, detail, block: blocks[assignments[index]], status: 'pending', revision: 1 };
});
export class PendingError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
function fields(input) {
  const result = {};
  for (const [field, max] of [['title', 160], ['detail', 6000]]) {
    if (typeof input?.[field] !== 'string' || input[field].trim().length > max || (field === 'title' && !input[field].trim())) throw new PendingError('Revisa el título y el detalle.');
    result[field] = input[field].trim();
  }
  if (!blocks.includes(input.block) || !['pending', 'done', 'later'].includes(input.status)) throw new PendingError('Selecciona un bloque y un estado válidos.');
  return { ...result, block: input.block, status: input.status };
}
export function createPending(store) {
  function current() {
    const data = store.operation('pending-library');
    if (data?.seeded) return data;
    const next = { seeded: true, items: initialPending };
    store.writeOperation('pending-library', next);
    return next;
  }
  return {
    list: () => store.transaction(() => current().items),
    save(id, input) {
      const clean = fields(input);
      return store.transaction(() => {
        const data = current();
        const old = id && data.items.find(x => x.id === id);
        if (id && !old) throw new PendingError('Este pendiente ya no existe.', 404);
        if (old && old.revision !== input.revision) throw new PendingError('Otra pestaña ha actualizado este pendiente. Recarga para ver sus cambios.', 409);
        if (!id && data.items.length >= 1000) throw new PendingError('Puedes guardar hasta 1000 pendientes.');
        const item = { id: id || randomUUID(), ...clean, revision: (old?.revision || 0) + 1 };
        store.writeOperation('pending-library', { ...data, items: old ? data.items.map(x => x.id === id ? item : x) : [...data.items, item] });
        return item;
      });
    },
  };
}
