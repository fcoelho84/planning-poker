import type { PublicRoomState, PublicRoomUser } from '../types';
import type { SocketErrorCode, VoteValue } from '../constants';

export interface RoomCreatedPayload {
  roomId: string;
}

export interface RoomJoinedPayload {
  roomId: string;
  username: string;
  userId: string;
}

export interface UserJoinedPayload {
  user: PublicRoomUser;
}

export interface UserLeftPayload {
  userId: string;
}

export interface VoteSubmittedPayload {
  userId: string;
}

export interface RollingFinishedPayload {
  revealedVotes: Record<string, VoteValue>;
  roomState: PublicRoomState;
}

export interface SpectatorModeChangedPayload {
  userId: string;
  isSpectator: boolean;
}

export interface RoomStatePayload {
  roomState: PublicRoomState;
}

export interface SocketErrorPayload {
  code: SocketErrorCode;
  message: string;
}

export interface ClientToServerEvents {
  roomJoined: (payload: RoomJoinedPayload) => void;
  voteSubmitted: (payload: { vote: VoteValue }) => void;
  votesReset: () => void;
  rollingStarted: () => void;
  spectatorModeChanged: (payload: { isSpectator: boolean }) => void;
}

export interface ServerToClientEvents {
  roomCreated: (payload: RoomCreatedPayload) => void;
  roomJoined: (payload: RoomJoinedPayload) => void;
  userJoined: (payload: UserJoinedPayload) => void;
  userLeft: (payload: UserLeftPayload) => void;
  voteSubmitted: (payload: VoteSubmittedPayload) => void;
  votesReset: () => void;
  rollingStarted: () => void;
  rollingFinished: (payload: RollingFinishedPayload) => void;
  spectatorModeChanged: (payload: SpectatorModeChangedPayload) => void;
  roomStateUpdated: (payload: RoomStatePayload) => void;
  roomStateSync: (payload: RoomStatePayload) => void;
  socketError: (payload: SocketErrorPayload) => void;
}

export interface InterServerEvents {
  ping: () => void;
}

export interface SocketData {
  roomId: string;
  userId: string;
}
