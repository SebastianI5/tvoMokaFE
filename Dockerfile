# syntax=docker/dockerfile:1

FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM deps AS build
ARG PUBLIC_API_URL=http://localhost:3000
ENV PUBLIC_API_URL=$PUBLIC_API_URL
COPY . .
RUN printf "window.__TVO_API_URL__=%s;\n" "$(node -e "process.stdout.write(JSON.stringify(process.env.PUBLIC_API_URL||'http://localhost:3000'))")" > public/runtime-config.js \
  && npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY --from=build /app/public ./public
USER node
EXPOSE 4000
CMD ["node", "dist/tvoMokaFE/server/server.mjs"]
