import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { nanoid } from 'nanoid';
import { SOCKET_ERROR_CODES } from '@scrumpoker/shared';
import { env } from '../../config/env';
import { LanguageSelector } from '../../shared/components/molecules/LanguageSelector';
import { JoinNameModal } from '../../shared/components/organisms/JoinNameModal';
import { getSession, saveSession } from '../../shared/utils/session';
import { RoomControls } from './components/RoomControls';
import { SpectatorButton } from './components/SpectatorButton';
import { UsersGrid } from './components/UsersGrid';
import { VotingButtons } from './components/VotingButtons';
import { useRoomSocket } from './hooks/useRoomSocket';
import { GoogleAdSlot } from '../../shared/components/molecules/GoogleAdSlot/GoogleAdSlot';

export function VotingRoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [hasJoined, setHasJoined] = useState(false);

  const {
    roomState,
    socketError,
    isRolling,
    joinRoom,
    submitVote,
    resetVotes,
    startRolling,
    toggleSpectator,
  } = useRoomSocket();

  useEffect(() => {
    if (!roomId) return;

    const session = getSession();
    if (!session) {
      setShowJoinModal(true);
      return;
    }

    joinRoom(roomId, session.username, session.userId);
    setHasJoined(true);
  }, [roomId, joinRoom]);

  useEffect(() => {
    if (!socketError) return;

    if (socketError.code === SOCKET_ERROR_CODES.ROOM_FULL) {
      setJoinError(t('error.roomFull', { max: env.VITE_MAX_USERS }));
      setShowJoinModal(true);
      setHasJoined(false);
      return;
    }

    if (socketError.code === SOCKET_ERROR_CODES.ROOM_NOT_FOUND) {
      void navigate('/');
      return;
    }

    setJoinError(socketError.message);
  }, [socketError, t, navigate]);

  const currentUser = useMemo(() => {
    const session = getSession();
    if (!session || !roomState) return null;
    return roomState.users.find((user) => user.id === session.userId) ?? null;
  }, [roomState]);

  const isSpectator = currentUser?.isSpectator ?? false;
  const revealed = roomState?.phase === 'revealed';

  const handleJoin = (username: string): void => {
    if (!roomId) return;

    const userId = getSession()?.userId ?? nanoid(12);
    saveSession({ username, userId });
    setJoinError(null);
    joinRoom(roomId, username, userId);
    setHasJoined(true);
    setShowJoinModal(false);
  };

  const handleToggleSpectator = (): void => {
    toggleSpectator(!isSpectator);
  };

  if (!roomId) {
    return null;
  }

  return (
    <main className="relative min-h-screen px-4 py-8 pb-28 flex items-center justify-center">
      <div className="absolute left-4 top-4">
        <LanguageSelector />
      </div>

      <SpectatorButton
        isSpectator={isSpectator}
        disabled={isRolling}
        onToggle={handleToggleSpectator}
      />

      <div className="mx-auto flex max-w-5xl flex-col items-center gap-8 pt-12 h-full">
        {hasJoined && roomState ? (
          <>
            <UsersGrid
              users={roomState.users}
              isRolling={isRolling}
              revealed={revealed}
            />
            {!isSpectator ? (
              <>
                <VotingButtons
                  onVote={submitVote}
                  disabled={isRolling}
                />
                <RoomControls
                  onReset={resetVotes}
                  onRoll={startRolling}
                  disabled={isRolling}
                />
              </>
            ) : null}
          </>
        ) : null}
      </div>

      <JoinNameModal
        isOpen={showJoinModal}
        submitLabelKey="modal.join"
        onSubmit={handleJoin}
        errorMessage={joinError}
        maxUsernameLength={env.VITE_MAX_USERNAME_LENGTH}
      />
      {env.VITE_GOOGLE_ADS_CLIENT && env.VITE_GOOGLE_ADS_SLOT_ROOM && (
        <div className="fixed bottom-0 left-0 right-0 z-10 flex justify-center bg-casino-bg/80 backdrop-blur-sm">
          <GoogleAdSlot
            client={env.VITE_GOOGLE_ADS_CLIENT}
            slot={env.VITE_GOOGLE_ADS_SLOT_ROOM}
            className="w-full max-w-2xl max-h-[90px]"
          />
        </div>
      )}
    </main>
  );
}
