# syntax=docker/dockerfile:1
# Node 22.5+ 才有内置 node:sqlite；镜像用 22-alpine 的当前小版本即可
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .
RUN mkdir -p /app/data /app/public/uploads

EXPOSE 3000
VOLUME ["/app/data", "/app/public/uploads"]
CMD ["node", "server.js"]
