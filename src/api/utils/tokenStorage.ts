const SESSION_HINT_KEY = 'shopconn_has_session';

// Access token lives in memory only on Web (refresh token lives in HttpOnly cookie)
let inMemoryAccessToken: string | null = null;

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setAccessToken(token: string): void {
  inMemoryAccessToken = token;
  setSessionHint(true);
}

export function hasSessionHint(): boolean {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

export function setSessionHint(active: boolean): void {
  try {
    if (active) {
      localStorage.setItem(SESSION_HINT_KEY, '1');
    } else {
      localStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function setAuthTokens(accessToken: string): void {
  setAccessToken(accessToken);
}

export function clearAccessToken(): void {
  inMemoryAccessToken = null;
}

export function clearAuthTokens(): void {
  inMemoryAccessToken = null;
  setSessionHint(false);
}
