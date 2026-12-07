import { CONSOLE_CONFIG } from '../config';

export interface AuthSession {
  user: string;
  loginAt: number;
  sig: string;
}

export async function sha256Hex(plain: string): Promise<string> {
  const bytes = new TextEncoder().encode(plain);
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function loginConsole(
  username: string,
  password: string
): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  const cleanUser = username.trim();
  const hash = await sha256Hex(password);
  const expectedHash = CONSOLE_CONFIG.auth.passwordSha256.toLowerCase();

  if (cleanUser === CONSOLE_CONFIG.auth.username && hash === expectedHash) {
    const session: AuthSession = {
      user: cleanUser,
      loginAt: Date.now(),
      sig: expectedHash.slice(0, 16),
    };
    sessionStorage.setItem(CONSOLE_CONFIG.auth.sessionKey, JSON.stringify(session));
    return { ok: true, session };
  }

  return { ok: false, error: 'Username atau kata sandi tidak sesuai.' };
}

export function getSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(CONSOLE_CONFIG.auth.sessionKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (
      parsed &&
      parsed.user === CONSOLE_CONFIG.auth.username &&
      parsed.sig === CONSOLE_CONFIG.auth.passwordSha256.toLowerCase().slice(0, 16)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function logoutConsole(): void {
  sessionStorage.removeItem(CONSOLE_CONFIG.auth.sessionKey);
}
