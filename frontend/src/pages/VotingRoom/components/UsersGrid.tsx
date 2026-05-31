import type { PublicRoomUser } from '@scrumpoker/shared';
import { UserCard } from './UserCard';

interface UsersGridProps {
  users: PublicRoomUser[];
  isRolling: boolean;
  revealed: boolean;
}

export function UsersGrid({ users, isRolling, revealed }: UsersGridProps) {
  const visibleUsers = users.filter((user) => !user.isSpectator);

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {visibleUsers.map((user, i) => (
        <UserCard
          key={user.id}
          id={i}
          user={user}
          isRolling={isRolling}
          revealed={revealed}
        />
      ))}
    </div>
  );
}
