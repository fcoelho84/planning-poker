import { VOTE_VALUES, type VoteValue } from '@scrumpoker/shared';
import { Button } from '../../../shared/components/atoms/Button';

interface VotingButtonsProps {
  onVote: (vote: VoteValue) => void;
  disabled: boolean;
}

export function VotingButtons({ onVote, disabled }: VotingButtonsProps) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {VOTE_VALUES.map((value) => (
        <Button
          key={value}
          variant="secondary"
          disabled={disabled}
          onClick={() => onVote(value)}
          className="min-w-[44px]"
        >
          {value}
        </Button>
      ))}
    </div>
  );
}
