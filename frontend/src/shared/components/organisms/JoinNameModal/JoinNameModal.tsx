import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../atoms/Button';
import { Input } from '../../atoms/Input';
import { Modal } from '../../atoms/Modal';

interface JoinNameModalProps {
  isOpen: boolean;
  submitLabelKey: 'modal.create' | 'modal.join';
  onSubmit: (username: string) => void;
  onClose?: () => void;
  errorMessage?: string | null;
  maxUsernameLength: number;
}

export function JoinNameModal({
  isOpen,
  submitLabelKey,
  onSubmit,
  onClose,
  errorMessage,
  maxUsernameLength,
}: JoinNameModalProps) {
  const { t } = useTranslation();
  const [username, setUsername] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const validate = (value: string): string | null => {
    const trimmed = value.trim();
    if (trimmed.length === 0) return t('modal.usernameRequired');
    if (trimmed.length > maxUsernameLength) {
      return t('modal.usernameTooLong', { max: maxUsernameLength });
    }
    return null;
  };

  const handleSubmit = (): void => {
    const error = validate(username);
    if (error) {
      setValidationError(error);
      return;
    }
    onSubmit(username.trim());
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose ?? (() => undefined)}>
      <div className="flex flex-col gap-4">
          <Input
            value={username}
            maxLength={maxUsernameLength}
            placeholder={t('modal.usernamePlaceholder')}
            onChange={(event) => {
              setUsername(event.target.value);
              setValidationError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleSubmit();
            }}
            error={validationError ?? errorMessage ?? undefined}
            autoFocus
          />
        <div className="flex justify-end">
          <Button onClick={handleSubmit}>{t(submitLabelKey)}</Button>
        </div>
      </div>
    </Modal>
  );
}
