const USERNAME_KEY = 'scrumpoker:username';
const USER_ID_KEY = 'scrumpoker:userId';

export interface SessionData {
  username: string;
  userId: string;
}

export function getSession(): SessionData | null {
  const username = sessionStorage.getItem(USERNAME_KEY);
  const userId = sessionStorage.getItem(USER_ID_KEY);

  if (!username || !userId) return null;

  return { username, userId };
}

export function saveSession(data: SessionData): void {
  sessionStorage.setItem(USERNAME_KEY, data.username);
  sessionStorage.setItem(USER_ID_KEY, data.userId);
}

export function clearSession(): void {
  sessionStorage.removeItem(USERNAME_KEY);
  sessionStorage.removeItem(USER_ID_KEY);
}
