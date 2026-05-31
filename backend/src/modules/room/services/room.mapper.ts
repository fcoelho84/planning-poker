import type {
  AvatarKey,
  PublicRoomState,
  PublicRoomUser,
  RoomState,
  RoomUser,
  VoteValue,
} from '@scrumpoker/shared';

export function toPublicUser(user: RoomUser, revealVote: boolean): PublicRoomUser {
  const vote = revealVote && !user.revotedAfterReveal ? user.vote : null;
  return {
    id: user.id,
    name: user.name,
    avatarKey: user.avatarKey,
    hasVoted: user.hasVoted,
    vote,
    isSpectator: user.isSpectator,
    revotedAfterReveal: user.revotedAfterReveal,
  };
}

export function toPublicRoomState(
  room: RoomState,
  revealVotes: boolean,
): PublicRoomState {
  return {
    id: room.id,
    phase: room.phase,
    users: room.users.map((user) => toPublicUser(user, revealVotes)),
    revealedVotes: revealVotes ? room.revealedVotes : {},
  };
}

export function pickRandomAvatar(existing: RoomUser[]): AvatarKey {
  const avatars: AvatarKey[] = [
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
  ];

  const used = new Set(existing.map((user) => user.avatarKey));
  const available = avatars.filter((avatar) => !used.has(avatar));
  const pool = available.length > 0 ? available : avatars;
  const index = Math.floor(Math.random() * pool.length);
  return pool[index] as AvatarKey;
}

export function isValidVote(vote: string, allowed: readonly string[]): vote is VoteValue {
  return allowed.includes(vote);
}
