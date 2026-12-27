FROM node:24-bookworm-slim AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY lib ./lib
COPY drizzle ./drizzle
COPY selfhost/worker.ts selfhost/backend.mjs ./selfhost/
RUN node --input-type=module -e "import { build } from 'vite'; await build({configFile:false,publicDir:false,build:{outDir:'backend-dist',minify:true,lib:{entry:'selfhost/worker.ts',formats:['es'],fileName:()=> 'worker.js'}}})"

FROM node:24-bookworm-slim
LABEL org.opencontainers.image.source="https://github.com/RedWillDev/loup-gars-roux" \
      org.opencontainers.image.title="Loup-Garou backend"
WORKDIR /app
COPY --from=build /src/package.json ./package.json
COPY --from=build /src/backend-dist/worker.js ./worker.js
COPY --from=build /src/selfhost/backend.mjs ./backend.mjs
COPY --from=build /src/drizzle/ ./migrations/
RUN mkdir -p /app/data && chown node:node /app/data
USER node
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 DATA_DIR=/app/data
EXPOSE 3000
VOLUME ["/app/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "backend.mjs"]
