# ---- Builder stage ----
FROM rust:1-slim-bookworm AS builder
WORKDIR /app

# Cache dependencies first
COPY Cargo.toml Cargo.lock ./
RUN mkdir -p src && echo "fn main() {}" > src/main.rs \
    && cargo build --release \
    && rm -rf src

# Build real source
COPY src ./src
RUN touch src/main.rs && cargo build --release

# ---- Runtime stage ----
FROM debian:bookworm-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY --from=builder /app/target/release/scam-chat-backend /usr/local/bin/scam-chat-backend

ENV PORT=3001
ENV DATABASE_URL=sqlite:/tmp/game.db?mode=rwc

EXPOSE 3001
CMD ["scam-chat-backend"]
