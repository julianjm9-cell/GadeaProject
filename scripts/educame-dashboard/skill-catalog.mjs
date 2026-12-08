import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const categories = {
  producto: 'Producto y diseño', calidad: 'Calidad y publicación',
  crecimiento: 'Marketing y vídeo', equipo: 'Equipo y coordinación',
};
const marketing = 'https://github.com/coreyhaines31/marketingskills';
const metadata = {
  'adaptar-app': {
    category: 'producto', agents: ['adaptacion'],
    summary: 'Crea variantes con el núcleo existente y separa identidad, contenidos y progreso.',
  },
  'contexto-app': {
    category: 'equipo', agents: ['codex', 'adaptacion'],
    summary: 'Recupera la ficha, los criterios del propietario y los últimos cambios de una app.',
  },
  'educame-terraza': {
    category: 'equipo', agents: ['codex'],
    summary: 'Consulta el estado de Educame y coordina encargos desde Dots.',
  },
  'cierre-entrega': {
    category: 'calidad', agents: ['revision', 'mantenimiento'],
    summary: 'Deja un cambio comprobado con su revisión, evidencia y siguiente paso.',
  },
  'qa-juegos': {
    category: 'calidad', agents: ['juegos', 'revision'],
    summary: 'Comprueba la partida completa, las respuestas y la recuperación del progreso.',
  },
  'ux-paridad': {
    category: 'calidad', agents: ['revision', 'adaptacion'],
    summary: 'Asegura que un rediseño conserva los controles y funciona en móvil y escritorio.',
  },
  'campana-app': {
    category: 'crecimiento', agents: ['marketing'],
    summary: 'Prepara guiones, piezas y enlaces medibles para una campaña por app.',
  },
  'editor-video': {
    category: 'crecimiento', agents: ['marketing'],
    summary: 'Convierte una grabación en un clip con cortes, subtítulos y formato para redes.',
  },
  'playwright-educame': {
    category: 'calidad', agents: ['mantenimiento', 'revision', 'juegos'],
    summary: 'Recorre la app en navegador, saca capturas y convierte fallos en pruebas.',
    source: 'https://github.com/microsoft/playwright-cli', needs: 'Navegador en el entorno de pruebas',
  },
  'seo-audit': {
    category: 'crecimiento', agents: ['marketing', 'copiador'],
    summary: 'Revisa rastreo e indexación y prioriza correcciones para cada landing.',
    source: marketing, needs: 'Search Console para consultar la indexación de Google',
  },
  analytics: {
    category: 'crecimiento', agents: ['marketing'],
    summary: 'Define el embudo de cada app y comprueba que los eventos se registran una sola vez.',
    source: marketing, needs: 'Acceso a la fuente de métricas para leer datos reales',
  },
  'performance-web': {
    category: 'calidad', agents: ['mantenimiento', 'revision'],
    summary: 'Mide la carga de juegos y landings y comprueba el efecto de cada mejora.',
    source: 'https://github.com/addyosmani/web-quality-skills', needs: 'Playwright, Lighthouse o DevTools para medir',
  },
  'frontend-design-educame': {
    category: 'producto', agents: ['adaptacion', 'codex'],
    summary: 'Reimagina pantallas con la identidad visual y los flujos de cada app.',
    source: 'https://claude.com/marketplace/plugins/frontend-design',
  },
  'remotion-educame': {
    category: 'crecimiento', agents: ['marketing'],
    summary: 'Genera reels repetibles con capturas reales, subtítulos y cierre por marca.',
    source: 'https://www.remotion.dev/docs/agents/skills', needs: 'Remotion para renderizar composiciones',
  },
  'diseno-juego-educativo': {
    category: 'producto', agents: ['juegos'],
    summary: 'Diseña una partida en la que cada decisión practica algo del temario.',
  },
  'verificar-publicacion': {
    category: 'calidad', agents: ['revision', 'mantenimiento'],
    summary: 'Confirma la revisión real en GitHub y Hostinger, o comprueba una reversión.',
    needs: 'Acceso a GitHub o Hostinger según la comprobación',
  },
};

const normalize = text => text.replace(/\r\n/g, '\n');
const optionalRead = async file => readFile(file, 'utf8').catch(error => {
  if (error.code !== 'ENOENT') throw error;
  return '';
});

export async function readSkillCatalog(root) {
  const directory = join(root, '.agents', 'skills');
  const entries = await readdir(directory, { withFileTypes: true }).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return [];
  });
  const skills = await Promise.all(entries.filter(entry => entry.isDirectory() && /^[a-z0-9-]+$/.test(entry.name)).map(async ({ name: id }) => {
    const codex = normalize(await optionalRead(join(directory, id, 'SKILL.md')));
    const header = /^---\nname: ([a-z0-9-]+)\ndescription: (.+)\n---\n/.exec(codex);
    if (header?.[1] !== id) return null;
    const claude = normalize(await optionalRead(join(root, '.claude', 'skills', id, 'SKILL.md')));
    const config = Object.hasOwn(metadata, id) ? metadata[id] : {};
    const body = codex.slice(header[0].length).trim();
    return {
      id, title: /^# (.+)/.exec(body)?.[1] || id, description: header[2],
      summary: config.summary || header[2],
      category: config.category || 'equipo', agents: config.agents || [],
      source: config.source, needs: config.needs, synced: claude === codex,
      file: '.agents/skills/' + id + '/SKILL.md',
    };
  }));
  return { categories, skills: skills.filter(Boolean).sort((a, b) => a.title.localeCompare(b.title, 'es')) };
}
