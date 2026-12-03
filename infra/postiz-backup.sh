#!/usr/bin/env bash
set -euo pipefail
umask 077
cd /opt/postiz
mkdir -p backups
stamp=$(date -u +%Y%m%dT%H%M%SZ)
target="backups/$stamp"
mkdir "$target"
docker exec postiz-postgres pg_dump -U postiz-user -d postiz-db-local -Fc > "$target/postiz.dump"
docker exec -i postiz-postgres pg_restore --list < "$target/postiz.dump" > /dev/null
docker run --rm --network none -v educame_social_postiz-uploads:/uploads:ro -v "/opt/postiz/$target:/backup" alpine:3.21 tar -czf /backup/uploads.tar.gz -C /uploads .
cp installation.json providers.env compose.yaml compose.override.yaml "$target/"
date -u +%FT%TZ > "$target/verified"
# Solo las copias verificadas propias de más de catorce días.
find /opt/postiz/backups -mindepth 2 -maxdepth 2 -name verified -mtime +14 -print0 | while IFS= read -r -d '' receipt; do
  folder=$(dirname "$receipt")
  [[ "$folder" =~ ^/opt/postiz/backups/[0-9]{8}T[0-9]{6}Z$ ]] && rm -rf -- "$folder"
done
echo 'Copia de Postiz verificada.'
