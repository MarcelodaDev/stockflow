# Single-service image: the admin SPA is built and served by the Express API from
# backend/public, so there is no separate web server and no CORS to configure.

FROM node:20-bookworm-slim AS admin-build
WORKDIR /admin
COPY admin/package*.json ./
RUN npm ci
COPY admin/ ./
RUN npm run build

FROM node:20-bookworm-slim AS api
WORKDIR /app

# --ignore-scripts skips two things we don't want and don't need:
#   * better-sqlite3's implicit `node-gyp rebuild` (npm runs it for any package with a
#     binding.gyp). The package ships a prebuilt linux-x64 binary, so compiling would
#     just burn minutes of build time and pull in a whole toolchain.
#   * puppeteer's Chromium download (~150 MB), unused because ENABLE_WHATSAPP is off.
COPY backend/package*.json ./
RUN npm ci --omit=dev --ignore-scripts

COPY backend/ ./
COPY --from=admin-build /admin/dist ./public

ENV NODE_ENV=production
ENV PORT=5000
ENV DB_FILE=/app/data/stockflow.sqlite
EXPOSE 5000

CMD ["node", "server.js"]
