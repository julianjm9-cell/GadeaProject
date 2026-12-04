import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const defaultConfig = fileURLToPath(new URL('../.educame-agents/dots-client.json', import.meta.url));
export async function callTerrace({ configFile = defaultConfig, tool, input, fetchImpl = fetch }) {
  let config;
  try { config = JSON.parse(await readFile(configFile, 'utf8')); }
  catch { throw Error('Activa Dots en LA TERRAZA → Conexiones → Agentes e IA.'); }
  // Never send the local credential to a URL supplied by task text or a remote host.
  if (!/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(config.origin) ||
      !/^[A-Za-z0-9_-]{43}$/.test(config.token || '')) throw Error('Configuración local no válida. Vuelve a activar el enlace.');
  let response;
  try {
    response = await fetchImpl(config.origin + '/api/dots/tools', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(60000),
      headers: { Origin: config.origin, Authorization: 'Bearer ' + config.token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ tool, input }),
    });
  } catch { throw Error('LA TERRAZA no responde. Abre su acceso directo y reintenta con el mismo ID; no crees otro encargo.'); }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(result.error || 'No se pudo completar la petición. Conserva el mismo ID antes de reintentar.');
  return result;
}

export async function main(args = process.argv.slice(2), configFile = defaultConfig) {
  const [tool, value, extra] = args;
  if (!['estado', 'cola', 'encargo', 'encargar'].includes(tool) || extra ||
      (['estado', 'cola'].includes(tool) && value) || (['encargo', 'encargar'].includes(tool) && !value)) {
    throw Error('Uso: terraza estado | cola | encargo UUID | encargar archivo.json. Conserva un ID UUID por petición y usa replyTo para responder aclaraciones.');
  }
  const input = tool === 'encargar' ? JSON.parse(await readFile(resolve(value), 'utf8')) : tool === 'encargo' ? { id: value } : undefined;
  const result = await callTerrace({ configFile, tool, input });
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
