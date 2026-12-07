import { useState } from 'react';
import { AlertTriangle, Lock, Radio, ShieldCheck } from 'lucide-react';
import { loginWithCredentials } from '../lib/auth';

export default function LoginPage({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await loginWithCredentials(username, password);
      if (result.ok) {
        onLoginSuccess(result.session);
      } else {
        setError(result.error);
      }
    } catch {
      setError('Gagal memproses verifikasi login di browser.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#0b0f14] px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-[#212c3b] bg-[#111720] p-6 shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
        <div className="flex items-center gap-3 border-b border-[#212c3b] pb-4">
          <div className="grid h-10 w-10 place-items-center rounded-lg border border-[#314156] bg-[#161e2a] text-sky-300">
            <Radio className="h-5 w-5" strokeWidth={1.9} />
          </div>
          <div>
            <h1 className="text-base font-bold text-[#edf2f7]">
              Smart Railway Master Dashboard
            </h1>
            <p className="text-xs text-[#98aab9]">
              Masuk untuk mengakses pemantauan &amp; kendali palang MQTT
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="loginUser"
              className="mb-1.5 block text-xs font-semibold text-[#98aab9]"
            >
              Username Operator
            </label>
            <input
              id="loginUser"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Masukkan username (default: admin)"
              className="w-full rounded-md border border-[#314156] bg-[#0c1118] px-3 py-2 text-sm text-[#edf2f7] placeholder-[#64788c]"
              required
            />
          </div>

          <div>
            <label
              htmlFor="loginPass"
              className="mb-1.5 block text-xs font-semibold text-[#98aab9]"
            >
              Kata Sandi
            </label>
            <input
              id="loginPass"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="w-full rounded-md border border-[#314156] bg-[#0c1118] px-3 py-2 text-sm text-[#edf2f7] placeholder-[#64788c]"
              required
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-rose-500/40 bg-rose-500/14 px-3 py-2 text-xs font-medium text-rose-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#2e6391] bg-[#1c3d5a] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#234c70] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Lock className="h-4 w-4" strokeWidth={1.9} />
            <span>{loading ? 'Memverifikasi...' : 'Masuk ke Dashboard'}</span>
          </button>
        </form>

        {/* Catatan eksplisit bukan keamanan tingkat produksi */}
        <div className="mt-5 space-y-2 rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200/95">
          <div className="flex items-center gap-2 font-bold text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Catatan Keamanan Prototipe</span>
          </div>
          <p className="leading-relaxed text-amber-100/85">
            Login ini memverifikasi hash SHA-256 di sisi klien (browser) tanpa server backend.
            Mekanisme ini <strong>bukan keamanan tingkat produksi</strong>. Untuk penerapan nyata,
            wajib gunakan autentikasi server (JWT/OAuth) serta broker MQTT privat ber-TLS dan ACL.
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] text-[#98aab9]">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
            Demo: <code className="text-[#edf2f7]">admin</code> /{' '}
            <code className="text-[#edf2f7]">railway2026</code>
          </span>
          <span>MQTT WebSocket TLS</span>
        </div>
      </div>
    </main>
  );
}
