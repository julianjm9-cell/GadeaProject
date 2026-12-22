import { readdir, readFile, realpath, stat } from 'node:fs/promises';
import { basename, dirname, extname, isAbsolute, join, posix, relative, resolve, sep, win32 } from 'node:path';

const types = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4' };
// Límites de Postiz por archivo. El de vídeo es menor que el suyo porque se lee entero en memoria.
const limits = { image: 10 * 1024 * 1024, video: 256 * 1024 * 1024 };
const formats = ['video', 'image', 'carousel', 'story'];
function failure(status, message) { return Object.assign(new Error(message), { status }); }

// Envíos de marketing/piezas/programacion/*.json. El navegador solo manda el identificador:
// las rutas salen del paquete y nunca pueden apuntar fuera de marketing/renders.
export function createPreparedPosts(root) {
  const packages = join(root, 'marketing', 'piezas', 'programacion'), renders = resolve(root, 'marketing', 'renders');

  async function rows() {
    let names;
    try { names = (await readdir(packages)).filter(name => name.endsWith('.json')).sort(); } catch { return []; }
    const found = [];
    for (const name of names) {
      let data;
      try { data = JSON.parse(await readFile(join(packages, name), 'utf8')); } catch { continue; }
      if (!Array.isArray(data.envios)) continue;
      const warnings = Array.isArray(data.avisos) ? data.avisos.map(String) : [];
      for (const item of data.envios) {
        if (!item?.id || item.aMano || !formats.includes(item.formatoPanel) || !Array.isArray(item.archivos)) continue;
        found.push({ item, warning: warnings.find(text => text.startsWith(item.id.slice(0, item.id.lastIndexOf('/')))) });
      }
    }
    return found;
  }

  // En Windows, relative() entre dos unidades devuelve una ruta absoluta: por eso se comprueba aparte.
  const within = (parent, child) => {
    const inside = relative(parent, child);
    return Boolean(inside) && inside !== '..' && !inside.startsWith('..' + sep) && !isAbsolute(inside);
  };

  // Primero se valida el texto de la ruta, sin tocar el disco ni la red; después, su destino real, por si hay enlaces.
  async function locate(path) {
    const text = String(path), full = resolve(root, text);
    const refused = () => failure(400, 'El envío preparado apunta a un archivo que no es una pieza.');
    if (win32.isAbsolute(text) || posix.isAbsolute(text) || /^[a-z]:/i.test(text) || !within(renders, full) || !types[extname(full).toLowerCase()]) throw refused();
    let real;
    try { real = await realpath(full); } catch (error) {
      if (error.code === 'ENOENT') return full;
      throw refused();
    }
    if (!within(await realpath(renders), real)) throw refused();
    return full;
  }

  async function inspect({ item, warning }) {
    if (item.bloqueo) return item.bloqueo;
    if (warning) return warning;
    try {
      if (!item.archivos.length) return 'El envío no tiene archivos.';
      for (const path of item.archivos) {
        const full = await locate(path), type = types[extname(full).toLowerCase()];
        const info = await stat(full).catch(() => null);
        if (!info?.isFile()) return `Falta ${basename(full)} en este equipo: genera la pieza de nuevo.`;
        if (info.size > limits[type.split('/')[0]]) return `${basename(full)} supera el tamaño que admite el panel.`;
        // Al regenerar una pieza vuelve a borrador: lo aprobado ya no es lo que hay en disco.
        const piece = JSON.parse(await readFile(join(dirname(full), 'pieza.json'), 'utf8').catch(() => '{}'));
        if (piece.estado !== 'aprobada') return 'La pieza ha cambiado desde su aprobación o no está aprobada.';
      }
    } catch (error) { return error.status ? error.message : 'No se pudo leer la pieza.'; }
    return '';
  }

  // Facebook y YouTube llevan el enlace en el texto. En Instagram y TikTok no se puede pulsar: va en la bio.
  const text = item => ['facebook', 'youtube'].includes(item.red) && item.enlace ? `${item.texto}\n\n${item.enlace}` : item.texto;

  const view = async row => {
    const { item } = row;
    return { id: item.id, app: item.app, piece: item.pieza, ratio: item.relacion, service: item.red, order: item.orden || '',
      date: item.fecha, mediaType: item.formatoPanel === 'story' ? (item.tipo === 'video' ? 'video' : 'image') : item.formatoPanel,
      placement: item.formatoPanel === 'story' ? 'story' : 'feed', text: text(item), link: item.enlace || '', title: item.titulo || '',
      privacy: item.visibilidad || '', kids: item.paraNinos || '', ai: item.contenidoSintetico === true,
      files: item.archivos.map(path => basename(String(path))), problem: await inspect(row) };
  };

  return {
    list: async () => Promise.all((await rows()).map(view)),
    // Datos del envío con sus archivos leídos, para publicarlo.
    async load(id) {
      const row = (await rows()).find(({ item }) => item.id === id);
      if (!row) throw failure(404, 'No se encuentra este envío preparado.');
      const post = await view(row);
      if (post.problem) throw failure(409, post.problem);
      return { ...post, files: await Promise.all(row.item.archivos.map(async path => {
        const full = await locate(path);
        return { name: basename(full), type: types[extname(full).toLowerCase()], data: await readFile(full) };
      })) };
    },
  };
}
