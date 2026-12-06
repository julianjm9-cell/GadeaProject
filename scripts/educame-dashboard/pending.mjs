import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const blocks = ['B0 · Estado y operación', 'B1 · Herramientas y memoria', 'B2 · Medición y errores', 'B3 · Juegos y contenido', 'B4 · Marketing', 'B5 · Automatización', 'B6 · Nuevas apps', 'Ideas'];
export const kinds = { linea: 'Línea de trabajo', agente: 'Agente', rutina: 'Automatización', conector: 'Conector o plugin', skill: 'Skill', tarea: 'Tarea o decisión', idea: 'Idea' };
export const owners = { propietario: 'Tú', codex: 'Codex', claude: 'Claude', agentes: 'Agentes de la cola', '': 'Sin asignar' };
export const priorities = { alta: 'Alta', media: 'Media', baja: 'Baja', '': 'Sin prioridad' };
const statuses = ['pending', 'later', 'done'];

const assignments = [0,1,1,1,5,3,3,3,3,3,3,4,4,4,4,4,2,2,1,5,0,6,6,1,1];
const report = new URL('../../docs/FASE2-INVENTARIO-Y-HERRAMIENTAS-2026-12-06.md', import.meta.url);
export const pendingGuide = readFileSync(report, 'utf8');
export const initialPending = pendingGuide.split(/\r?\n/).filter(line => /^\| F2-\d\d \|/.test(line)).map((line, index) => {
  const [, id, title, detail] = line.split('|').map(s => s.trim());
  return { id: id.toLowerCase(), title, detail, block: blocks[assignments[index]], status: 'pending', kind: 'linea', owner: '', priority: '', revision: 1 };
});

// Agentes, automatizaciones, conectores y tareas propuestas por Claude (docs/fase2-informe.md y sesión del 4-6/12).
// Se añaden una sola vez a una lista ya sembrada, sin tocar lo que el propietario haya editado.
const B = Object.fromEntries(blocks.map((name, index) => [index, name]));
export const claudeExtras = [
  ['cl-agente-qa', 'Agente QA de juegos', 'Recorre un pack de juegos con datos ficticios: entrada, acierto, error, teclado, final y recuperación, en escritorio y móvil (Chromium y WebKit). Deja informe con capturas y una prueba de regresión. La skill qa-juegos ya existe; falta el perfil en la cola y el primer ensayo real.', 3, 'agente', 'claude', 'alta', 'pending'],
  ['cl-agente-auditor', 'Agente auditor semanal de apps', 'Una app distinta cada semana: rutas, accesibilidad, rendimiento, textos y progreso guardado. No implementa: abre encargos priorizados con criterio de aceptación para que los apruebes.', 5, 'agente', 'claude', 'media', 'pending'],
  ['cl-agente-campanas', 'Agente de campañas por app', 'Marketing + Copiador: piezas, textos, destinos y calendario por app con enlaces UTM. Postiz solo programa lo que apruebes. Usa la skill campana-app.', 4, 'agente', 'codex', 'media', 'pending'],
  ['cl-agente-revisor', 'Revisor cruzado de entregas', 'Cada entrega de Codex la revisa Claude y al revés antes de integrar. Devuelve visto bueno o lista de cambios en el relevo.', 0, 'agente', 'agentes', 'media', 'pending'],
  ['cl-agente-guardian', 'Guardián de producción', 'Comprueba a diario la salud del VPS, copias, certificados y que Hostinger coincide con main verificado. Avisa en la cabecera y en la bitácora; nunca despliega. Usa el conector de Hostinger en solo lectura.', 0, 'agente', 'claude', 'media', 'pending'],
  ['cl-agente-video', 'Editor de vídeo con agente', 'Hecho: Vídeo → Editor de vídeo · agente. Subes un vídeo en bruto, escribes qué quieres y Claude o Codex prepara el plan; ffmpeg lo monta (silencios, vertical, duración, volumen, velocidad).', 4, 'agente', 'claude', '', 'done'],
  ['cl-agente-plantilla', 'Botón «Añadir agente» con plantilla', 'En Agentes: crear el perfil y su skill desde una plantilla (misión, archivos que puede tocar, pruebas y entrega), en vez de configurarlo a mano.', 1, 'agente', 'codex', 'baja', 'later'],
  ['cl-rutina-nocturna', 'Pruebas nocturnas en GitHub', 'Hecho: el CI se ejecuta cada noche aunque nadie suba cambios. Solo informa; no corrige ni despliega.', 5, 'rutina', 'claude', '', 'done'],
  ['cl-rutina-pr', 'Revisión automática de cada subida', 'Rutina de Claude en la nube o @codex en GitHub que revisa cada cambio del otro agente. No fusiona por su cuenta. Requiere la app de Claude en GitHub.', 5, 'rutina', 'claude', 'media', 'pending'],
  ['cl-rutina-nube', 'Rutinas con el PC apagado', 'Auditoría semanal y guardián diario en rutinas de Claude en la nube; lo que necesita tus archivos locales sigue en la cola de LA TERRAZA. Decide si las activas.', 5, 'rutina', 'propietario', 'media', 'pending'],
  ['cl-rutina-campana', 'Propuesta semanal de campaña', 'Cada semana la cola prepara borradores y calendario de una app para que los apruebes. No programa nada sin tu sí.', 4, 'rutina', 'agentes', 'baja', 'later'],
  ['cl-skills', 'Skills compartidas Codex y Claude', 'Hecho: 8 skills en .agents/skills (contexto-app, adaptar-app, qa-juegos, ux-paridad, campana-app, cierre-entrega, editor-video, educame-terraza). npm run skills las copia a Claude. Falta estrenarlas desde un encargo real.', 1, 'skill', 'claude', '', 'done'],
  ['cl-plugins', 'Plugins de Claude del proyecto', 'Hecho: Playwright, GitHub, diseño frontend, Postiz, seguridad, Context7 y commits. Guía en docs/conectores.md.', 1, 'conector', 'claude', '', 'done'],
  ['cl-github-token', 'Conectar el plugin de GitHub', 'Termina «gh auth login» en un terminal (GitHub.com → HTTPS → navegador) y avísame: guardo el token y compruebo que el plugin conecta.', 1, 'conector', 'propietario', 'media', 'pending'],
  ['cl-context7', 'Autorizar Context7', 'Documentación actual de librerías para los agentes. Se autoriza una vez con /mcp en Claude Code.', 1, 'conector', 'propietario', 'baja', 'pending'],
  ['cl-postiz-mcp', 'Postiz para los agentes', 'Tras actualizar Postiz (Codex, con tu confirmación) crear la clave de API para el plugin postiz, empezando en borradores.', 4, 'conector', 'codex', 'alta', 'pending'],
  ['cl-playwright-codex', 'Navegador Playwright también para Codex', 'Añadir el servidor Playwright a ~/.codex/config.toml (ver docs/conectores.md) para que Codex pueda probar la interfaz como Claude.', 1, 'conector', 'codex', 'media', 'pending'],
  ['cl-sentry', 'Errores reales de producción (Sentry)', 'Decidir si compensa: requiere cuenta de Sentry y su SDK en el backend. Daría a los agentes los errores reales de las apps.', 2, 'conector', 'propietario', 'baja', 'later'],
  ['cl-search-console', 'Datos de Search Console', 'Conectar Search Console (solo lectura) para medir SEO de las landings. Necesita tu cuenta de Google.', 2, 'conector', 'propietario', 'media', 'pending'],
  ['cl-redes-dev', 'Crear las apps de desarrollador de redes', 'Meta (Instagram y Facebook), TikTok y YouTube. Guía paso a paso en docs/redes-por-app.md; la URL de retorno ya funciona en educame.tech. Meta tarda más en aprobar: empieza por ahí.', 4, 'tarea', 'propietario', 'alta', 'pending'],
  ['cl-openai-subtitulos', 'Clave de OpenAI para subtítulos', 'Opcional: con ella el editor de vídeo añade subtítulos automáticos. Se guarda en Conexiones.', 4, 'conector', 'propietario', 'baja', 'later'],
  ['cl-runway', 'Credenciales de Runway', 'Para generar clips con IA desde Vídeo. Sin ellas la función queda visible pero sin uso.', 4, 'conector', 'propietario', 'baja', 'later'],
  ['cl-primera-app', 'Elegir la app piloto', 'Qué app va primero para la auditoría, el pack de juegos y la primera campaña. Recomendación: Profesor Particular.', 0, 'tarea', 'propietario', 'alta', 'pending'],
  ['cl-vids-texto', 'Revisar la ficha de Google Vids', 'En Software interesante: el texto lo redactó Claude. Corrígelo con Editar si no te convence.', 1, 'tarea', 'propietario', 'baja', 'pending'],
  ['cl-codex-sandbox', 'Codex no puede abrir navegadores en sus copias', 'Los encargos de Codex fallan al comprobar en navegador (spawn EPERM) y al escribir FETCH_HEAD. Revisar los permisos del sandbox de las copias aisladas.', 0, 'linea', 'codex', 'alta', 'pending'],
  ['cl-memoria-webkit', 'Prueba intermitente de Memoria en WebKit', 'Falla a veces con el equipo cargado y pasa sola. Hacerla estable para que no bloquee entregas.', 2, 'linea', 'codex', 'media', 'pending'],
].map(([id, title, detail, block, kind, owner, priority, status]) => ({ id, title, detail, block: B[block], kind, owner, priority, status, revision: 1 }));
const extrasVersion = 'claude-2026-12-06';

export class PendingError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
function fields(input) {
  const result = {};
  for (const [field, max] of [['title', 160], ['detail', 6000]]) {
    if (typeof input?.[field] !== 'string' || input[field].trim().length > max || (field === 'title' && !input[field].trim())) throw new PendingError('Revisa el título y el detalle.');
    result[field] = input[field].trim();
  }
  if (!blocks.includes(input.block) || !statuses.includes(input.status)) throw new PendingError('Selecciona un bloque y un estado válidos.');
  const kind = input.kind ?? 'idea', owner = input.owner ?? '', priority = input.priority ?? '';
  if (!Object.hasOwn(kinds, kind) || !Object.hasOwn(owners, owner) || !Object.hasOwn(priorities, priority)) throw new PendingError('Revisa el tipo, el responsable y la prioridad.');
  return { ...result, block: input.block, status: input.status, kind, owner, priority };
}
// Las listas antiguas no tenían tipo, responsable ni prioridad: se completan al leer, sin reescribirlas.
const normalize = item => ({ kind: /^f2-\d\d$/.test(item.id) ? 'linea' : 'idea', owner: '', priority: '', ...item });

export function createPending(store) {
  function current() {
    let data = store.operation('pending-library'), changed = false;
    if (!data?.seeded) { data = { seeded: true, items: initialPending }; changed = true; }
    if (!data.extras?.includes(extrasVersion)) {
      const known = new Set(data.items.map(item => item.id));
      data = { ...data, extras: [...(data.extras || []), extrasVersion], items: [...data.items, ...claudeExtras.filter(item => !known.has(item.id))] };
      changed = true;
    }
    if (changed) store.writeOperation('pending-library', data);
    return data;
  }
  return {
    list: () => store.transaction(() => current().items.map(normalize)),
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
