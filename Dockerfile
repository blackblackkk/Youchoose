FROM node:24-alpine
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY dist dist
COPY certs certs
COPY social.mjs login-code.mjs accounts.mjs browser-review.mjs telegram-auth.mjs server.mjs web.mjs bot.mjs media.mjs store.mjs import.mjs ./
COPY launch.mjs telegram-cutover.mjs ./
USER node
ENV HOST=0.0.0.0
CMD ["node","launch.mjs"]
