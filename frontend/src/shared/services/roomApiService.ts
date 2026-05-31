import { env } from '../../config/env';

export interface CreateRoomResponse {
  roomId: string;
}

export async function createRoom(_username: string): Promise<CreateRoomResponse> {
  const response = await fetch(`${env.VITE_API_URL}/rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });

  if (!response.ok) {
    const error = (await response.json()) as { message?: string };
    throw new Error(error.message ?? 'Failed to create room');
  }

  return response.json() as Promise<CreateRoomResponse>;
}
