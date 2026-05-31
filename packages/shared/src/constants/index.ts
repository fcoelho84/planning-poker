export const VOTE_VALUES = ['0', '1', '2', '3', '5', '8', '13', '?', '☕'] as const;

export type VoteValue = (typeof VOTE_VALUES)[number];

export const AVATAR_KEYS = [
  'chip-red',
  'chip-blue',
  'chip-green',
  'card-spade',
  'card-heart',
  'card-diamond',
  'card-club',
  'dice',
  'coin-gold',
  'coin-silver',
  'dealer',
  'slot-seven',
  'roulette',
  'poker-table',
  'jackpot',
] as const;

export type AvatarKey = (typeof AVATAR_KEYS)[number];

export const ROOM_PHASES = ['idle', 'voting', 'rolling', 'revealed'] as const;

export type RoomPhase = (typeof ROOM_PHASES)[number];

export const SOCKET_ERROR_CODES = {
  ROOM_NOT_FOUND: 'ROOM_NOT_FOUND',
  ROOM_FULL: 'ROOM_FULL',
  INVALID_PAYLOAD: 'INVALID_PAYLOAD',
  INVALID_VOTE: 'INVALID_VOTE',
  INVALID_PHASE: 'INVALID_PHASE',
} as const;

export type SocketErrorCode =
  (typeof SOCKET_ERROR_CODES)[keyof typeof SOCKET_ERROR_CODES];
