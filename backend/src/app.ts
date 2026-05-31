import Fastify from 'fastify';
import corsPlugin from './shared/plugins/cors.plugin';
import redisPlugin from './shared/plugins/redis.plugin';
import socketIoPlugin from './shared/plugins/socket-io.plugin';
import { env } from './shared/config/env';
import { registerRoomRoutes } from './modules/room/routes/room.routes';
import { registerRoomSockets } from './modules/room/sockets/room.socket';

async function bootstrap(): Promise<void> {
  const fastify = Fastify({
    logger: env.NODE_ENV !== 'test',
  });

  await fastify.register(corsPlugin);
  await fastify.register(redisPlugin);
  await fastify.register(socketIoPlugin);

  await registerRoomRoutes(fastify);
  registerRoomSockets(fastify);

  await fastify.listen({ port: env.PORT, host: '0.0.0.0' });
}

bootstrap().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
