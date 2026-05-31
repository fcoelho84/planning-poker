import type Redis from 'ioredis';
import type { RoomState, SocketSession } from '@scrumpoker/shared';

const ROOM_PREFIX = 'room:';
const SOCKET_PREFIX = 'socket:';
const ROLL_PREFIX = 'roll:';

const ROOM_TTL_ACTIVE = 3600 * 2;  // 2 hora para salas com usuários
const ROOM_TTL_EMPTY = 300;    // 5 minutos para salas vazias (permite refresh)

export class RoomRepository {
  constructor(private readonly redis: Redis) {}

  private roomKey(roomId: string): string {
    return `${ROOM_PREFIX}${roomId}`;
  }

  private socketKey(socketId: string): string {
    return `${SOCKET_PREFIX}${socketId}`;
  }

  private rollKey(roomId: string): string {
    return `${ROLL_PREFIX}${roomId}`;
  }

  async createRoom(room: RoomState): Promise<void> {
    await this.redis.set(this.roomKey(room.id), JSON.stringify(room), 'EX', ROOM_TTL_ACTIVE);
  }

  async getRoom(roomId: string): Promise<RoomState | null> {
    const data = await this.redis.get(this.roomKey(roomId));
    if (!data) return null;
    return JSON.parse(data) as RoomState;
  }

  async saveRoom(room: RoomState, ttl = ROOM_TTL_ACTIVE): Promise<void> {
    await this.redis.set(this.roomKey(room.id), JSON.stringify(room), 'EX', ttl);
  }

  async deleteRoom(roomId: string): Promise<void> {
    await this.redis.del(this.roomKey(roomId));
  }

  async saveSocketSession(socketId: string, session: SocketSession): Promise<void> {
    await this.redis.set(this.socketKey(socketId), JSON.stringify(session));
  }

  async getSocketSession(socketId: string): Promise<SocketSession | null> {
    const data = await this.redis.get(this.socketKey(socketId));
    if (!data) return null;
    return JSON.parse(data) as SocketSession;
  }

  async deleteSocketSession(socketId: string): Promise<void> {
    await this.redis.del(this.socketKey(socketId));
  }

  async scheduleRollFinish(roomId: string): Promise<void> {
    await this.redis.set(this.rollKey(roomId), 'pending');
  }

  async clearRollFinish(roomId: string): Promise<void> {
    await this.redis.del(this.rollKey(roomId));
  }

  async consumeRollFinish(roomId: string): Promise<boolean> {
    const result = await this.redis.getdel(this.rollKey(roomId));
    return result === 'pending';
  }

  async hasPendingRoll(roomId: string): Promise<boolean> {
    const result = await this.redis.get(this.rollKey(roomId));
    return result === 'pending';
  }

  get emptyRoomTtl(): number {
    return ROOM_TTL_EMPTY;
  }
}
