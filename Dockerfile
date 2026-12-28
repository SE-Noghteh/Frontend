FROM docker.arvancloud.ir/library/node:22-bookworm-slim

RUN npm install --global pnpm@10 \
    && mkdir -p /app \
    && chown node:node /app

WORKDIR /app
USER node

COPY --chown=node:node package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY --chown=node:node . .

EXPOSE 5173

CMD ["pnpm", "dev", "--host", "0.0.0.0", "--port", "5173", "--strictPort"]
