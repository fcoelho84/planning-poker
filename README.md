# Planning Poker

Multiplayer Planning Poker em tempo real com visual inspirado em cassino (elegante e confortável).

## Stack

- **Frontend:** React, TypeScript, Vite, Tailwind, Socket.IO Client, i18n (en, pt-BR, es)
- **Backend:** Fastify, Socket.IO, TypeScript, Redis
- **Infra:** Docker Compose, Playwright, Terraform (AWS)

## Estrutura

```txt
packages/shared/   # Contratos TypeScript (eventos, tipos, constantes)
backend/           # API + WebSocket (estado em Redis)
frontend/          # SPA React
e2e/               # Testes Playwright
terraform/         # Deploy AWS (ECS, ElastiCache, ALB, ECR)
```

## Variáveis de ambiente

Copie os arquivos de exemplo:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Nenhum valor deve ser hardcoded no código — tudo vem de env validada na inicialização.

## Desenvolvimento local

### Com Docker

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001`

### Sem Docker (requer Redis local)

```bash
npm install
npm run build -w @scrumpoker/shared
npm run dev:local
```

## Testes E2E

```bash
npm run test:e2e
```

Ou com stack Docker:

```bash
docker compose -f docker-compose.test.yml up --abort-on-container-exit
```

## Deploy AWS (Terraform)

```bash
cd terraform/environments/dev
cp terraform.tfvars.example terraform.tfvars
terraform init
terraform plan
terraform apply
```

## Eventos Socket.IO

`roomCreated`, `roomJoined`, `userJoined`, `userLeft`, `voteSubmitted`, `votesReset`, `rollingStarted`, `rollingFinished`, `spectatorModeChanged`, `roomStateUpdated`, `roomStateSync`
