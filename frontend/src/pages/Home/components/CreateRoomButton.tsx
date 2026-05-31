import { Button } from '../../../shared/components/atoms/Button';

interface CreateRoomButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

export function CreateRoomButton({ label, onClick, disabled }: CreateRoomButtonProps) {
  return (
    <Button onClick={onClick} disabled={disabled} className="px-8 py-3 text-base">
      {label}
    </Button>
  );
}
