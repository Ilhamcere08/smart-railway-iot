import { ShieldAlert, ShieldCheck } from 'lucide-react';

export default function BarrierGateCard({
  isClosed,
  controlMode,
  activeReasons,
  holdRemainingMs,
}) {
  const holdSec = holdRemainingMs > 0 ? (holdRemainingMs / 1000).toFixed(1) : null;

  return (
    <section
      aria-label="Status dan Visualisasi Palang Pintu Kereta"
      className="flex flex-col justify-between gap-4 rounded-lg border border-[#212c3b] bg-[#111720] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.34)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#212c3b] pb-3">
        <div>
          <h2 className="text-sm font-bold text-[#edf2f7]">
            Status Palang Perlintasan &amp; Sinyal
          </h2>
          <p className="mt-0.5 text-xs text-[#98aab9]">
            Tutup otomatis saat ToF &lt; 200 mm, getaran &ge; 0.25 g, atau magnet aktif (tahan 3 dtk)
          </p>
        </div>

        <div className="flex items-center gap-2">
          {controlMode !== 'auto' && (
            <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold uppercase text-amber-300">
              Override: {controlMode}
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
              isClosed
                ? 'border-rose-500/45 bg-rose-500/18 text-rose-300'
                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
            }`}
          >
            {isClosed ? (
              <ShieldAlert className="h-3.5 w-3.5 text-rose-400" strokeWidth={2} />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2} />
            )}
            <span>{isClosed ? 'PALANG TUTUP' : 'PALANG BUKA'}</span>
          </span>
        </div>
      </div>

      {/* Ilustrasi & Animasi Palang Berbasis Transform */}
      <div className="relative overflow-hidden rounded-md border border-[#212c3b] bg-[#0c1118] px-4 py-5">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-[#98aab9]">Kondisi Saat Ini</div>
            <div
              className={`text-2xl font-bold tracking-tight ${
                isClosed ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {isClosed ? 'JALUR DITUTUP — KERETA LEWAT' : 'JALUR AMAN — TERBUKA'}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {activeReasons.length > 0 ? (
                activeReasons.map((reason) => (
                  <span
                    key={reason}
                    className="rounded border border-rose-500/35 bg-rose-500/14 px-2 py-0.5 text-[11px] font-semibold text-rose-200"
                  >
                    Pemicu: {reason}
                  </span>
                ))
              ) : holdSec ? (
                <span className="rounded border border-amber-500/35 bg-amber-500/14 px-2 py-0.5 text-[11px] font-semibold text-amber-200 tabular-nums">
                  Menahan palang tertutup: {holdSec} dtk tersisa
                </span>
              ) : (
                <span className="rounded border border-[#314156] bg-[#161e2a] px-2 py-0.5 text-[11px] text-[#98aab9]">
                  Tidak ada pemicu aktif (Servo 90&deg;)
                </span>
              )}
            </div>
          </div>

          {/* SVG Visualisasi Tiang Sinyal & Lengan Palang */}
          <svg
            viewBox="0 0 260 128"
            className="h-28 w-64 shrink-0 select-none"
            aria-label={isClosed ? 'Animasi palang tertutup' : 'Animasi palang terbuka'}
          >
            {/* Rel / Jalan */}
            <line x1="10" y1="114" x2="250" y2="114" stroke="#283548" strokeWidth="3" />
            <line
              x1="18"
              y1="120"
              x2="242"
              y2="120"
              stroke="#3b4d66"
              strokeWidth="2"
              strokeDasharray="10 8"
            />

            {/* Tiang Utama */}
            <rect x="36" y="24" width="10" height="90" rx="2" fill="#475569" />
            <rect x="28" y="106" width="26" height="10" rx="2" fill="#334155" />

            {/* Rumah Lampu Sinyal Perlintasan */}
            <rect x="23" y="30" width="36" height="18" rx="4" fill="#1e293b" stroke="#475569" />
            <circle
              cx="33"
              cy="39"
              r="5"
              fill={isClosed ? '#ef4444' : '#334155'}
              className={isClosed ? 'lamp-blink-a' : ''}
            />
            <circle
              cx="49"
              cy="39"
              r="5"
              fill={isClosed ? '#ef4444' : '#22c55e'}
              className={isClosed ? 'lamp-blink-b' : ''}
            />

            {/* Lengan Palang Beranimasi (GPU Transform Rotate) */}
            <g
              style={{
                transformOrigin: '41px 76px',
                transform: isClosed ? 'rotate(0deg)' : 'rotate(-78deg)',
                transition: 'transform 450ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Counterweight kiri */}
              <rect x="22" y="71" width="18" height="10" rx="2" fill="#64748b" />
              {/* Batang palang merah-putih */}
              <rect x="41" y="72" width="196" height="8" rx="3" fill="#f8fafc" />
              <rect x="55" y="72" width="24" height="8" fill="#ef4444" />
              <rect x="103" y="72" width="24" height="8" fill="#ef4444" />
              <rect x="151" y="72" width="24" height="8" fill="#ef4444" />
              <rect x="199" y="72" width="24" height="8" fill="#ef4444" />
            </g>

            {/* Poros Pivot */}
            <circle cx="41" cy="76" r="6" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
          </svg>
        </div>
      </div>
    </section>
  );
}
