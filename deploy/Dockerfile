FROM node:22-bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY apps/admin/package.json apps/admin/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/ui/package.json packages/ui/package.json
RUN npm ci --no-audit --no-fund
COPY apps ./apps
COPY packages ./packages
ARG PUBLIC_SITE_URL
ARG EDITOR_URL
ENV API_BASE_URL=http://127.0.0.1:3001
ENV PUBLIC_SITE_URL=${PUBLIC_SITE_URL}
ENV EDITOR_URL=${EDITOR_URL}
RUN npm run db:generate
RUN npm run build --workspace @gameshelf/api
RUN NODE_OPTIONS=--max-old-space-size=1024 npm run build --workspace @gameshelf/web -- --webpack
RUN NODE_OPTIONS=--max-old-space-size=1024 npm run build --workspace @gameshelf/admin -- --webpack

FROM node:22-bookworm-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
RUN mkdir -p /data/uploads && chown -R node:node /data
COPY --from=build --chown=node:node /app /app
USER node
CMD ["npm", "run", "start", "--workspace", "@gameshelf/web"]
