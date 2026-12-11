# Nueva Asha Foundation website: Angular SSR + Express API in one Node server.
# Coolify: Build Pack = Dockerfile, Ports Exposes = 4000. Set the env vars from .env.local in Coolify.

# ── Build ──
FROM node:22-slim AS build
WORKDIR /app
# Node's memory cap for the build. GitHub Actions builds this image (see .github/workflows/docker.yml);
# if you ever build on a small VPS instead, pass --build-arg NODE_MAX_MEM=1536 and add swap.
ARG NODE_MAX_MEM=4096
ENV NODE_OPTIONS=--max-old-space-size=${NODE_MAX_MEM} \
    NG_CLI_ANALYTICS=false \
    CI=true
COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY . .
RUN npm run build

# ── Run ── (the server bundle is self-contained: no node_modules needed)
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production \
    PORT=4000
COPY --from=build /app/dist ./dist
COPY --from=build /app/media ./media
COPY --from=build /app/package.json ./package.json
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4000/robots.txt').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/nuevaasha-angular/server/server.mjs"]
