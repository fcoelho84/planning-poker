import { useTranslation } from 'react-i18next';
import { Button } from '../../../shared/components/atoms/Button';

interface SpectatorButtonProps {
  isSpectator: boolean;
  disabled: boolean;
  onToggle: () => void;
}

export function SpectatorButton({
  isSpectator,
  disabled,
  onToggle,
}: SpectatorButtonProps) {
  const { t } = useTranslation();

  return (
    <div className="fixed right-4 top-4 z-40">
      <Button variant="ghost" disabled={disabled} onClick={onToggle}>
        {isSpectator ? t('room.spectatorActive') : t('room.spectator')}
      </Button>
    </div>
  );
}
