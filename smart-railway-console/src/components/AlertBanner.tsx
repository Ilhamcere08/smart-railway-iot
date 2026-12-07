import { AlertTriangle, Lock, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface AlertBannerProps {
  trainDetected: boolean;
  reasons: string[];
  countdownSec: number | null;
  actualGateClosed: boolean | null;
  brokerOnline: boolean;
  rxHoldRemMs?: number;
  txPassMs?: number;
  extraHoldMs?: number;
  onCloseGateManual: () => void;
}

export default function AlertBanner({
  trainDetected,
  reasons,
  countdownSec,
  actualGateClosed,
  brokerOnline,
  rxHoldRemMs = 0,
  txPassMs = 0,
  extraHoldMs = 3000,
  onCloseGateManual,
}: AlertBannerProps) {
  const warningActive =
    trainDetected || (countdownSec !== null && countdownSec > 0) || rxHoldRemMs > 0;
  if (!warningActive) return null;

  if (actualGateClosed === true) {
    const autoHolding = rxHoldRemMs > 0;
    return (
      <div
        role="status"
        className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border px-4 py-3 text-white"
        style={{
          borderColor: autoHolding ? '#B7791F' : '#2F6B4F',
          backgroundColor: autoHolding ? '#B7791F' : '#2F6B4F',
        }}
      >
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-5 w-5 shrink-0" strokeWidth={2} />
          <div>
            <span className="text-sm font-bold tracking-wide">
              {autoHolding
                ? `PALANG MENUTUP OTOMATIS (ToF RX) — BUKA DALAM ${(rxHoldRemMs / 1000).toFixed(1)} DETIK`
                : 'PALANG SUDAH DITUTUP PETUGAS (MANUAL)'}
            </span>
            <p className="mt-0.5 text-xs font-medium opacity-95">
              {autoHolding
                ? `Delay Buka = Durasi Kereta ToF TX (${(txPassMs / 1000).toFixed(1)} dtk) + Tambahan (${(extraHoldMs / 1000).toFixed(1)} dtk)`
                : reasons.length > 0
                  ? `Pemicu aktif: ${reasons.join(', ')}`
                  : 'Menunggu kereta selesai melintas'}
            </p>
          </div>
        </div>
        <span className="font-mono text-xs font-semibold uppercase">
          {autoHolding ? 'AUTO DELAY' : 'AMAN TERKUNCI'}
        </span>
      </div>
    );
  }

  const sec = countdownSec ?? 0;
  const pct = Math.max(0, Math.min(100, (sec / 10) * 100));

  return (
    <div
      role="alert"
      className="alarm-gentle-blink rounded-[6px] border border-[#C0392B] bg-[#C0392B] px-4 py-3 text-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] border border-white/40 bg-black/25 font-mono text-xl font-bold tabular-nums">
            {sec > 0 ? sec : '!'}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span className="text-sm font-bold tracking-wide">
                {sec > 0
                  ? `PERINGATAN KERETA — TUTUP PALANG MANUAL DALAM ${sec} DETIK`
                  : 'WAKTU HABIS — SEGERA TUTUP PALANG SECARA MANUAL!'}
              </span>
            </div>
            <p className="mt-0.5 text-xs font-medium opacity-95">
              {reasons.length > 0
                ? `Pemicu aktif: ${reasons.join(', ')}`
                : 'Kereta terdeteksi mendekati perlintasan — menunggu tindakan petugas'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!brokerOnline}
          onClick={onCloseGateManual}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[5px] border border-white bg-white px-3.5 py-2 text-xs font-bold text-[#C0392B] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Lock className="h-3.5 w-3.5" strokeWidth={2.2} />
          <span>TUTUP PALANG SEKARANG</span>
        </button>
      </div>

      {/* Progress Bar Hitungan Mundur 10 -> 1 */}
      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-black/25">
        <div
          className="h-full bg-white transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {sec === 0 && (
        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-white/95">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          <span>Hitungan mundur 10 detik selesai. Palang belum tertutup!</span>
        </div>
      )}
    </div>
  );
}
