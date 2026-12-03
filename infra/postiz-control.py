"""Control privado usado por LA TERRAZA a través de SSH, JSON por stdin/stdout."""
import json
import fcntl
from http.cookies import SimpleCookie
import os
from pathlib import Path
import subprocess
import sys
from urllib.request import Request, urlopen

ROOT = Path('/opt/postiz')
PROVIDERS = {
    'instagram': ('INSTAGRAM_APP_ID', 'INSTAGRAM_APP_SECRET'),
    'facebook': ('FACEBOOK_APP_ID', 'FACEBOOK_APP_SECRET'),
    'tiktok': ('TIKTOK_CLIENT_ID', 'TIKTOK_CLIENT_SECRET'),
    'youtube': ('YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET'),
}


def api(path, body=None, cookie=''):
    request = Request('http://127.0.0.1:4007/api' + path,
                      data=json.dumps(body).encode() if body is not None else None,
                      headers={'Content-Type': 'application/json', 'Cookie': cookie})
    with urlopen(request, timeout=30) as response:
        return json.load(response), response.headers.get_all('Set-Cookie', [])


def main():
    os.umask(0o077)
    body = json.load(sys.stdin)
    path = ROOT / 'installation.json'
    config = json.loads(path.read_text())
    if body['action'] == 'configure':
        fields = PROVIDERS[body['provider']]
        values = [body['clientId'], body['clientSecret']]
        if any(not isinstance(value, str) or not value or len(value) > 4000 or
               any(c in value for c in '\r\n\x00') for value in values):
            raise ValueError('Credenciales no válidas')
        env = ROOT / 'providers.env'
        with open(ROOT / 'providers.lock', 'a') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            current = dict(line.split('=', 1) for line in env.read_text().splitlines() if '=' in line)
            # Comillas simples de dotenv: los dólares no se expanden como variables.
            current.update(zip(fields, ("'" + value.replace("'", "\\'") + "'" for value in values)))
            temporary = ROOT / 'providers.pending'
            temporary.write_text(''.join(f'{key}={value}\n' for key, value in current.items()))
            temporary.replace(env)
        log = open(ROOT / 'configure.log', 'ab')
        subprocess.Popen(['flock', str(ROOT / 'apply.lock'), 'docker', 'compose', '--env-file', 'providers.env', '-p', 'educame_social',
                          'up', '-d', '--no-deps', 'postiz'], cwd=ROOT, stdin=subprocess.DEVNULL,
                         stdout=log, stderr=log, start_new_session=True)
        print(json.dumps({'saved': True}))
        return
    if body['action'] != 'bootstrap':
        raise ValueError('Acción no válida')
    # Recupera también una clave que se haya rotado desde el panel de Postiz.
    can, _ = api('/auth/can-register')
    endpoint = '/auth/register' if can.get('register') else '/auth/login'
    _, cookies = api(endpoint, {'provider': 'LOCAL', 'email': config['email'],
                               'password': config['password'], 'company': 'Educame'})
    jar = SimpleCookie()
    for value in cookies:
        jar.load(value)
    cookie = '; '.join(f'{key}={morsel.value}' for key, morsel in jar.items())
    user, _ = api('/user/self', cookie=cookie)
    if not user.get('publicApi'):
        raise ValueError('No se confirmó la organización de Postiz')
    config['apiKey'] = user['publicApi']
    path.write_text(json.dumps(config))
    print(json.dumps({'url': config['url'], 'key': config['apiKey']}))


if __name__ == '__main__':
    try:
        main()
    except Exception:
        print('Postiz no confirmó la operación. Revisa su estado en el VPS.', file=sys.stderr)
        sys.exit(1)
