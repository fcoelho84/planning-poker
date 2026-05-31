FROM node:22-alpine AS builder

WORKDIR /app

ARG VITE_API_URL
ARG VITE_SOCKET_URL
ARG VITE_ROLL_ANIMATION_MS
ARG VITE_DEFAULT_LOCALE
ARG VITE_SUPPORTED_LOCALES
ARG VITE_MAX_USERS
ARG VITE_MAX_USERNAME_LENGTH

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_SOCKET_URL=$VITE_SOCKET_URL
ENV VITE_ROLL_ANIMATION_MS=$VITE_ROLL_ANIMATION_MS
ENV VITE_DEFAULT_LOCALE=$VITE_DEFAULT_LOCALE
ENV VITE_SUPPORTED_LOCALES=$VITE_SUPPORTED_LOCALES
ENV VITE_MAX_USERS=$VITE_MAX_USERS
ENV VITE_MAX_USERNAME_LENGTH=$VITE_MAX_USERNAME_LENGTH

COPY package.json package-lock.json* ./
COPY packages/shared/package.json ./packages/shared/
COPY frontend/package.json ./frontend/

RUN npm install --workspace=@scrumpoker/shared --workspace=frontend

COPY packages/shared ./packages/shared
COPY frontend ./frontend

RUN npm run build -w @scrumpoker/shared && npm run build -w frontend

FROM nginx:alpine AS runner

COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/frontend/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
