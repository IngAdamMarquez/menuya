# MenuYa en producción: un solo contenedor entrega la API y las pantallas.

FROM node:24-alpine AS pantallas
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:24-alpine AS api
WORKDIR /app
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/ ./
RUN node ace build
RUN cd build && npm ci --omit=dev

FROM node:24-alpine
WORKDIR /app
# Las cartas subidas solo hacen falta mientras se leen: pueden perderse al reiniciar.
ENV NODE_ENV=production \
    TZ=UTC \
    HOST=0.0.0.0 \
    PORT=10000 \
    LOG_LEVEL=info \
    SESSION_DRIVER=cookie \
    MIGRATE_ON_START=true \
    UPLOADS_DIR=/tmp/cartas \
    WEB_DIR=pantallas
COPY --from=api /app/build ./
COPY --from=pantallas /app/dist ./pantallas
USER node
EXPOSE 10000
CMD ["node", "bin/server.js"]
