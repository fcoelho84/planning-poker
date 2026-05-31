import { useTranslation } from 'react-i18next';
import { Button } from '../../../shared/components/atoms/Button';

interface RoomControlsProps {
  onReset: () => void;
  onRoll: () => void;
  disabled: boolean;
}

export function RoomControls({ onReset, onRoll, disabled }: RoomControlsProps) {
  const { t } = useTranslation();

  return (
    <div className="flex gap-3">
      <Button variant="ghost" onClick={onReset} disabled={disabled}>
        {t('room.reset')}
      </Button>
      <Button onClick={onRoll} disabled={disabled}>
        {t('room.roll')}
      </Button>
    </div>
  );
}
