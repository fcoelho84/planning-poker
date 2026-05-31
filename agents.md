# agents.md — Guia de Arquitetura do Scrum Poker

Este documento descreve a estrutura completa do projeto Scrum Poker: organização de pastas, responsabilidades de cada camada, padrões de código, protocolo de comunicação, variáveis de ambiente e infraestrutura. Use-o como referência antes de criar, modificar ou revisar qualquer parte do código.

---

## Visão Geral

O projeto é um **monorepo npm workspaces** com quatro workspaces principais e um pacote compartilhado:

```
scrumpoker/
├── packages/shared/   # Contratos TypeScript: tipos, eventos Socket.IO, constantes
├── backend/           # API HTTP + WebSocket (Fastify + Socket.IO) com estado em Redis
├── frontend/          # SPA React servida via Nginx
├── e2e/               # Testes end-to-end com Playwright
├── terraform/         # Infraestrutura AWS (ECS Fargate, ElastiCache, ALB, ECR)
├── docker-compose.yml             # Stack de desenvolvimento local
├── docker-compose.test.yml        # Stack de testes E2E
└── package.json                   # Raiz do monorepo (scripts e workspaces)
```

A aplicação é um **Scrum Poker multiplayer em tempo real** com visual temático de cassino. Toda a comunicação de estado da sala ocorre via **Socket.IO**; a única chamada HTTP é a criação de sala (`POST /rooms`). O Redis persiste o estado das salas e as sessões de socket entre possíveis múltiplas instâncias do backend.

---

## 1. Monorepo — Raiz

**Arquivo:** `package.json`

```json
{
  "workspaces": ["packages/shared", "backend", "frontend", "e2e"]
}
```

### Scripts raiz

| Script | Descrição |
|---|---|
| `npm run dev` | Sobe a stack completa com Docker Compose |
| `npm run dev:build` | Mesmo que acima, forçando rebuild das imagens |
| `npm run dev:local` | Roda backend e frontend em paralelo sem Docker (requer Redis local) |
| `npm run build` | Compila shared → backend → frontend em sequência |
| `npm run test:e2e` | Executa os testes Playwright no workspace `e2e` |
| `npm run lint` | Roda `tsc --noEmit` em backend e frontend |

**Regra importante:** o pacote `@scrumpoker/shared` deve ser compilado **antes** de qualquer outro workspace, pois backend e frontend dependem dos seus artefatos `.d.ts` e `.js` em `dist/`.

---

## 2. `packages/shared` — Contrato Compartilhado

**Pacote npm:** `@scrumpoker/shared`

É o único ponto de verdade para tipos, eventos e constantes usados tanto pelo backend quanto pelo frontend. **Nunca** deve conter lógica de negócio ou dependências de runtime além do TypeScript.

```
packages/shared/
├── src/
│   ├── index.ts           # Re-exporta tudo: constants, types, events
│   ├── constants/
│   │   └── index.ts       # VOTE_VALUES, AVATAR_KEYS, ROOM_PHASES, SOCKET_ERROR_CODES
│   ├── types/
│   │   └── index.ts       # RoomUser, PublicRoomUser, RoomState, PublicRoomState, SocketSession
│   └── events/
│       └── index.ts       # Payloads e interfaces de eventos Socket.IO
└── tsconfig.json          # target ES2022, module ESNext, declaration: true, outDir: ./dist
```

### Constantes (`constants/index.ts`)

| Exportação | Tipo | Conteúdo |
|---|---|---|
| `VOTE_VALUES` | `readonly string[]` | `['0','1','2','3','5','8','13','?','☕']` |
| `VoteValue` | `type` | União dos valores acima |
| `AVATAR_KEYS` | `readonly string[]` | 15 avatares temáticos de cassino |
| `AvatarKey` | `type` | União dos avatares acima |
| `ROOM_PHASES` | `readonly string[]` | `['idle','voting','rolling','revealed']` |
| `RoomPhase` | `type` | União das fases acima |
| `SOCKET_ERROR_CODES` | `const object` | `ROOM_NOT_FOUND`, `ROOM_FULL`, `INVALID_PAYLOAD`, `INVALID_VOTE`, `INVALID_PHASE` |
| `SocketErrorCode` | `type` | União dos códigos acima |

### Tipos de domínio (`types/index.ts`)

- **`RoomUser`** — representação interna completa de um usuário (inclui `vote` oculto): `id`, `name`, `avatarKey`, `hasVoted`, `vote`, `isSpectator`, `revotedAfterReveal`.
- **`PublicRoomUser`** — forma pública enviada ao cliente (o campo `vote` só é preenchido quando `phase === 'revealed'` e o usuário não revotou após revelação).
- **`RoomState`** — estado interno completo de uma sala: `id`, `phase`, `users: RoomUser[]`, `revealedVotes`.
- **`PublicRoomState`** — versão segura de `RoomState` com `users: PublicRoomUser[]` para broadcast.
- **`SocketSession`** — `{ roomId, userId }`, armazenada no Redis mapeando `socketId → sessão`.

### Eventos Socket.IO (`events/index.ts`)

Define as interfaces de tipagem forte do Socket.IO:

```
ClientToServerEvents (cliente emite → servidor escuta)
  roomJoined         { roomId, username, userId }
  voteSubmitted      { vote: VoteValue }
  votesReset         (sem payload)
  rollingStarted     (sem payload)
  spectatorModeChanged { isSpectator: boolean }

ServerToClientEvents (servidor emite → cliente escuta)
  roomCreated        { roomId }
  roomJoined         { roomId, username, userId }
  userJoined         { user: PublicRoomUser }
  userLeft           { userId }
  voteSubmitted      { userId }
  votesReset         (sem payload)
  rollingStarted     (sem payload)
  rollingFinished    { revealedVotes, roomState }
  spectatorModeChanged { userId, isSpectator }
  roomStateUpdated   { roomState: PublicRoomState }
  roomStateSync      { roomState: PublicRoomState }
  socketError        { code: SocketErrorCode, message: string }

InterServerEvents
  ping               (sem payload)

SocketData (dados por socket no servidor)
  roomId: string
  userId: string
```

### Build e consumo

- Compilado para `dist/` com `declaration: true` (gera `.d.ts` + `.js` + `.d.ts.map`).
- O `package.json` expõe o campo `"exports"` com `"types"` e `"default"` apontando para `dist/`.
- No desenvolvimento local sem Docker, o Vite usa um alias que aponta diretamente para `packages/shared/src/index.ts`, evitando a necessidade de rebuild manual durante o `dev:local`.

**Formato de saída — CommonJS, não ESM:** o `tsconfig.json` usa `"module": "CommonJS"` e `"moduleResolution": "node"`. O `package.json` **não** declara `"type": "module"`. Isso é intencional: o backend é CommonJS e consome o pacote via `require('@scrumpoker/shared')`; o Node.js CommonJS resolve importações de diretório (`require('./constants')` → `./constants/index.js`) sem restrições. O resolvedor ESM do Node.js, por outro lado, rejeita importações de diretório — motivo pelo qual o pacote shared **não deve** ser convertido para ESM. O frontend nunca carrega o `dist/` (usa o alias Vite direto para `src/`), portanto o formato CommonJS não o afeta.

---

## 3. `backend` — API e WebSocket

**Stack:** Node.js 22, Fastify v5, Socket.IO v4, ioredis v5, Zod v3, TypeScript 5.

```
backend/
├── src/
│   ├── app.ts                          # Ponto de entrada: bootstrap do Fastify
│   ├── modules/
│   │   └── room/                       # Único módulo de domínio
│   │       ├── dto/
│   │       │   ├── join-room.dto.ts    # DTOs: JoinRoomDTO, CreateRoomDTO, VoteDTO, SpectatorModeDTO
│   │       │   └── username.dto.ts     # UsernameDTO com validação de tamanho via env
│   │       ├── repositories/
│   │       │   └── room.repository.ts  # Acesso ao Redis (CRUD de sala + sessões de socket)
│   │       ├── routes/
│   │       │   └── room.routes.ts      # Rotas HTTP: GET /health, POST /rooms
│   │       ├── services/
│   │       │   ├── room.service.ts     # Lógica de negócio principal
│   │       │   └── room.mapper.ts      # Funções puras de transformação de dados
│   │       ├── sockets/
│   │       │   └── room.socket.ts      # Registro dos handlers de eventos Socket.IO
│   │       └── types/
│   │           └── room.errors.ts      # Classe RoomError e fábrica ROOM_ERRORS
│   └── shared/
│       ├── config/
│       │   └── env.ts                  # Leitura e validação de variáveis de ambiente com Zod
│       ├── plugins/
│       │   ├── cors.plugin.ts          # Plugin Fastify para CORS
│       │   ├── redis.plugin.ts         # Plugin Fastify: cria cliente Redis e decora instância
│       │   └── socket-io.plugin.ts     # Plugin Fastify: cria servidor Socket.IO + Redis Adapter
│       └── redis/
│           └── redis.client.ts         # Factory de cliente ioredis
├── Dockerfile                          # Build multi-stage: builder (tsc) + runner (node)
├── package.json
└── tsconfig.json                       # target CommonJS, outDir: ./dist
```

### `src/app.ts` — Bootstrap

```typescript
const fastify = Fastify({ logger: env.NODE_ENV !== 'test' });

await fastify.register(corsPlugin);    // CORS com origem configurável
await fastify.register(redisPlugin);   // decora fastify.redis
await fastify.register(socketIoPlugin); // decora fastify.io

await registerRoomRoutes(fastify);     // HTTP
registerRoomSockets(fastify);          // WebSocket
```

A ordem importa: `redisPlugin` deve preceder `socketIoPlugin` porque o adapter do Socket.IO usa dois clientes Redis (pub/sub) criados a partir do mesmo factory.

### `shared/config/env.ts` — Variáveis de Ambiente

Usa Zod para validar e transformar variáveis no startup. Falha com mensagem clara se qualquer variável estiver ausente ou inválida.

| Variável | Tipo | Descrição |
|---|---|---|
| `NODE_ENV` | `'development' \| 'production' \| 'test'` | Ambiente de execução |
| `PORT` | `number` | Porta do servidor HTTP |
| `REDIS_URL` | `string` | URL de conexão com Redis |
| `CORS_ORIGIN` | `string` | Origem permitida pelo CORS |
| `ROLL_ANIMATION_MS` | `number` | Duração da animação de roll em ms |
| `MAX_USERS` | `number` | Limite de usuários ativos por sala |
| `MAX_USERNAME_LENGTH` | `number` | Tamanho máximo do nome de usuário |
| `SOCKET_PATH` | `string` | Caminho do endpoint Socket.IO (ex: `/socket.io`) |

### `shared/plugins/` — Plugins Fastify

Todos os plugins seguem o padrão `fastify-plugin` (`fp(...)`) para que as decorações (`fastify.redis`, `fastify.io`) sejam visíveis em todo o escopo da instância.

- **`cors.plugin.ts`** — registra `@fastify/cors` com a origem definida em `env.CORS_ORIGIN`.
- **`redis.plugin.ts`** — cria um cliente Redis via `createRedisClient()`, faz ping de verificação, decora como `fastify.redis` e encerra na hook `onClose`.
- **`socket-io.plugin.ts`** — cria o `SocketIOServer` com tipagem forte de `@scrumpoker/shared`, configura o Redis Adapter (`@socket.io/redis-adapter`) com dois clientes separados (pub/sub) e decora como `fastify.io`. Tipos do servidor são parametrizados com `ClientToServerEvents`, `ServerToClientEvents`, `InterServerEvents` e `SocketData`.

### `modules/room/` — Módulo de Domínio

#### DTOs (`dto/`)

Os DTOs são classes com construtor privado e método estático `converter(data: unknown)`. Eles validam e parseiam payloads brutos **sem** usar Zod (validação manual com type guards), lançando `RoomError` em caso de falha.

| Classe | Valida |
|---|---|
| `UsernameDTO` | string não vazia, respeitando `MAX_USERNAME_LENGTH` |
| `JoinRoomDTO` | `username` (via `UsernameDTO`), `roomId` e `userId` não vazios |
| `CreateRoomDTO` | nenhum campo (sala sem parâmetros) |
| `VoteDTO` | `vote` deve ser string |
| `SpectatorModeDTO` | `isSpectator` deve ser boolean |

#### Repositório (`repositories/room.repository.ts`)

Encapsula **toda** a lógica de acesso ao Redis. Não contém lógica de negócio.

Prefixos das chaves Redis:

| Prefixo | Chave | Conteúdo |
|---|---|---|
| `room:` | `room:{roomId}` | `RoomState` serializado como JSON |
| `socket:` | `socket:{socketId}` | `SocketSession` serializado como JSON |
| `roll:` | `roll:{roomId}` | `'pending'` enquanto animação de roll está ativa |

Métodos:

- `createRoom / saveRoom / getRoom / deleteRoom` — CRUD de salas.
- `saveSocketSession / getSocketSession / deleteSocketSession` — mapeamento `socketId → { roomId, userId }`.
- `scheduleRollFinish / clearRollFinish / consumeRollFinish / hasPendingRoll` — controle de idempotência do roll (usa `GETDEL` para consumo atômico).

#### Serviço (`services/room.service.ts`)

Contém toda a lógica de negócio. Depende de `RoomRepository` (acesso a dados) e `Server` do Socket.IO (broadcast). Nunca acessa o Redis diretamente — sempre via repositório.

**Métodos públicos:**

| Método | Descrição |
|---|---|
| `createRoom(dto)` | Gera `roomId` com `nanoid(10)`, persiste sala vazia na fase `idle` |
| `joinRoom(dto, socketId)` | Reconecta usuário existente ou cria novo; verifica limite `MAX_USERS` (apenas não-espectadores contam) |
| `leaveRoom(socketId)` | Remove usuário da sala; exclui sala do Redis se ficar vazia |
| `submitVote(socketId, dto)` | Registra voto; avança fase para `voting`; em fase `revealed` marca `revotedAfterReveal = true` |
| `resetVotes(socketId)` | Limpa votos, zera `revealedVotes`, retorna para fase `idle` |
| `startRolling(socketId)` | Avança para fase `rolling`, agenda `finishRolling` via `setTimeout` |
| `finishRolling(roomId)` | Avança para fase `revealed`, consolida `revealedVotes`, emite `rollingFinished` |
| `changeSpectatorMode(socketId, dto)` | Alterna modo espectador; espectadores que voltam a votar são bloqueados se sala atingir o limite |

**Máquina de estados de fase:**

```
idle ──── voto enviado ──────────────────► voting
idle / voting ──── rollingStarted ──────► rolling
rolling ──── finishRolling (após delay) ► revealed
revealed ──── votesReset ────────────────► idle
revealed ──── voto enviado ─────────────► revealed (revotedAfterReveal = true)
```

**Privados:**
- `broadcastState(room, revealVotes?)` — emite `roomStateUpdated` para todos na sala.
- `getPublicState(room, revealVotes?)` — transforma `RoomState` em `PublicRoomState`.
- `getSession / getRoomOrThrow / getUserOrThrow` — helpers de guarda com lançamento de `RoomError`.

#### Mapper (`services/room.mapper.ts`)

Funções puras sem efeitos colaterais:

- `toPublicUser(user, revealVote)` — converte `RoomUser` para `PublicRoomUser`; esconde o voto se `revealVote` for false ou se `revotedAfterReveal` for true.
- `toPublicRoomState(room, revealVotes)` — converte `RoomState` para `PublicRoomState` chamando `toPublicUser` para cada usuário.
- `pickRandomAvatar(existing)` — seleciona avatar não usado; se todos estiverem em uso, escolhe aleatoriamente da lista completa.
- `isValidVote(vote, allowed)` — type guard que valida se `vote` pertence a `VOTE_VALUES`.

#### Socket Handler (`sockets/room.socket.ts`)

Registra todos os listeners de eventos Socket.IO na conexão. Para cada evento:
1. Parseia o payload com o DTO correspondente.
2. Chama o método de serviço adequado.
3. Em caso de `RoomError`, emite `socketError` de volta apenas para o socket remetente.

Eventos tratados: `roomJoined`, `voteSubmitted`, `votesReset`, `rollingStarted`, `spectatorModeChanged`, `disconnect`.

No evento `roomJoined`, além de chamar `joinRoom`, o handler:
- Salva `socket.data.roomId` e `socket.data.userId`.
- Adiciona o socket ao room do Socket.IO (`socket.join(roomId)`).
- Emite `roomStateSync` e `roomJoined` de volta ao socket.

#### Erros (`types/room.errors.ts`)

```typescript
class RoomError extends Error {
  constructor(public readonly code: SocketErrorCode, message: string) { ... }
}

const ROOM_ERRORS = {
  notFound: ()         => new RoomError('ROOM_NOT_FOUND', ...),
  full: (max)          => new RoomError('ROOM_FULL', ...),
  invalidPhase: ()     => new RoomError('INVALID_PHASE', ...),
  invalidVote: ()      => new RoomError('INVALID_VOTE', ...),
  invalidPayload: (msg)=> new RoomError('INVALID_PAYLOAD', msg),
}
```

Os códigos de erro são os mesmos definidos em `SOCKET_ERROR_CODES` no pacote compartilhado.

### Rotas HTTP (`routes/room.routes.ts`)

| Método | Path | Descrição |
|---|---|---|
| `GET` | `/health` | Retorna `{ status: 'ok' }` |
| `POST` | `/rooms` | Cria uma sala; retorna `{ roomId: string }` com status 201 |

### Dockerfile do Backend

Build multi-stage:
1. **`builder`** (node:22-alpine) — instala dependências, compila `@scrumpoker/shared` e depois `backend`.
2. **`runner`** (node:22-alpine) — instala apenas dependências de produção (`--omit=dev`), copia `dist/` de ambos os pacotes, executa `node dist/app.js`.

---

## 4. `frontend` — SPA React

**Stack:** React 18, TypeScript 5, Vite 6, Tailwind CSS 3, Socket.IO Client 4, react-router-dom 7, react-i18next 15, Zod 3.

```
frontend/
├── src/
│   ├── main.tsx                   # Ponto de entrada: monta React com I18nextProvider
│   ├── App.tsx                    # BrowserRouter com duas rotas
│   ├── index.css                  # @tailwind base/components/utilities + body base
│   ├── vite-env.d.ts              # Tipagem de import.meta.env
│   ├── config/
│   │   └── env.ts                 # Leitura e validação de VITE_* com Zod
│   ├── pages/
│   │   ├── Home/
│   │   │   ├── index.tsx          # Página inicial: cria sala e conecta socket
│   │   │   └── components/
│   │   │       ├── HomeLogo.tsx   # Título com gradiente dourado (casino)
│   │   │       └── CreateRoomButton.tsx  # Botão que abre o modal de nome
│   │   └── VotingRoom/
│   │       ├── index.tsx          # Página da sala: orquestra estado e UI
│   │       ├── components/
│   │       │   ├── UsersGrid.tsx      # Grid responsivo de UserCards (filtra espectadores)
│   │       │   ├── UserCard.tsx       # Card de usuário: avatar, slot animation ou polegar
│   │       │   ├── SlotAnimation.tsx  # Círculo animado com useSlotAnimation
│   │       │   ├── VotingButtons.tsx  # Botões para cada valor de VOTE_VALUES
│   │       │   ├── RoomControls.tsx   # Botões Reset e Roll
│   │       │   └── SpectatorButton.tsx # Toggle modo espectador (fixo no canto)
│   │       └── hooks/
│   │           ├── useRoomSocket.ts   # Hook principal: estado da sala + emissores
│   │           └── useSlotAnimation.ts # Animação de slot com requestAnimationFrame
│   └── shared/
│       ├── atoms/                 # Componentes primitivos sem lógica de negócio
│       │   ├── Avatar/            # Exibe emoji mapeado de AvatarKey com tamanhos sm/md/lg
│       │   ├── Button/            # Botão com variantes: primary | secondary | ghost
│       │   ├── Input/             # Input com suporte a erro e estilo casino
│       │   └── Modal/             # Overlay com backdrop; fecha ao clicar fora
│       ├── molecules/             # Componentes com lógica simples, compostos de atoms
│       │   ├── LanguageSelector/  # <select> de idiomas lendo env.supportedLocales
│       │   └── GoogleAdSlot/      # Injeção lazy do script AdSense + tag <ins>
│       ├── organisms/             # Componentes com lógica de formulário / estado interno
│       │   └── JoinNameModal/     # Modal de entrada de nome: valida, aceita Enter
│       ├── services/
│       │   ├── socketService.ts   # Singleton de AppSocket; connect/disconnect/get
│       │   └── roomApiService.ts  # fetch POST /rooms; retorna { roomId }
│       ├── utils/
│       │   └── session.ts         # sessionStorage: saveSession / getSession / clearSession
│       └── i18n/
│           ├── index.ts           # Inicializa i18next com LanguageDetector + 3 locales
│           └── locales/
│               ├── en/common.json
│               ├── pt-BR/common.json
│               └── es/common.json
├── index.html                     # Template Vite com <div id="root">
├── vite.config.ts                 # Plugin React + alias @scrumpoker/shared → src ts
├── tailwind.config.ts             # Tema casino (cores, fontes, sombras, animações)
├── postcss.config.js              # tailwindcss + autoprefixer
├── tsconfig.json                  # noEmit: true, jsx: react-jsx, moduleResolution: bundler
├── nginx.conf                     # try_files $uri $uri/ /index.html (SPA fallback)
└── Dockerfile                     # Multi-stage: builder (Vite build) + runner (nginx:alpine)
```

### Roteamento (`App.tsx`)

```
/              → HomePage
/room/:roomId  → VotingRoomPage
```

### `config/env.ts` — Variáveis de Ambiente do Frontend

Validadas com Zod em `import.meta.env` no startup.

| Variável | Tipo | Descrição |
|---|---|---|
| `VITE_API_URL` | URL | Endereço HTTP do backend |
| `VITE_SOCKET_URL` | URL | Endereço base do Socket.IO |
| `VITE_ROLL_ANIMATION_MS` | `number` | Duração da animação de slot em ms |
| `VITE_DEFAULT_LOCALE` | `string` | Idioma padrão (ex: `en`) |
| `VITE_SUPPORTED_LOCALES` | `string` | Lista CSV de idiomas (ex: `en,pt-BR,es`) |
| `VITE_MAX_USERS` | `number` | Limite de usuários (exibido em mensagem de erro) |
| `VITE_MAX_USERNAME_LENGTH` | `number` | Limite de caracteres do nome |
| `VITE_GOOGLE_ADS_CLIENT` | `string?` | `ca-pub-XXXXXXXX` (opcional) |
| `VITE_GOOGLE_ADS_SLOT_HOME` | `string?` | Slot de anúncio da Home (opcional) |
| `VITE_GOOGLE_ADS_SLOT_ROOM` | `string?` | Slot de anúncio da Sala (opcional) |

`supportedLocales` é derivado de `VITE_SUPPORTED_LOCALES.split(',')` e adicionado ao objeto resultante.

### `HomePage` — Fluxo de Criação de Sala

1. Usuário clica em "Criar Sala" → abre `JoinNameModal`.
2. Ao confirmar o nome: gera `userId` com `nanoid(12)`, chama `POST /rooms`, salva sessão em `sessionStorage`, conecta o socket e emite `roomJoined`.
3. Aguarda evento `roomStateSync` do servidor (timeout de 5s); em caso de erro, exibe mensagem traduzida.
4. Navega para `/room/{roomId}` via `react-router-dom`.

### `VotingRoomPage` — Fluxo de Entrada na Sala

1. Ao montar, lê sessão do `sessionStorage`. Se existir, emite `roomJoined` diretamente.
2. Se não houver sessão, exibe `JoinNameModal` para coleta do nome.
3. Monitora `socketError`: se `ROOM_FULL`, abre o modal com mensagem de sala cheia.
4. `currentUser` é derivado por `useMemo` buscando o usuário da sessão no `roomState.users`.
5. Espectadores veem apenas a grid; usuários ativos veem também `VotingButtons` e `RoomControls`.

### `useRoomSocket` — Hook de Estado em Tempo Real

Único ponto de integração Socket.IO no frontend. Recebe e processa todos os eventos do servidor:

| Evento recebido | Ação no estado |
|---|---|
| `roomStateSync` | Inicializa `roomState` |
| `roomStateUpdated` | Atualiza `roomState` |
| `rollingFinished` | Atualiza `roomState` com votos revelados |
| `votesReset` | Aplica reset otimista local sem aguardar `roomStateUpdated` |
| `socketError` | Expõe `socketError` para a página tratar |

Retorna callbacks tipados: `joinRoom`, `submitVote`, `resetVotes`, `startRolling`, `toggleSpectator`.

`isRolling` é derivado de `roomState?.phase === 'rolling'`.

O retorno do hook é memoizado com `useMemo` para estabilizar referências.

### `useSlotAnimation` — Animação de Slot

Usa `requestAnimationFrame` para ciclar por `VOTE_VALUES` com easing cúbico (`1 - (1 - t)³`) durante `VITE_ROLL_ANIMATION_MS` ms. Quando `revealed && finalVote`, exibe o valor final e para a animação. Adiciona a classe CSS `animate-slot-blur` (keyframe de blur 0→2px pulsando) enquanto anima.

### `shared/services/socketService.ts` — Singleton de Socket

```typescript
let socket: AppSocket | null = null;
export function getSocket(): AppSocket { /* cria se nulo */ }
export function connectSocket(): AppSocket { /* conecta se desconectado */ }
export function disconnectSocket(): void { /* desconecta se conectado */ }
```

`AppSocket` é tipado como `Socket<ServerToClientEvents, ClientToServerEvents>` de `@scrumpoker/shared`.

### `shared/utils/session.ts` — Persistência de Sessão

Armazena `username` e `userId` em `sessionStorage` (não `localStorage`), garantindo que ao fechar a aba a sessão seja perdida. Chaves: `scrumpoker:username`, `scrumpoker:userId`.

### Design System — Tema Casino

Tailwind CSS com tema custom em `tailwind.config.ts`:

| Token | Valor | Uso |
|---|---|---|
| `casino-bg` | `#0f1f17` | Fundo principal (verde escuro) |
| `casino-surface` | `#1a2e24` | Fundo de cards e modais |
| `casino-green` | `#2d6a4f` | Bordas e elementos secundários |
| `casino-gold` | `#c9a84c` | Cor de destaque / botão primário |
| `casino-goldMuted` | `#8b7355` | Gradiente inferior do logo |
| `casino-text` | `#e8efe9` | Texto principal |
| `casino-muted` | `#9bb5a3` | Texto secundário |
| `font-display` | `Georgia, serif` | Título principal (HomeLogo) |
| `shadow-casino` | `0 8px 24px rgba(0,0,0,.35)` | Sombra de cards e modais |
| `animate-slot-blur` | keyframe blur 0→2px | Animação dos slots durante roll |

`index.css` aplica as classes base ao `body`:
```css
body { @apply bg-casino-bg text-casino-text antialiased min-h-screen; }
```

### Hierarquia de Componentes (`shared/`)

Seguido o padrão Atomic Design adaptado:

- **Atoms** (`shared/atoms/`) — primitivos sem lógica de negócio: `Avatar`, `Button`, `Input`, `Modal`.
- **Molecules** (`shared/molecules/`) — composição de atoms com lógica simples: `LanguageSelector`, `GoogleAdSlot`.
- **Organisms** (`shared/organisms/`) — composição de molecules/atoms com estado interno: `JoinNameModal`.
- **Pages** (`pages/`) — orquestram organisms, hooks e serviços.

Cada componente em `shared/` tem um `index.ts` que re-exporta o componente principal para imports limpos.

### Internacionalização (`shared/i18n/`)

- Biblioteca: `i18next` + `react-i18next` + `i18next-browser-languagedetector`.
- Recursos carregados staticamente (sem lazy loading) em 3 idiomas: `en`, `pt-BR`, `es`.
- Namespace padrão: `common`.
- Detecção de idioma: `localStorage` → `navigator`, com cache em `localStorage`.
- Fallback: `VITE_DEFAULT_LOCALE`.

Chaves de tradução disponíveis (`locales/{lang}/common.json`):

```
app.title, home.createRoom,
modal.usernamePlaceholder, modal.create, modal.join,
modal.usernameRequired, modal.usernameTooLong,
room.reset, room.roll, room.spectator, room.spectatorActive,
error.roomFull, error.generic,
language.label
```

### Dockerfile do Frontend

Build multi-stage:
1. **`builder`** (node:22-alpine) — recebe `ARG` para todas as variáveis `VITE_*` (necessário porque o Vite as incorpora em tempo de build), compila `@scrumpoker/shared` e depois o frontend com `vite build`.
2. **`runner`** (nginx:alpine) — copia `frontend/dist` para o diretório de arquivos estáticos do Nginx e usa o `nginx.conf` customizado com suporte a SPA (`try_files`).

---

## 5. `e2e` — Testes End-to-End

**Stack:** Playwright v1.50, TypeScript 5.

```
e2e/
├── playwright.config.ts   # Configuração: 1 worker, sem paralelismo, Chromium
├── specs/
│   ├── create-room.spec.ts  # Criação de sala, redirecionamento e troca de idioma
│   ├── i18n.spec.ts         # Troca de idioma (pt-BR, en, es)
│   ├── vote.spec.ts         # Submissão de voto e exibição do polegar
│   └── roll.spec.ts         # Roll completo: voto → roll → reveal → reset
└── Dockerfile               # Imagem playwright:v1.50-jammy, instala deps e roda testes
```

### Configuração (`playwright.config.ts`)

- `baseURL`: lido de `E2E_BASE_URL` (padrão: `http://localhost:5173`).
- `fullyParallel: false`, `workers: 1` — testes sequenciais (evita conflitos de sala compartilhada).
- `retries: 0` — sem retentativas.
- Apenas o projeto `chromium` (Desktop Chrome).

### Specs

| Arquivo | Cenários |
|---|---|
| `create-room.spec.ts` | Criar sala e redirecionar; entrar em sala via URL direta; trocar idioma na home |
| `i18n.spec.ts` | Verificar rótulo do botão em pt-BR, en e es |
| `vote.spec.ts` | Votar em um valor e confirmar exibição do polegar (👍) sem revelar o voto |
| `roll.spec.ts` | Votar → roll → confirmar revelação → reset e verificar estado limpo |

Os seletores usam regex multilíngue (ex: `/create room|criar sala|crear sala/i`) para funcionar com qualquer locale configurado.

### Dockerfile E2E

Usa a imagem oficial `mcr.microsoft.com/playwright:v1.50.0-jammy`, instala apenas as dependências do workspace `e2e` e executa `npx playwright test`.

---

## 6. `terraform` — Infraestrutura AWS

```
terraform/
├── main.tf          # Raiz: provider AWS + composição dos módulos
├── variables.tf     # Variáveis de entrada da raiz
├── outputs.tf       # Outputs: ALB DNS, URLs de ECR, Redis URL (sensitive)
├── environments/
│   ├── dev/
│   │   ├── main.tf          # Chama o módulo raiz com environment="dev"
│   │   ├── variables.tf     # Mesmas variáveis sem defaults (obrigatório terraform.tfvars)
│   │   └── terraform.tfvars.example
│   └── prod/
│       ├── main.tf          # Chama o módulo raiz com environment="prod"
│       ├── variables.tf
│       └── terraform.tfvars.example
└── modules/
    ├── vpc/          # VPC, 2 subnets públicas, 2 privadas, IGW, route tables
    ├── ecr/          # Repositórios ECR para backend e frontend
    ├── elasticache/  # Cluster Redis (ElastiCache), security group, subnet group
    ├── alb/          # ALB, target group, listener HTTP na porta 80, security group
    └── ecs/          # Cluster ECS Fargate, task definitions, services para backend e frontend
```

### Padrão de Módulos

Cada módulo em `terraform/modules/` é autocontido com `variable`, `resource` e `output` dentro do mesmo `main.tf`. Não há `variables.tf` ou `outputs.tf` separados nos módulos — tudo em `main.tf`.

### Fluxo de Módulos (`terraform/main.tf`)

```
vpc   ──► alb   ──► ecs
      ──► elasticache ──►
ecr   ──────────────────► ecs
```

O módulo `ecs` recebe: VPC/subnets, security group do ALB, ARN do target group, URLs das imagens ECR, URL do Redis e todas as variáveis de configuração da aplicação.

### Módulos — Responsabilidades

| Módulo | Recursos AWS |
|---|---|
| `vpc` | `aws_vpc`, `aws_subnet` (×4), `aws_internet_gateway`, `aws_route_table`, `aws_route_table_association` |
| `ecr` | `aws_ecr_repository` para `backend` e `frontend` |
| `elasticache` | `aws_security_group`, `aws_elasticache_subnet_group`, `aws_elasticache_cluster` (Redis 7, 1 nó) |
| `alb` | `aws_security_group`, `aws_lb`, `aws_lb_target_group`, `aws_lb_listener` (HTTP:80) |
| `ecs` | `aws_ecs_cluster`, `aws_ecs_task_definition` (×2), `aws_ecs_service` (×2, Fargate) |

### Ambientes

O diretório `terraform/environments/{dev,prod}` funciona como instância isolada do módulo raiz. Para usar:

```bash
cd terraform/environments/dev
cp terraform.tfvars.example terraform.tfvars
# editar terraform.tfvars com os valores do ambiente
terraform init
terraform plan
terraform apply
```

### Outputs da Raiz

| Output | Descrição |
|---|---|
| `alb_dns_name` | DNS público do ALB (ponto de entrada da aplicação) |
| `redis_url` | URL interna do Redis (marcada como `sensitive`) |
| `backend_ecr_url` | URL do repositório ECR do backend |
| `frontend_ecr_url` | URL do repositório ECR do frontend |

---

## 7. Docker Compose

### `docker-compose.yml` — Desenvolvimento

Três serviços: `redis`, `backend`, `frontend`. O backend espera o Redis estar saudável (healthcheck com `redis-cli ping`). O frontend espera o backend estar iniciado. Variáveis de ambiente lidas do arquivo `.env` na raiz, com o frontend recebendo `VITE_*` como `build.args` (incorporados em tempo de build).

### `docker-compose.test.yml` — Testes E2E

Quatro serviços: `redis`, `backend`, `frontend`, `e2e`. As variáveis são hardcoded (não dependem de `.env`). O serviço `e2e` acessa o frontend via rede interna Docker (`http://frontend`). O comando ideal é:

```bash
docker compose -f docker-compose.test.yml up --abort-on-container-exit
```

---

## 8. Variáveis de Ambiente

Existem três arquivos de exemplo (os arquivos `.env` reais são ignorados pelo `.gitignore`):

| Arquivo | Para | Como usar |
|---|---|---|
| `.env.example` | Stack Docker (raiz) | `cp .env.example .env` |
| `backend/.env.example` | Backend local sem Docker | `cp backend/.env.example backend/.env` |
| `frontend/.env.example` | Frontend local sem Docker | `cp frontend/.env.example frontend/.env` |

**Regra:** nenhum valor deve ser hardcoded no código. Toda configuração chega via variável de ambiente validada na inicialização (Zod no backend e frontend).

---

## 9. TypeScript — Configuração por Workspace

| Workspace | `module` | `target` | `outDir` | `noEmit` |
|---|---|---|---|---|
| `shared` | ESNext | ES2022 | `./dist` | não |
| `backend` | CommonJS | ES2022 | `./dist` | não |
| `frontend` | ESNext | ES2022 | — | sim (Vite faz o bundle) |

Todos os workspaces usam `strict: true`, `noImplicitAny`, `strictNullChecks`, `noUnusedLocals` e `noUnusedParameters`. O lint é `tsc --noEmit`.

---

## 10. Padrões e Convenções

### Organização de Código

- **Sem barrel files na raiz** — cada workspace exporta apenas o necessário. No `shared`, o `src/index.ts` é o único barrel.
- **Classes com construtor privado + `converter` estático** — padrão usado em todos os DTOs do backend para parsing seguro de dados externos.
- **Funções puras nos mappers** — `room.mapper.ts` nunca acessa estado externo; apenas transforma objetos.
- **Hooks como interface de domínio** — `useRoomSocket` encapsula toda a lógica Socket.IO; as páginas não manipulam o socket diretamente.

### Tratamento de Erros

- **Backend HTTP:** `RoomError` é capturado nas rotas e retornado como `400` com `{ code, message }`.
- **Backend WebSocket:** `RoomError` é capturado nos handlers e emitido como evento `socketError` ao socket remetente.
- **Frontend:** erros de socket são capturados via `socketError` no `useRoomSocket` e exibidos na UI pela página correspondente.

### Nomenclatura

- Arquivos TypeScript/TSX em `kebab-case` com sufixo descritivo: `.dto.ts`, `.service.ts`, `.repository.ts`, `.plugin.ts`, `.routes.ts`, `.socket.ts`, `.mapper.ts`, `.errors.ts`, `.hook.ts` (exceto hooks React que seguem `use*.ts`).
- Componentes React exportados como função nomeada em `PascalCase`.
- Variáveis de ambiente do Vite sempre prefixadas com `VITE_`.

### Segurança de Tipos

- O servidor Socket.IO é parametrizado com os 4 tipos de `@scrumpoker/shared`: `ClientToServerEvents`, `ServerToClientEvents`, `InterServerEvents`, `SocketData`.
- O cliente Socket.IO no frontend é tipado como `Socket<ServerToClientEvents, ClientToServerEvents>`.
- Isso garante que eventos com payloads errados sejam capturados em tempo de compilação.

### Adição de Novos Módulos no Backend

Para criar um novo módulo, seguir a estrutura de `modules/room/`:
```
modules/{nome}/
├── dto/          # Validação de entrada
├── repositories/ # Acesso a dados
├── routes/       # Rotas HTTP (se necessário)
├── services/     # Lógica de negócio
├── sockets/      # Handlers WebSocket (se necessário)
└── types/        # Erros e tipos internos do módulo
```
Registrar rotas em `app.ts` analogamente ao `registerRoomRoutes` / `registerRoomSockets`.

### Adição de Novos Componentes no Frontend

- Componente reutilizável sem lógica de negócio → `shared/atoms/`.
- Composição de atoms com lógica leve → `shared/molecules/`.
- Componente com estado interno significativo → `shared/organisms/`.
- Componente específico de uma página → `pages/{Page}/components/`.
- Lógica com efeitos colaterais ou estado → `pages/{Page}/hooks/`.
- Criar `index.ts` para re-exportar o componente quando estiver em `shared/`.

### Adição de Novos Idiomas

1. Criar `frontend/src/shared/i18n/locales/{lang}/common.json` com todas as chaves traduzidas.
2. Importar o JSON em `shared/i18n/index.ts` e adicioná-lo ao objeto `resources`.
3. Adicionar o locale à variável de ambiente `VITE_SUPPORTED_LOCALES` (e ao `docker-compose.yml`).

### Adição de Novos Eventos Socket.IO

1. Declarar o payload e adicionar à interface `ClientToServerEvents` ou `ServerToClientEvents` em `packages/shared/src/events/index.ts`.
2. Compilar o shared: `npm run build -w @scrumpoker/shared`.
3. Implementar o handler em `backend/src/modules/room/sockets/room.socket.ts`.
4. Consumir o evento no frontend via `useRoomSocket` (adicionar listener no `useEffect`, emitir via callback).
