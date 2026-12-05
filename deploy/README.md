# VPS deployment

The production configuration runs PostgreSQL, the API, both Next.js applications and Caddy using Docker Compose on Linux. Only Caddy and SSH need public ports. The API listens on loopback; PostgreSQL is published on loopback only.

For a small installation, use at least 2 GB RAM, 30 GB disk and swap. Builds run sequentially with one Next.js worker. Runtime memory limits keep the services within the VPS memory budget; larger workloads require more RAM.

Create a root-only `.env` on the server containing:

```dotenv
POSTGRES_PASSWORD=<random database password>
DATABASE_URL=postgresql://gameshelf:<same password>@127.0.0.1:5432/gameshelf?schema=public
EDITOR_TOKEN=<random editor key>
UPLOAD_DIR=/data/uploads
SITE_HOST=<public hostname>
EDITOR_HOST=<editor hostname>
PUBLIC_SITE_URL=https://<public hostname>
EDITOR_URL=https://<editor hostname>
```

Both DNS names must resolve to the VPS. Allow TCP ports 80 and 443 for HTTPS issuance and traffic, plus SSH. Caddy stores and renews its certificates in a persistent volume. The numeric-IP redirect in `deploy/Caddyfile` must match the server address.

From the project directory on the server:

```sh
chmod 600 .env
docker compose -f compose.production.yaml config --quiet
docker compose -f compose.production.yaml up -d --wait db proxy
docker compose -f compose.production.yaml build api
docker compose -f compose.production.yaml run --rm --no-deps api node node_modules/prisma/build/index.js migrate deploy --schema apps/api/prisma/schema.prisma
docker compose -f compose.production.yaml run --rm --no-deps api npm run db:seed
docker compose -f compose.production.yaml up -d --wait
docker compose -f compose.production.yaml ps
```

Production URLs are embedded in both Next.js builds. Rebuild the image when changing them. Do not copy a workstation `.env`, dependency folders, Git data, SSH keys or assistant configuration onto the server. Keep server secrets outside the image and Git. The editor key is passed only to the API service.

Database contents, uploaded covers and certificates survive container recreation. Uploaded covers are stored in the `uploaded_covers` named volume mounted at `/data/uploads` in the API container. Do not run `down --volumes` on a live installation. All services restart automatically after Docker or the server restarts.

For a manual compressed database backup:

```sh
install -d -m 700 /var/backups/gameshelf
docker compose -f compose.production.yaml exec -T db pg_dump -U gameshelf -d gameshelf -Fc > /var/backups/gameshelf/manual.dump
chmod 600 /var/backups/gameshelf/manual.dump
```

`deploy/backup.sh` saves a database dump and an archive of uploaded covers, retaining seven days. Install the provided systemd service and timer for daily backups. Keep an additional backup away from this VPS. A backup on the same disk does not protect against loss of the server.
