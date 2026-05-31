import type { AvatarKey, RoomPhase, VoteValue } from '../constants';

export interface RoomUser {
  id: string;
  name: string;
  avatarKey: AvatarKey;
  hasVoted: boolean;
  vote: VoteValue | null;
  isSpectator: boolean;
  revotedAfterReveal: boolean;
  socketId?: string;
}

export interface PublicRoomUser {
  id: string;
  name: string;
  avatarKey: AvatarKey;
  hasVoted: boolean;
  vote: VoteValue | null;
  isSpectator: boolean;
  revotedAfterReveal: boolean;
}

export interface RoomState {
  id: string;
  phase: RoomPhase;
  users: RoomUser[];
  revealedVotes: Record<string, VoteValue>;
}

export interface PublicRoomState {
  id: string;
  phase: RoomPhase;
  users: PublicRoomUser[];
  revealedVotes: Record<string, VoteValue>;
}

export interface SocketSession {
  roomId: string;
  userId: string;
}
