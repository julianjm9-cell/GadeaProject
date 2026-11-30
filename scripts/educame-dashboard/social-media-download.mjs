import { lookup } from 'node:dns/promises';
import { get } from 'node:https';

function publicAddress(address) {
  if (address.includes(':')) return /^2[0-9a-f]{3}:/i.test(address);
  const [a, b] = address.split('.').map(Number);
  return a > 0 && a < 224 && ![10, 127].includes(a) &&
    !(a === 169 && b === 254) && !(a === 172 && b >= 16 && b <= 31) &&
    !(a === 192 && [0, 168].includes(b)) && !(a === 100 && b >= 64 && b <= 127) &&
    !(a === 198 && [18, 19].includes(b));
}

export async function downloadSocialVideo(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) throw new Error('Usa una URL pública HTTPS del vídeo.');
  const addresses = await lookup(url.hostname, { all: true });
  if (!addresses.length || addresses.some(item => !publicAddress(item.address))) throw new Error('La URL del vídeo debe apuntar a un servidor público.');
  const chosen = addresses[0];
  return new Promise((resolve, reject) => {
    const request = get(url, { lookup: (_host, options, done) => {
      if (options.all) done(null, [chosen]); else done(null, chosen.address, chosen.family);
    }, timeout: 60000 }, response => {
      if (response.statusCode !== 200 || Number(response.headers['content-length'] || 0) > 128 * 1024 * 1024) {
        response.destroy(); return reject(new Error('El vídeo debe ser accesible directamente y ocupar como máximo 128 MB.'));
      }
      let size = 0; const chunks = [];
      response.on('data', chunk => {
        size += chunk.length;
        if (size > 128 * 1024 * 1024) response.destroy(new Error('El vídeo supera 128 MB.'));
        else chunks.push(chunk);
      });
      response.on('end', () => size ? resolve(Buffer.concat(chunks)) : reject(new Error('El vídeo está vacío.')));
      response.on('error', reject);
    });
    request.on('timeout', () => request.destroy(new Error('La descarga del vídeo agotó el tiempo.')));
    request.on('error', reject);
  });
}
