"""Instalación aislada de Postiz; ejecutar como root en el VPS de Educame.

No modifica .env ni volúmenes de Educame. Las credenciales quedan en /opt/postiz.
"""
import json
import base64
import os
from pathlib import Path
import secrets
import subprocess
from urllib.request import urlopen

ROOT = Path('/opt/postiz')
COMPOSE_REVISION = 'dd4969e5e694cd009619a0d53cff14c21104580b'
PUBLIC_URL = 'https://srv1966580.hstgr.cloud'


def run(*args):
    subprocess.run(args, cwd=ROOT, check=True)


def main():
    os.umask(0o077)
    ROOT.mkdir(mode=0o700, exist_ok=True)
    private = ROOT / 'installation.json'
    if private.exists():
        config = json.loads(private.read_text())
    else:
        config = {name: secrets.token_hex(32) for name in ('db', 'temporal', 'jwt', 'encryption', 'password')}
        config.update(url=PUBLIC_URL, email='terraza@educame.tech')
        private.write_text(json.dumps(config))
    canonical = ROOT / 'compose.yaml'
    if not canonical.exists():
        url = f'https://raw.githubusercontent.com/gitroomhq/postiz-docker-compose/{COMPOSE_REVISION}/docker-compose.yaml'
        canonical.write_bytes(urlopen(url, timeout=30).read())
    dynamic = ROOT / 'dynamicconfig'
    dynamic.mkdir(exist_ok=True)
    dynamic_file = dynamic / 'development-sql.yaml'
    if not dynamic_file.exists():
        url = f'https://raw.githubusercontent.com/gitroomhq/postiz-docker-compose/{COMPOSE_REVISION}/dynamicconfig/development-sql.yaml'
        dynamic_file.write_bytes(urlopen(url, timeout=30).read())
    dynamic.chmod(0o755)
    dynamic_file.chmod(0o644)
    provider_env = ROOT / 'providers.env'
    if not provider_env.exists():
        provider_env.write_text('')
    override = f'''services:
  postiz:
    image: ghcr.io/gitroomhq/postiz-app:v2.26.0
    mem_limit: 2g
    env_file: [providers.env]
    ports: !override ["127.0.0.1:4007:5000"]
    environment:
      MAIN_URL: {config['url']}
      FRONTEND_URL: {config['url']}
      NEXT_PUBLIC_BACKEND_URL: {config['url']}/api
      DATABASE_URL: postgresql://postiz-user:{config['db']}@postiz-postgres:5432/postiz-db-local
      JWT_SECRET: {config['jwt']}
      ENCRYPTION_PROVIDER: local
      ENCRYPTION_KEY: {base64.b64encode(bytes.fromhex(config['encryption'])).decode()}
      DISABLE_REGISTRATION: 'true'
      API_LIMIT: '90'
      INSTAGRAM_APP_ID: ${{INSTAGRAM_APP_ID:-}}
      INSTAGRAM_APP_SECRET: ${{INSTAGRAM_APP_SECRET:-}}
      FACEBOOK_APP_ID: ${{FACEBOOK_APP_ID:-}}
      FACEBOOK_APP_SECRET: ${{FACEBOOK_APP_SECRET:-}}
      TIKTOK_CLIENT_ID: ${{TIKTOK_CLIENT_ID:-}}
      TIKTOK_CLIENT_SECRET: ${{TIKTOK_CLIENT_SECRET:-}}
      YOUTUBE_CLIENT_ID: ${{YOUTUBE_CLIENT_ID:-}}
      YOUTUBE_CLIENT_SECRET: ${{YOUTUBE_CLIENT_SECRET:-}}
    networks:
      - postiz-network
      - temporal-network
      - educame-proxy
  postiz-postgres:
    mem_limit: 384m
    environment:
      POSTGRES_PASSWORD: {config['db']}
  postiz-redis:
    mem_limit: 192m
    command: [redis-server, --appendonly, 'yes', --maxmemory, 128mb, --maxmemory-policy, noeviction]
  temporal-postgresql:
    mem_limit: 384m
    environment:
      POSTGRES_PASSWORD: {config['temporal']}
  temporal:
    mem_limit: 768m
    environment:
      POSTGRES_PWD: {config['temporal']}
  temporal-elasticsearch:
    mem_limit: 768m
  temporal-ui:
    mem_limit: 192m
  temporal-admin-tools:
    profiles: [debug]
networks:
  educame-proxy:
    external: true
    name: educa_suite_suite_internal
'''
    (ROOT / 'compose.override.yaml').write_text(override)
    run('docker', 'compose', '--env-file', 'providers.env', '-p', 'educame_social', 'config', '--quiet')
    run('docker', 'compose', '--env-file', 'providers.env', '-p', 'educame_social', 'up', '-d')
    print('POSTIZ_INSTALADO; credenciales conservadas en el servidor.')


if __name__ == '__main__':
    main()
