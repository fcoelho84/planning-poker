import { ROOM_ERRORS } from '../types/room.errors';
import { UsernameDTO } from './username.dto';

export class JoinRoomDTO {
  private constructor(
    public readonly username: string,
    public readonly roomId: string,
    public readonly userId: string,
  ) {}

  static converter(data: unknown): JoinRoomDTO {
    if (typeof data !== 'object' || data === null) {
      throw ROOM_ERRORS.invalidPayload('Join room payload is invalid');
    }

    const record = data as Record<string, unknown>;
    const usernameDto = UsernameDTO.converter({ username: record.username });

    if (typeof record.roomId !== 'string' || record.roomId.trim().length === 0) {
      throw ROOM_ERRORS.invalidPayload('Room id is required');
    }

    if (typeof record.userId !== 'string' || record.userId.trim().length === 0) {
      throw ROOM_ERRORS.invalidPayload('User id is required');
    }

    return new JoinRoomDTO(
      usernameDto.username,
      record.roomId.trim(),
      record.userId.trim(),
    );
  }
}

export class CreateRoomDTO {
  private constructor() {}

  static converter(_data: unknown): CreateRoomDTO {
    return new CreateRoomDTO();
  }
}

export class VoteDTO {
  private constructor(public readonly vote: string) {}

  static converter(data: unknown): VoteDTO {
    if (typeof data !== 'object' || data === null) {
      throw ROOM_ERRORS.invalidPayload('Vote payload is invalid');
    }

    const record = data as Record<string, unknown>;

    if (typeof record.vote !== 'string') {
      throw ROOM_ERRORS.invalidVote();
    }

    return new VoteDTO(record.vote);
  }
}

export class SpectatorModeDTO {
  private constructor(public readonly isSpectator: boolean) {}

  static converter(data: unknown): SpectatorModeDTO {
    if (typeof data !== 'object' || data === null) {
      throw ROOM_ERRORS.invalidPayload('Spectator payload is invalid');
    }

    const record = data as Record<string, unknown>;

    if (typeof record.isSpectator !== 'boolean') {
      throw ROOM_ERRORS.invalidPayload('isSpectator must be a boolean');
    }

    return new SpectatorModeDTO(record.isSpectator);
  }
}
