import { randomUUID } from 'node:crypto';

const key = 'software';
const maxItems = 100;
const limits = { name: 80, summary: 280, uses: 400 };
// Estado de cada herramienta en tu biblioteca. Las fichas antiguas sin estado se muestran como «Por probar».
export const softwareStatuses = ['por-probar', 'la-uso', 'descartada'];
export const initialSoftware = [{
  id: 'google-vids',
  name: 'Google Vids',
  url: 'https://workspace.google.com/products/vids/',
  summary: 'Herramienta de Google Workspace para crear vídeos con ayuda de plantillas y colaboración en equipo.',
  uses: 'Crear y editar vídeos\nGrabar pantalla o voz\nColaborar en equipo',
}];

export class SoftwareError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function clean(value, field, label) {
  if (typeof value !== 'string') throw new SoftwareError(`Completa ${label}.`);
  const text = value.replace(/\r\n/g, '\n').trim();
  if (!text) throw new SoftwareError(`Completa ${label}.`);
  if (text.length > limits[field]) throw new SoftwareError(`${label[0].toUpperCase()}${label.slice(1)} admite hasta ${limits[field]} caracteres.`);
  return text;
}

export function validateTool(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new SoftwareError('Revisa los datos de la herramienta.');
  const name = clean(input.name, 'name', 'el nombre');
  const summary = clean(input.summary, 'summary', 'el resumen');
  const uses = clean(input.uses, 'uses', 'los usos principales');
  if (typeof input.url !== 'string' || !input.url.trim()) throw new SoftwareError('Completa el enlace.');
  const url = URL.parse(input.url.trim());
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || input.url.length > 1500) {
    throw new SoftwareError('Introduce un enlace completo que empiece por https:// o http://.');
  }
  const status = input.status === undefined || input.status === '' ? 'por-probar' : input.status;
  if (!softwareStatuses.includes(status)) throw new SoftwareError('Elige un estado válido para la herramienta.');
  if (input.category !== undefined && typeof input.category !== 'string') throw new SoftwareError('Revisa la categoría.');
  const category = String(input.category || '').replace(/\s+/g, ' ').trim();
  if (category.length > 40) throw new SoftwareError('La categoría admite hasta 40 caracteres.');
  return { name, url: url.href, summary, uses, status, category };
}

// La ficha inicial se siembra una sola vez; la marca "seeded" evita que vuelva si se borra o se reinicia el panel.
export function createSoftware(store) {
  function seeded() {
    const current = store.operation(key);
    if (current?.seeded) return current;
    const items = [...(current?.items || [])];
    for (const tool of initialSoftware) if (!items.some(item => item.id === tool.id)) items.push(tool);
    const next = { seeded: true, items };
    store.writeOperation(key, next);
    return next;
  }
  return {
    list: () => (store.operation(key)?.seeded ? store.operation(key) : store.transaction(seeded)).items,
    add(input) {
      const tool = validateTool(input);
      return store.transaction(() => {
        const current = seeded();
        if (current.items.length >= maxItems) throw new SoftwareError(`Puedes guardar hasta ${maxItems} herramientas.`);
        const item = { id: `software-${randomUUID()}`, ...tool };
        store.writeOperation(key, { ...current, items: [...current.items, item] });
        return item;
      });
    },
    update(id, input) {
      const tool = validateTool(input);
      return store.transaction(() => {
        const current = seeded();
        const index = current.items.findIndex(item => item.id === id);
        if (index < 0) throw new SoftwareError('Esa ficha ya no existe. Recarga la sección.', 404);
        const item = { ...current.items[index], ...tool };
        const items = [...current.items];
        items[index] = item;
        store.writeOperation(key, { ...current, items });
        return item;
      });
    },
    // Al borrar se conserva la marca "seeded": Google Vids no vuelve a sembrarse.
    remove(id) {
      return store.transaction(() => {
        const current = seeded();
        if (!current.items.some(item => item.id === id)) throw new SoftwareError('Esa ficha ya no existe. Recarga la sección.', 404);
        store.writeOperation(key, { ...current, items: current.items.filter(item => item.id !== id) });
      });
    },
  };
}
