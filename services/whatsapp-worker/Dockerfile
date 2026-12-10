FROM node:20-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates && rm -rf /var/lib/apt/lists/*

# baileys depends on libsignal-node via a git+ssh URL; this container has no
# SSH key, so rewrite it to the https remote (which npm can fetch anonymously)
# before installing.
RUN git config --global url."https://github.com/".insteadOf "ssh://git@github.com/" \
 && git config --global url."https://github.com/".insteadOf "git@github.com:"

RUN groupadd --system --gid 1001 wa && useradd --system --uid 1001 --gid wa wa

COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund

COPY src ./src

RUN mkdir -p /app/sessions && chown -R wa:wa /app

USER wa

ENV PORT=4001 SESSIONS_DIR=/app/sessions

EXPOSE 4001

HEALTHCHECK --interval=20s --timeout=5s --start-period=10s --retries=3 \
    CMD node -e "fetch('http://localhost:4001/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/index.js"]
