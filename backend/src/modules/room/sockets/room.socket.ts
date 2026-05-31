import type { FastifyInstance } from 'fastify';
import type { Socket } from 'socket.io';
import {
  JoinRoomDTO,
  SpectatorModeDTO,
  VoteDTO,
} from '../dto/join-room.dto';
import { RoomRepository } from '../repositories/room.repository';
import { RoomService } from '../services/room.service';
import { RoomError } from '../types/room.errors';

type AppSocket = Socket<
  import('@scrumpoker/shared').ClientToServerEvents,
  import('@scrumpoker/shared').ServerToClientEvents,
  import('@scrumpoker/shared').InterServerEvents,
  import('@scrumpoker/shared').SocketData
>;

function emitError(socket: AppSocket, error: RoomError): void {
  socket.emit('socketError', {
    code: error.code,
    message: error.message,
  });
}

export function registerRoomSockets(fastify: FastifyInstance): void {
  const repository = new RoomRepository(fastify.redis);
  const roomService = new RoomService(repository, fastify.io);

  fastify.io.on('connection', (socket: AppSocket) => {
    socket.on('roomJoined', async (payload) => {
      try {
        const dto = JoinRoomDTO.converter(payload);
        const result = await roomService.joinRoom(dto, socket.id);

        socket.data.roomId = dto.roomId;
        socket.data.userId = dto.userId;
        await socket.join(dto.roomId);

        socket.emit('roomStateSync', { roomState: result.roomState });
        socket.emit('roomJoined', {
          roomId: dto.roomId,
          username: dto.username,
          userId: dto.userId,
        });
      } catch (error) {
        if (error instanceof RoomError) {
          emitError(socket, error);
        }
      }
    });

    socket.on('voteSubmitted', async (payload) => {
      try {
        const dto = VoteDTO.converter(payload);
        await roomService.submitVote(socket.id, dto);
      } catch (error) {
        if (error instanceof RoomError) {
          emitError(socket, error);
        }
      }
    });

    socket.on('votesReset', async () => {
      try {
        await roomService.resetVotes(socket.id);
      } catch (error) {
        if (error instanceof RoomError) {
          emitError(socket, error);
        }
      }
    });

    socket.on('rollingStarted', async () => {
      try {
        await roomService.startRolling(socket.id);
      } catch (error) {
        if (error instanceof RoomError) {
          emitError(socket, error);
        }
      }
    });

    socket.on('spectatorModeChanged', async (payload) => {
      try {
        const dto = SpectatorModeDTO.converter(payload);
        await roomService.changeSpectatorMode(socket.id, dto);
      } catch (error) {
        if (error instanceof RoomError) {
          emitError(socket, error);
        }
      }
    });

    socket.on('disconnect', () => {
      void roomService.leaveRoom(socket.id);
    });
  });
}
