FROM node:22-slim

WORKDIR /app

ENV NODE_ENV=production

COPY build ./build
COPY package.json ./package.json

EXPOSE 3000

CMD ["node", "build"]
