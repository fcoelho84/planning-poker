import fp from 'fastify-plugin';
import { Server as SocketIOServer } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import type { FastifyPluginAsync } from 'fastify';
import type {
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketData,
} from '@scrumpoker/shared';
import { env } from '../config/env';
import { createRedisClient } from '../redis/redis.client';

declare module 'fastify' {
  interface FastifyInstance {
    io: SocketIOServer<
      ClientToServerEvents,
      ServerToClientEvents,
      InterServerEvents,
      SocketData
    >;
  }
}

const socketIoPlugin: FastifyPluginAsync = async (fastify) => {
  const pubClient = createRedisClient();
  const subClient = pubClient.duplicate();

  const io = new SocketIOServer<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >(fastify.server, {
    path: env.SOCKET_PATH,
    cors: {
      origin: env.CORS_ORIGIN,
      credentials: true,
    },
  });

  io.adapter(createAdapter(pubClient, subClient));

  fastify.decorate('io', io);

  fastify.addHook('onClose', async () => {
    await io.close();
    await pubClient.quit();
    await subClient.quit();
  });
};

export default fp(socketIoPlugin, { name: 'socket-io' });
