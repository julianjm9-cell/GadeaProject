#!/usr/bin/env bash
# Update an existing Educa Suite installation. Run after git pull --ff-only.
set -Eeuo pipefail
umask 077

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
trap 'printf "\nLa actualización se ha detenido en la línea %s. No se han borrado volúmenes ni restablecido contraseñas.\nRevisa: docker compose logs --tail=80 backend reverse-proxy\n" "$LINENO" >&2' ERR

command -v docker >/dev/null
command -v flock >/dev/null
docker compose version >/dev/null
docker info >/dev/null
exec 9> .deploy-hostinger.lock
flock -n 9 || { printf 'Ya hay otra actualización en curso.\n' >&2; exit 1; }
if [[ ! -f .env ]]; then
  printf 'Falta .env. Este comando actualiza una instalación existente; conserva el .env de tu servidor.\n' >&2
  exit 1
fi
command -v python3 >/dev/null
python3 infra/prepare-security-env.py .env
if [[ -n "${ENV_FILE:-}" && "$ENV_FILE" != .env ]]; then
  python3 infra/prepare-security-env.py "$ENV_FILE"
fi
docker compose --profile proxy config --quiet

# Nginx reads this public bind mount as an unprivileged user. Git invoked by
# an SSH job with umask 077 can otherwise leave changed assets unreadable.
# Keep the restrictive mask for backups, receipts and environment files.
find admin -type d -exec chmod a+rx {} +
find admin -type f -exec chmod a+r {} +

# A Git checkout is not proof of what the current container is serving.
export EDUCAME_BUILD_REVISION=unknown
if git rev-parse --verify HEAD >/dev/null 2>&1 && [[ -z "$(git status --porcelain --untracked-files=no)" ]]; then
  build_revision="$(git rev-parse HEAD)"
  if [[ "$build_revision" =~ ^[a-f0-9]{40}$ ]]; then
    export EDUCAME_BUILD_REVISION="$build_revision"
  fi
fi

printf '\n[1/5] Construyendo la nueva imagen (la app actual sigue funcionando)…\n'
docker compose build backend ocr-worker

printf '\n[2/5] Preparando copia de seguridad de PostgreSQL…\n'
docker compose up -d --wait --wait-timeout 120 postgres
mkdir -p backups
BACKUP_DIR="$(mktemp -d "$ROOT/backups/deploy-$(date -u +%Y%m%dT%H%M%SZ)-XXXXXX")"
cp -- .env "$BACKUP_DIR/environment.env"
if [[ -f .env.account-mail ]]; then
  cp -- .env.account-mail "$BACKUP_DIR/account-mail.env"
fi
if [[ -n "${ENV_FILE:-}" && "$ENV_FILE" != .env ]]; then
  cp -- "$ENV_FILE" "$BACKUP_DIR/backend-environment.env"
fi
if [[ -f RELEASE_REVISION ]]; then
  cp -- RELEASE_REVISION "$BACKUP_DIR/target-revision.txt"
elif git rev-parse --verify HEAD >/dev/null 2>&1; then
  git rev-parse HEAD > "$BACKUP_DIR/target-revision.txt"
else
  printf 'archivo-sin-revision\n' > "$BACKUP_DIR/target-revision.txt"
fi
docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' > "$BACKUP_DIR/database.dump.partial"
test -s "$BACKUP_DIR/database.dump.partial"
docker compose exec -T postgres pg_restore --list < "$BACKUP_DIR/database.dump.partial" > /dev/null
mv -- "$BACKUP_DIR/database.dump.partial" "$BACKUP_DIR/database.dump"
printf 'Copia verificada: %s\n' "$BACKUP_DIR"
if [[ -n "$(docker compose ps -q backend)" ]]; then
  docker compose exec -T backend python -c 'import io, pathlib, sys, tarfile; root=pathlib.Path("/app/data/documents"); archive=tarfile.open(fileobj=sys.stdout.buffer, mode="w|"); archive.add(root, arcname="documents") if root.exists() else None; archive.close()' > "$BACKUP_DIR/documents.tar"
fi

printf '\n[3/5] Aplicando migraciones…\n'
docker compose run --rm --no-deps -T backend python -m app.state_preservation_check capture > "$BACKUP_DIR/teacher-state-fingerprints.json"
if [[ -f "$BACKUP_DIR/documents.tar" ]]; then
  # On first deployment of the persistent volume, recover existing container files.
  # A populated volume is already current and must not be overwritten by a backup.
  docker compose run --rm --no-deps -T backend python -c 'import pathlib,sys,tarfile; root=pathlib.Path("/app/data/documents"); empty=not root.exists() or not any(root.iterdir()); tarfile.open(fileobj=sys.stdin.buffer,mode="r|").extractall(path="/app/data",filter="data") if empty else sys.stdin.buffer.read()' < "$BACKUP_DIR/documents.tar"
fi
docker compose run --rm --no-deps backend alembic upgrade head
docker compose run --rm --no-deps -T backend python -m app.state_preservation_check verify < "$BACKUP_DIR/teacher-state-fingerprints.json"

printf '\n[4/5] Actualizando los servicios…\n'
docker compose --profile proxy up -d --no-build --wait --wait-timeout 180
docker compose exec -T backend python -m app.security.encrypted_fields

printf '\n[5/5] Comprobando base de datos, app, landing, login y dashboard…\n'
docker compose exec -T ocr-worker python -c 'from app.services.profesor_state_history import trim_backup_history; from app.database.session import SessionLocal; trim_backup_history(SessionLocal); print("OK historial: máximo cinco copias por cuenta")'
docker compose exec -T backend python -u -m app.deployment_check
docker compose exec -T ocr-worker python -c 'from app.api.profesor_access import purge_expired_sessions; from app.database.session import SessionLocal; db=SessionLocal(); count=purge_expired_sessions(db); db.close(); print(f"OK limpieza de sesiones temporales: {count} vencidas")'
docker compose exec -T reverse-proxy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
docker compose ps
# Disable the former automatic backup cleanup. Backups are now managed manually.
if [[ "$EUID" -eq 0 ]] && command -v systemctl >/dev/null && [[ -d /run/systemd/system ]]; then
  systemctl disable --now educa-suite-backup-retention.timer 2>/dev/null || true
  rm -f -- /etc/systemd/system/educa-suite-backup-retention.timer /etc/systemd/system/educa-suite-backup-retention.service
  systemctl daemon-reload
fi
if [[ -f RELEASE_REVISION ]]; then
  rm -- RELEASE_REVISION
fi
if [[ "$EDUCAME_BUILD_REVISION" != unknown ]]; then
  [[ "$(git rev-parse HEAD)" == "$EDUCAME_BUILD_REVISION" && -z "$(git status --porcelain --untracked-files=no)" ]]
fi
docker compose exec -T backend python -m app.services.release_status stamp "$EDUCAME_BUILD_REVISION"
printf '\nActualización completada. Abre estas rutas en tu dominio o IP habitual:\n'
printf '  /                     Portada con las seis apps\n  /privacidad           Política de privacidad pública\n  /profesor             Landing de Profesor Particular\n  /profesor/anuncios    Tablón de profesores\n  /profesor/anunciar    Publicar anuncio gratis\n  /profesor/login       Login y registro\n  /profesor/demo        Demo sin cuenta\n  /profesor-particular  App privada\n  /admin-dashboard/     Dashboard de administración\n'
printf '\nCopia de seguridad: %s\n' "$BACKUP_DIR"
