import type { FastifyInstance } from 'fastify';
import { CreateRoomDTO } from '../dto/join-room.dto';
import { RoomRepository } from '../repositories/room.repository';
import { RoomService } from '../services/room.service';
import { RoomError } from '../types/room.errors';

export async function registerRoomRoutes(fastify: FastifyInstance): Promise<void> {
  const repository = new RoomRepository(fastify.redis);
  const roomService = new RoomService(repository, fastify.io);

  fastify.get('/health', async () => {
    return { status: 'ok' };
  });

  fastify.post('/rooms', async (_request, reply) => {
    try {
      const dto = CreateRoomDTO.converter({});
      const result = await roomService.createRoom(dto);
      return reply.status(201).send(result);
    } catch (error) {
      if (error instanceof RoomError) {
        return reply.status(400).send({ code: error.code, message: error.message });
      }
      throw error;
    }
  });
}
