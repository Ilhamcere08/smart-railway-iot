import { APP_CONFIG } from '../config';

/**
 * Menghitung hash SHA-256 heksadesimal menggunakan Web Crypto API bawaan browser.
 */
export async function sha256Hex(plainText) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plainText);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Memverifikasi username & password terhadap hash SHA-256 di sisi klien.
 * CATATAN KEAMANAN: Mekanisme ini ditujukan untuk prototipe/demo tanpa backend.
 * Jangan digunakan untuk proteksi infrastruktur kritis tingkat produksi.
 */
export async function loginWithCredentials(username, password) {
  const cleanUser = String(username || '').trim();
  const inputHash = await sha256Hex(String(password || ''));

  const expectedUser = APP_CONFIG.auth.username;
  const expectedHash = APP_CONFIG.auth.passwordSha256.toLowerCase();

  if (cleanUser === expectedUser && inputHash === expectedHash) {
    const tokenPayload = {
      user: cleanUser,
      loginAt: Date.now(),
      sig: inputHash.slice(0, 16),
    };
    sessionStorage.setItem(APP_CONFIG.auth.storageKey, JSON.stringify(tokenPayload));
    return { ok: true, session: tokenPayload };
  }

  return { ok: false, error: 'Username atau kata sandi tidak sesuai.' };
}

export function getActiveSession() {
  try {
    const raw = sessionStorage.getItem(APP_CONFIG.auth.storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.user === APP_CONFIG.auth.username &&
      parsed.sig === APP_CONFIG.auth.passwordSha256.toLowerCase().slice(0, 16)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function logoutSession() {
  sessionStorage.removeItem(APP_CONFIG.auth.storageKey);
}
