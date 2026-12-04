# syntax=docker/dockerfile:1

FROM node:20-bookworm-slim AS base
WORKDIR /app
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@12.3.4 --activate

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY apps/mobile/package.json ./apps/mobile/
COPY packages/shared/package.json ./packages/shared/
COPY packages/tsconfig ./packages/tsconfig/
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
# pnpm deploy собирает автономный каталог с реальными node_modules
# (обычный COPY node_modules ломает симлинки .pnpm → MODULE_NOT_FOUND)
RUN pnpm --filter @loto/shared build \
  && pnpm --filter @loto/api build \
  && pnpm --filter @loto/api deploy --prod /deploy \
  && cp -a /app/apps/api/dist /deploy/dist

FROM node:20-bookworm-slim AS runner
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /deploy ./
EXPOSE 3000
CMD ["node", "dist/main.js"]
