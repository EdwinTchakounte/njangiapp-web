# Site NjangiApp (vitrine, console Horus-Lab, espaces des réunions) en image autonome.
FROM node:22-alpine AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml* ./
# Téléchargements limités et relancés : une connexion instable ne fait pas échouer la construction.
RUN pnpm config set network-concurrency 4 && pnpm config set fetch-retries 6 && pnpm config set fetch-retry-maxtimeout 120000 && pnpm config set fetch-timeout 600000 \
    && pnpm install --frozen-lockfile

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Adresses publiques intégrées au moment de la compilation ; toutes obligatoires (src/lib/config.ts).
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_MEDIA_URL
ARG NEXT_PUBLIC_ROOT_DOMAIN
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_MEDIA_URL=$NEXT_PUBLIC_MEDIA_URL \
    NEXT_PUBLIC_ROOT_DOMAIN=$NEXT_PUBLIC_ROOT_DOMAIN \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_OPTIONS=--max-old-space-size=1536
# Mémoire de la compilation plafonnée : sur le serveur partagé, elle ne doit pas pousser les autres projets hors mémoire.
# next directement : pnpm passerait par corepack, qui retélécharge pnpm à chaque construction.
RUN node_modules/.bin/next build

FROM node:22-alpine AS run
WORKDIR /app
# API_URL_INTERNAL (facultative, lue à l'exécution) : adresse de l'API sur le réseau Docker pour les routes serveur.
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=build /app/public ./public
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
USER app
EXPOSE 3000
CMD ["node", "server.js"]
