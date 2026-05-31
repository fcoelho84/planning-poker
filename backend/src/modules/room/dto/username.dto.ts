import { env } from '../../../shared/config/env';
import { ROOM_ERRORS } from '../types/room.errors';

export class UsernameDTO {
  private constructor(public readonly username: string) {}

  static converter(data: unknown): UsernameDTO {
    if (typeof data !== 'object' || data === null) {
      throw ROOM_ERRORS.invalidPayload('Username payload is invalid');
    }

    const record = data as Record<string, unknown>;
    const rawUsername = record.username;

    if (typeof rawUsername !== 'string') {
      throw ROOM_ERRORS.invalidPayload('Username must be a string');
    }

    const username = rawUsername.trim();

    if (username.length === 0) {
      throw ROOM_ERRORS.invalidPayload('Username is required');
    }

    if (username.length > env.MAX_USERNAME_LENGTH) {
      throw ROOM_ERRORS.invalidPayload(
        `Username must be at most ${env.MAX_USERNAME_LENGTH} characters`,
      );
    }

    return new UsernameDTO(username);
  }
}
