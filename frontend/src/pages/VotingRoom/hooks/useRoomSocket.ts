import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  PublicRoomState,
  SocketErrorPayload,
  VoteValue,
} from '@scrumpoker/shared';
import { SOCKET_ERROR_CODES } from '@scrumpoker/shared';
import type { AppSocket } from '../../../shared/services/socketService';
import { connectSocket } from '../../../shared/services/socketService';

interface RoomContext {
  roomId: string;
  username: string;
  userId: string;
}

interface UseRoomSocketResult {
  roomState: PublicRoomState | null;
  socketError: SocketErrorPayload | null;
  isRolling: boolean;
  joinRoom: (roomId: string, username: string, userId: string) => void;
  submitVote: (vote: VoteValue) => void;
  resetVotes: () => void;
  startRolling: () => void;
  toggleSpectator: (isSpectator: boolean) => void;
}

export function useRoomSocket(): UseRoomSocketResult {
  const [roomState, setRoomState] = useState<PublicRoomState | null>(null);
  const [socketError, setSocketError] = useState<SocketErrorPayload | null>(null);
  const [socket] = useState<AppSocket>(() => connectSocket());

  // Guarda o contexto da sala para poder re-emitir roomJoined no reconect
  const roomContextRef = useRef<RoomContext | null>(null);

  const isRolling = roomState?.phase === 'rolling';

  useEffect(() => {
    const handleSync = (payload: { roomState: PublicRoomState }): void => {
      setRoomState(payload.roomState);
    };

    const handleUpdate = (payload: { roomState: PublicRoomState }): void => {
      setRoomState(payload.roomState);
    };

    const handleRollingFinished = (payload: { roomState: PublicRoomState }): void => {
      setRoomState(payload.roomState);
    };

    const handleVotesReset = (): void => {
      setRoomState((current) => {
        if (!current) return current;
        return {
          ...current,
          phase: 'idle',
          revealedVotes: {},
          users: current.users.map((user) => ({
            ...user,
            hasVoted: false,
            vote: null,
            revotedAfterReveal: false,
          })),
        };
      });
    };

    const handleError = (payload: SocketErrorPayload): void => {
      setSocketError(payload);
    };

    // Quando o socket (re)conecta, re-emite roomJoined se houver contexto salvo.
    // Isso cobre: refresh de página, queda de rede, e qualquer reconexão do Socket.IO.
    const handleConnect = (): void => {
      const ctx = roomContextRef.current;
      if (ctx) {
        socket.emit('roomJoined', ctx);
      }
    };

    socket.on('roomStateSync', handleSync);
    socket.on('roomStateUpdated', handleUpdate);
    socket.on('rollingFinished', handleRollingFinished);
    socket.on('votesReset', handleVotesReset);
    socket.on('socketError', handleError);
    socket.on('connect', handleConnect);

    return () => {
      socket.off('roomStateSync', handleSync);
      socket.off('roomStateUpdated', handleUpdate);
      socket.off('rollingFinished', handleRollingFinished);
      socket.off('votesReset', handleVotesReset);
      socket.off('socketError', handleError);
      socket.off('connect', handleConnect);
    };
  }, [socket]);

  const joinRoom = useCallback(
    (roomId: string, username: string, userId: string): void => {
      setSocketError(null);
      roomContextRef.current = { roomId, username, userId };

      // Se já conectado, emite agora.
      // Se não conectado, o handler de 'connect' vai emitir quando pronto.
      if (socket.connected) {
        socket.emit('roomJoined', { roomId, username, userId });
      }
    },
    [socket],
  );

  const submitVote = useCallback(
    (vote: VoteValue): void => {
      socket.emit('voteSubmitted', { vote });
    },
    [socket],
  );

  const resetVotes = useCallback((): void => {
    socket.emit('votesReset');
  }, [socket]);

  const startRolling = useCallback((): void => {
    socket.emit('rollingStarted');
  }, [socket]);

  const toggleSpectator = useCallback(
    (isSpectator: boolean): void => {
      socket.emit('spectatorModeChanged', { isSpectator });
    },
    [socket],
  );

  return useMemo(
    () => ({
      roomState,
      socketError,
      isRolling,
      joinRoom,
      submitVote,
      resetVotes,
      startRolling,
      toggleSpectator,
    }),
    [
      roomState,
      socketError,
      isRolling,
      joinRoom,
      submitVote,
      resetVotes,
      startRolling,
      toggleSpectator,
    ],
  );
}

export { SOCKET_ERROR_CODES };
