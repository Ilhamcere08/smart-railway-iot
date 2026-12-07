import { useState, type FormEvent } from 'react';
import { Lock, TrainFront } from 'lucide-react';
import { loginConsole, type AuthSession } from '../lib/auth';

interface LoginProps {
  onSuccess: (session: AuthSession) => void;
}

export default function Login({ onSuccess }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await loginConsole(username, password);
      if (res.ok) {
        onSuccess(res.session);
      } else {
        setError(res.error);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-8">
      <div className="w-full max-w-sm rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex items-center gap-3 border-b border-[var(--border)] pb-4">
          <div className="grid h-9 w-9 place-items-center rounded-[6px] border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--ink)]">
            <TrainFront className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <div>
            <h1 className="text-base font-bold text-[var(--ink)]">
              Smart Railway Master Console
            </h1>
            <p className="text-xs text-[var(--muted)]">
              Otorisasi operator konsol perlintasan
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="u" className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Username
            </label>
            <input
              id="u"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              className="w-full rounded-[4px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              required
            />
          </div>

          <div>
            <label htmlFor="p" className="mb-1 block text-xs font-medium text-[var(--muted)]">
              Kata Sandi
            </label>
            <input
              id="p"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-[4px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              required
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[4px] border border-[#C0392B] bg-[#C0392B]/15 px-3 py-2 text-xs font-medium text-[#C0392B]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-[#2F6B4F] bg-[#2F6B4F] px-4 py-2 text-sm font-semibold text-white transition-colors duration-200 hover:opacity-90 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" strokeWidth={1.8} />
            <span>{loading ? 'Memeriksa...' : 'Masuk ke Konsol'}</span>
          </button>
        </form>

        <p className="mt-4 border-t border-[var(--border)] pt-3 text-[11px] leading-relaxed text-[var(--muted)]">
          Catatan: Login ini menggunakan verifikasi sisi klien dengan token di{' '}
          <code className="font-mono">sessionStorage</code> untuk prototipe, bukan keamanan tingkat produksi.
        </p>
      </div>
    </main>
  );
}
