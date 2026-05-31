FROM mcr.microsoft.com/playwright:v1.50.0-jammy

WORKDIR /app

COPY e2e/package.json ./e2e/
RUN cd e2e && npm install

COPY e2e ./e2e

WORKDIR /app/e2e

CMD ["npx", "playwright", "test"]
