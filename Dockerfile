# ---- Build stage ----
FROM node:22-alpine AS builder

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY tsconfig.json ./
COPY src/ ./src/
RUN pnpm build

# ---- Runtime stage ----
FROM node:22-alpine

# Declare build arg — Docker BuildKit populates this automatically for
# multi-platform builds (amd64 | arm64).
ARG TARGETARCH=amd64
ARG TOFU_VERSION=1.12.3

RUN apk add --no-cache curl unzip && \
    curl -fsSL \
      "https://github.com/opentofu/opentofu/releases/download/v${TOFU_VERSION}/tofu_${TOFU_VERSION}_linux_${TARGETARCH}.zip" \
      -o /tmp/tofu.zip && \
    unzip /tmp/tofu.zip tofu -d /usr/local/bin/ && \
    chmod +x /usr/local/bin/tofu && \
    rm /tmp/tofu.zip && \
    apk del curl unzip

WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY package.json ./

ENTRYPOINT ["node", "dist/cli.js"]
CMD ["--config", "/config/iac-drift.yaml"]
