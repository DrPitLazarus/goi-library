FROM node:26-slim

WORKDIR /app

ENV NODE_ENV=production

COPY --chown=node:node build ./build
COPY --chown=node:node package.json ./package.json

RUN mkdir -p /data/customkit/models && chown -R node:node /data/customkit

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "build"]
