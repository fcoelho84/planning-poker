import { nanoid } from 'nanoid';
import {
  VOTE_VALUES,
  type PublicRoomState,
  type PublicRoomUser,
  type RoomState,
  type RoomUser,
  type VoteValue,
} from '@scrumpoker/shared';
import type { Server } from 'socket.io';
import type {
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketData,
} from '@scrumpoker/shared';
import { env } from '../../../shared/config/env';
import type { RoomRepository } from '../repositories/room.repository';
import { CreateRoomDTO, JoinRoomDTO, SpectatorModeDTO, VoteDTO } from '../dto/join-room.dto';
import { isValidVote, pickRandomAvatar, toPublicRoomState, toPublicUser } from './room.mapper';
import { ROOM_ERRORS, RoomError } from '../types/room.errors';

type AppSocketServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

export class RoomService {
  constructor(
    private readonly repository: RoomRepository,
    private readonly io: AppSocketServer,
  ) {}

  async createRoom(_dto: CreateRoomDTO): Promise<{ roomId: string }> {
    const roomId = nanoid(10);

    const room: RoomState = {
      id: roomId,
      phase: 'idle',
      users: [],
      revealedVotes: {},
    };

    await this.repository.createRoom(room);

    return { roomId };
  }

  async joinRoom(
    dto: JoinRoomDTO,
    socketId: string,
  ): Promise<{ roomState: PublicRoomState; user: PublicRoomUser }> {
    const room = await this.repository.getRoom(dto.roomId);

    if (!room) {
      throw ROOM_ERRORS.notFound();
    }

    const existing = room.users.find((user) => user.id === dto.userId);
    if (existing) {
      existing.socketId = socketId; // atualiza socket atual do usuário
      await this.repository.saveRoom(room); // persiste para que leaveRoom do socket antigo não remova
      await this.repository.saveSocketSession(socketId, {
        roomId: dto.roomId,
        userId: dto.userId,
      });

      return {
        roomState: this.getPublicState(room),
        user: toPublicUser(existing, room.phase === 'revealed'),
      };
    }

    const activeUsers = room.users.filter((user) => !user.isSpectator);

    if (activeUsers.length >= env.MAX_USERS) {
      throw ROOM_ERRORS.full(env.MAX_USERS);
    }

    const newUser: RoomUser = {
      id: dto.userId,
      name: dto.username,
      avatarKey: pickRandomAvatar(room.users),
      hasVoted: false,
      vote: null,
      isSpectator: false,
      revotedAfterReveal: false,
      socketId,
    };

    room.users.push(newUser);
    await this.repository.saveRoom(room);
    await this.repository.saveSocketSession(socketId, {
      roomId: dto.roomId,
      userId: dto.userId,
    });

    const publicUser = toPublicUser(newUser, room.phase === 'revealed');

    this.io.to(dto.roomId).emit('userJoined', { user: publicUser });
    this.broadcastState(room, room.phase === 'revealed');

    return {
      roomState: this.getPublicState(room),
      user: publicUser,
    };
  }

  async leaveRoom(socketId: string): Promise<void> {
    const session = await this.repository.getSocketSession(socketId);
    if (!session) return;

    const room = await this.repository.getRoom(session.roomId);
    if (!room) {
      await this.repository.deleteSocketSession(socketId);
      return;
    }

    // Se o usuário já reconectou com um socket mais novo, descarta este disconnect antigo
    const user = room.users.find((u) => u.id === session.userId);
    if (user?.socketId && user.socketId !== socketId) {
      await this.repository.deleteSocketSession(socketId);
      return;
    }

    room.users = room.users.filter((u) => u.id !== session.userId);
    delete room.revealedVotes[session.userId];

    if (room.users.length === 0) {
      // Mantém a sala no Redis com TTL curto para o usuário poder dar refresh e voltar
      await this.repository.saveRoom(room, this.repository.emptyRoomTtl);
    } else {
      await this.repository.saveRoom(room);
      this.io.to(room.id).emit('userLeft', { userId: session.userId });
      this.broadcastState(room);
    }

    await this.repository.deleteSocketSession(socketId);
  }

  async submitVote(
    socketId: string,
    dto: VoteDTO,
  ): Promise<{ userId: string; roomState: PublicRoomState }> {
    const session = await this.getSession(socketId);
    const room = await this.getRoomOrThrow(session.roomId);
    const user = this.getUserOrThrow(room, session.userId);

    if (room.phase === 'rolling') {
      throw ROOM_ERRORS.invalidPhase();
    }

    if (!isValidVote(dto.vote, VOTE_VALUES)) {
      throw ROOM_ERRORS.invalidVote();
    }

    user.vote = dto.vote as VoteValue;
    user.hasVoted = true;

    if (room.phase === 'revealed') {
      // Re-vote: keep revealedVotes and phase intact; just mark this user
      user.revotedAfterReveal = true;
    } else {
      room.phase = 'voting';
    }

    await this.repository.saveRoom(room);

    this.io.to(room.id).emit('voteSubmitted', { userId: user.id });
    this.broadcastState(room);

    return { userId: user.id, roomState: this.getPublicState(room) };
  }

  async resetVotes(socketId: string): Promise<PublicRoomState> {
    const session = await this.getSession(socketId);
    const room = await this.getRoomOrThrow(session.roomId);

    room.phase = 'idle';
    room.revealedVotes = {};

    for (const user of room.users) {
      user.hasVoted = false;
      user.vote = null;
      user.revotedAfterReveal = false;
    }

    await this.repository.clearRollFinish(room.id);
    await this.repository.saveRoom(room);
    this.io.to(room.id).emit('votesReset');
    this.broadcastState(room);

    return this.getPublicState(room);
  }

  async startRolling(socketId: string): Promise<PublicRoomState> {
    const session = await this.getSession(socketId);
    const room = await this.getRoomOrThrow(session.roomId);

    if (room.phase === 'rolling') {
      throw ROOM_ERRORS.invalidPhase();
    }

    room.phase = 'rolling';
    await this.repository.saveRoom(room);
    await this.repository.scheduleRollFinish(room.id);

    this.io.to(room.id).emit('rollingStarted');
    this.broadcastState(room);

    setTimeout(() => {
      void this.finishRolling(room.id);
    }, env.ROLL_ANIMATION_MS);

    return this.getPublicState(room);
  }

  async finishRolling(roomId: string): Promise<void> {
    const room = await this.repository.getRoom(roomId);
    if (!room || room.phase !== 'rolling') {
      await this.repository.clearRollFinish(roomId);
      return;
    }

    await this.repository.consumeRollFinish(roomId);

    room.phase = 'revealed';
    room.revealedVotes = {};

    for (const user of room.users) {
      user.revotedAfterReveal = false;
      if (user.vote) {
        room.revealedVotes[user.id] = user.vote;
      }
    }

    await this.repository.saveRoom(room);

    const publicState = this.getPublicState(room, true);

    this.io.to(room.id).emit('rollingFinished', {
      revealedVotes: room.revealedVotes,
      roomState: publicState,
    });
    this.broadcastState(room, true);
  }

  async changeSpectatorMode(
    socketId: string,
    dto: SpectatorModeDTO,
  ): Promise<PublicRoomState> {
    const session = await this.getSession(socketId);
    const room = await this.getRoomOrThrow(session.roomId);
    const user = this.getUserOrThrow(room, session.userId);

    if (room.phase === 'rolling') {
      throw ROOM_ERRORS.invalidPhase();
    }

    if (!dto.isSpectator) {
      const activeUsers = room.users.filter(
        (item) => !item.isSpectator && item.id !== user.id,
      );
      if (activeUsers.length >= env.MAX_USERS) {
        throw ROOM_ERRORS.full(env.MAX_USERS);
      }
    }

    user.isSpectator = dto.isSpectator;

    if (dto.isSpectator) {
      user.hasVoted = false;
      user.vote = null;
      delete room.revealedVotes[user.id];
    }

    await this.repository.saveRoom(room);

    this.io.to(room.id).emit('spectatorModeChanged', {
      userId: user.id,
      isSpectator: user.isSpectator,
    });
    this.broadcastState(room);

    return this.getPublicState(room);
  }

  getPublicState(room: RoomState, revealVotes = false): PublicRoomState {
    const shouldReveal = revealVotes || room.phase === 'revealed';
    return toPublicRoomState(room, shouldReveal);
  }

  private broadcastState(room: RoomState, revealVotes = false): void {
    this.io.to(room.id).emit('roomStateUpdated', {
      roomState: this.getPublicState(room, revealVotes),
    });
  }

  private async getSession(socketId: string) {
    const session = await this.repository.getSocketSession(socketId);
    if (!session) {
      throw ROOM_ERRORS.invalidPayload('Socket session not found');
    }
    return session;
  }

  private async getRoomOrThrow(roomId: string): Promise<RoomState> {
    const room = await this.repository.getRoom(roomId);
    if (!room) {
      throw ROOM_ERRORS.notFound();
    }
    return room;
  }

  private getUserOrThrow(room: RoomState, userId: string): RoomUser {
    const user = room.users.find((item) => item.id === userId);
    if (!user) {
      throw ROOM_ERRORS.invalidPayload('User not found in room');
    }
    return user;
  }

  static isRoomError(error: unknown): error is RoomError {
    return error instanceof RoomError;
  }
}
