# Image de Dakar Dress (préproduction #382, production #376) : Next.js standalone.
# Aucun secret dans l'image : toutes les variables viennent de Coolify au démarrage.

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# src/env.ts valide DATABASE_URL dès l'import : valeur factice, build seulement
# (aucune connexion n'est ouverte pendant le build ; absente de l'image finale).
RUN DATABASE_URL=postgres://build:build@localhost:5432/build npm run build
# Migrations et seed sans tsx dans l'image : scripts/db.ts empaqueté en un seul fichier.
RUN npx esbuild scripts/db.ts --bundle --platform=node --format=esm \
      --outfile=dist/db.mjs --external:pg-native \
      --banner:js="import{createRequire}from'module';const require=createRequire(import.meta.url);"

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# Pré-déploiement Coolify : node scripts/db.mjs migrate (dossier drizzle/ requis).
COPY --from=build --chown=node:node /app/dist/db.mjs ./scripts/db.mjs
COPY --from=build --chown=node:node /app/drizzle ./drizzle
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "server.js"]
