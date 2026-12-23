FROM node:24-alpine
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY dist dist
COPY certs certs
COPY control.mjs tech-refs.mjs activity.mjs social.mjs login-code.mjs accounts.mjs browser-review.mjs telegram-auth.mjs server.mjs web.mjs bot.mjs media.mjs store.mjs import.mjs ./
USER node
ENV HOST=0.0.0.0
CMD ["node","server.mjs"]
