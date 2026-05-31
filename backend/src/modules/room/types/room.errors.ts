import { SOCKET_ERROR_CODES, type SocketErrorCode } from '@scrumpoker/shared';

export class RoomError extends Error {
  constructor(
    public readonly code: SocketErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'RoomError';
  }
}

export const ROOM_ERRORS = {
  notFound: (): RoomError =>
    new RoomError(SOCKET_ERROR_CODES.ROOM_NOT_FOUND, 'Room not found'),
  full: (max: number): RoomError =>
    new RoomError(
      SOCKET_ERROR_CODES.ROOM_FULL,
      `Room is full (maximum ${max} users)`,
    ),
  invalidPhase: (): RoomError =>
    new RoomError(SOCKET_ERROR_CODES.INVALID_PHASE, 'Invalid room phase'),
  invalidVote: (): RoomError =>
    new RoomError(SOCKET_ERROR_CODES.INVALID_VOTE, 'Invalid vote value'),
  invalidPayload: (message: string): RoomError =>
    new RoomError(SOCKET_ERROR_CODES.INVALID_PAYLOAD, message),
};
