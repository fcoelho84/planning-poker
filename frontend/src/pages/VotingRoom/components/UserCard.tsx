import type { PublicRoomUser } from '@scrumpoker/shared';
import { Avatar } from '../../../shared/components/atoms/Avatar';
import { SlotAnimation } from './SlotAnimation';

interface UserCardProps {
  id: number;
  user: PublicRoomUser;
  isRolling: boolean;
  revealed: boolean;
}

export function UserCard({ id, user, isRolling, revealed }: UserCardProps) {
  const showThumb = user.hasVoted && !isRolling && (!revealed || user.revotedAfterReveal);
  const showSlot = isRolling || (revealed && user.hasVoted && !user.revotedAfterReveal);
  const finalVote = revealed && user.hasVoted ? user.vote : null;

  return (
    <div className="relative flex flex-col items-center justify-center p-2">
      {showSlot ? (
        <SlotAnimation
          id={id}
          isRolling={isRolling}
          finalVote={finalVote}
          revealed={revealed && user.hasVoted && !user.revotedAfterReveal}
        />
      ) : showThumb ? (
        <Avatar avatarKey={user.avatarKey} content="👍" />
      ) : (
        <Avatar avatarKey={user.avatarKey} />
      )}
      <span className="mt-2 max-w-[80px] overflow-hidden text-ellipsis whitespace-nowrap text-sm text-casino-text">
        {user.name}
      </span>
    </div>
  );
}
