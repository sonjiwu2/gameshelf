#!/bin/sh
set -eu
umask 077
cd /opt/gameshelf
install -d -m 700 /var/backups/gameshelf
stamp=$(date -u +%Y%m%dT%H%M%SZ)
target=/var/backups/gameshelf/database-$stamp.dump
trap 'rm -f "$target.partial"' EXIT
docker compose -f compose.production.yaml exec -T db pg_dump -U gameshelf -d gameshelf -Fc > "$target.partial"
test -s "$target.partial"
mv "$target.partial" "$target"
docker compose -f compose.production.yaml exec -T api tar -C /data -czf - uploads > /var/backups/gameshelf/covers-$stamp.tar.gz.partial
mv /var/backups/gameshelf/covers-$stamp.tar.gz.partial /var/backups/gameshelf/covers-$stamp.tar.gz
find /var/backups/gameshelf -maxdepth 1 -type f -name 'database-*.dump' -mtime +7 -delete
find /var/backups/gameshelf -maxdepth 1 -type f -name 'covers-*.tar.gz' -mtime +7 -delete
