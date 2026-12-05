# Soft-T — one image that builds the web UI and runs the server that serves it,
# the API, and the live socket. Works on Fly.io or any Docker host.

# 1) Build the web UI
FROM node:20-alpine AS web
WORKDIR /app/web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# 2) Install server deps and run it, with the built UI alongside at ../web/dist
FROM node:20-alpine AS server
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ ./
COPY --from=web /app/web/dist /app/web/dist

ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080
CMD ["node", "src/index.js"]
