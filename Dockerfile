FROM node:22-alpine

WORKDIR /app

COPY package.json ./
COPY bin/ ./bin/
COPY src/ ./src/
COPY skills/ ./skills/
COPY .mcp.json server.json glama.json ./

RUN chown -R node:node /app

USER node

ENTRYPOINT ["node", "/app/bin/geo-check.js"]
CMD ["mcp"]
