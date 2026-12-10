FROM node:24-alpine
WORKDIR /app
COPY dist dist
COPY bot.mjs server.mjs web.mjs test.mjs ./
RUN node test.mjs && mkdir /data && chown node:node /data
USER node
ENV HOST=0.0.0.0 DB_PATH=/data/duo.sqlite
CMD ["node","server.mjs"]
