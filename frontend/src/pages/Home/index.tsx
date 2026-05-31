import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { nanoid } from 'nanoid';
import { env } from '../../config/env';
import { createRoom } from '../../shared/services/roomApiService';
import { connectSocket } from '../../shared/services/socketService';
import { saveSession } from '../../shared/utils/session';
import { HomeLogo } from './components/HomeLogo';
import { CreateRoomButton } from './components/CreateRoomButton';
import { LanguageSelector } from '../../shared/components/molecules/LanguageSelector';
import { GoogleAdSlot } from '../../shared/components/molecules/GoogleAdSlot/GoogleAdSlot';
import { JoinNameModal } from '../../shared/components/organisms/JoinNameModal';

export function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleCreateRoom = async (username: string): Promise<void> => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const userId = nanoid(12);
      const result = await createRoom(username);
      saveSession({ username, userId });

      const socket = connectSocket();

      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Connection timeout')), 5000);

        socket.once('roomStateSync', () => {
          clearTimeout(timeout);
          resolve();
        });

        socket.once('socketError', (error) => {
          clearTimeout(timeout);
          reject(new Error(error.message));
        });

        socket.emit('roomJoined', {
          roomId: result.roomId,
          username,
          userId,
        });
      });

      navigate(`/room/${result.roomId}`);
    } catch {
      setErrorMessage(t('error.generic'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center gap-8 px-4">
      <div className="absolute left-4 top-4">
        <LanguageSelector/>
      </div>
      <HomeLogo title={t('app.title')} />
      <CreateRoomButton
        label={t('home.createRoom')}
        onClick={() => setIsModalOpen(true)}
        disabled={isLoading}
      />
      {env.VITE_GOOGLE_ADS_CLIENT && env.VITE_GOOGLE_ADS_SLOT_HOME && (
        <GoogleAdSlot
          client={env.VITE_GOOGLE_ADS_CLIENT}
          slot={env.VITE_GOOGLE_ADS_SLOT_HOME}
          className="w-full max-w-2xl max-h-[90px]"
        />
      )}
      <JoinNameModal
        isOpen={isModalOpen}
        submitLabelKey="modal.create"
        onSubmit={(username) => void handleCreateRoom(username)}
        onClose={() => setIsModalOpen(false)}
        errorMessage={errorMessage}
        maxUsernameLength={env.VITE_MAX_USERNAME_LENGTH}
      />
    </main>
  );
}
