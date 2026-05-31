import type { AvatarKey } from '@scrumpoker/shared';

const AVATAR_EMOJI: Record<AvatarKey, string> = {
  'chip-red': '🐒',
  'chip-blue': '🦋',
  'chip-green': '🐘',
  'card-spade': '🦒',
  'card-heart': '🐶',
  'card-diamond': '🐱',
  'card-club': '🦁',
  'dice': '🎲',
  'coin-gold': '🐻',
  'coin-silver': '🐸',
  'dealer': '🎩',
  'slot-seven': '🐇',
  'roulette': '🎯',
  'poker-table': '🐢',
  'jackpot': '💰',
};

interface AvatarProps {
  avatarKey: AvatarKey;
  size?: 'sm' | 'md' | 'lg';
  content?: string;
}

const sizeClasses: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-10 w-10 text-lg',
  md: 'h-14 w-14 text-2xl',
  lg: 'h-20 w-20 text-3xl',
};

export function Avatar({ avatarKey, size = 'md', content }: AvatarProps) {
  return (
    <div
      className={`flex items-center justify-center overflow-hidden rounded-full bg-casino-bg ${sizeClasses[size]}`}
    >
      <span className="select-none">{content ?? AVATAR_EMOJI[avatarKey]}</span>
    </div>
  );
}
