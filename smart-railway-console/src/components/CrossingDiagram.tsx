interface CrossingDiagramProps {
  actualGateClosed: boolean | null;
  distanceMm: number | null;
  rxDistanceMm?: number | null;
  txDistanceMm?: number | null;
  tofOk: boolean;
  magnetDetected: boolean;
}

export default function CrossingDiagram({
  actualGateClosed,
  distanceMm,
  rxDistanceMm,
  txDistanceMm,
  tofOk,
  magnetDetected,
}: CrossingDiagramProps) {
  const closed = actualGateClosed === true;
  const gateUnknown = actualGateClosed === null;

  // Posisi kereta di rel (x = 40..420) berdasarkan jarak ToF (0..1200 mm) atau magnet
  let trainVisible = false;
  let trainX = 40;
  if (magnetDetected) {
    trainVisible = true;
    trainX = 190; // Tepat di zona perlintasan
  } else if (tofOk && distanceMm != null && distanceMm >= 0 && distanceMm <= 1200) {
    trainVisible = true;
    const ratio = Math.max(0, Math.min(1, distanceMm / 1200));
    trainX = Math.round(190 - ratio * 150);
  }

  return (
    <section
      aria-label="Diagram Skematik Perlintasan Kereta"
      className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
        <div>
          <h2 className="text-sm font-semibold text-[var(--ink)]">
            Diagram Skematik Perlintasan (Status Aktual Receiver)
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Posisi dua palang digambar dari laporan aktual ESP32 Receiver
          </p>
        </div>
        <span
          className="rounded-[4px] border px-2.5 py-0.5 font-mono text-xs font-semibold"
          style={{
            borderColor: gateUnknown
              ? 'var(--border)'
              : closed
                ? 'var(--alarm)'
                : 'var(--ok)',
            color: gateUnknown
              ? 'var(--muted)'
              : closed
                ? 'var(--alarm)'
                : 'var(--ok)',
          }}
        >
          {gateUnknown ? 'MENUNGGU RECEIVER' : closed ? 'PALANG TERTUTUP' : 'PALANG TERBUKA'}
        </span>
      </div>

      <div className="overflow-hidden rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2">
        <svg
          viewBox="0 0 460 220"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Skematik rel kereta, jalan raya, dan dua palang perlintasan"
        >
          {/* Jalan Raya Vertikal */}
          <rect x="180" y="0" width="100" height="220" fill="#252927" />
          <line
            x1="230"
            y1="4"
            x2="230"
            y2="216"
            stroke="#5C635F"
            strokeWidth="2"
            strokeDasharray="10 8"
          />

          {/* Rel Kereta Horizontal */}
          <rect x="0" y="92" width="460" height="36" fill="#1A1D1B" />
          <line x1="0" y1="97" x2="460" y2="97" stroke="#6E7570" strokeWidth="2.5" />
          <line x1="0" y1="123" x2="460" y2="123" stroke="#6E7570" strokeWidth="2.5" />
          {Array.from({ length: 23 }).map((_, idx) => (
            <rect
              key={idx}
              x={idx * 20 + 6}
              y="93"
              width="6"
              height="34"
              fill="#3A3F3C"
            />
          ))}

          {/* Zona Sensor Hall Magnet di Tengah Perlintasan */}
          <rect
            x="212"
            y="102"
            width="36"
            height="16"
            rx="2"
            fill={magnetDetected ? '#C0392B' : '#2C312E'}
            opacity="0.85"
          />
          <text
            x="230"
            y="113"
            textAnchor="middle"
            fontSize="8"
            fill="#EAECE9"
            fontFamily="IBM Plex Mono, monospace"
          >
            HALL
          </text>

          {/* Kereta (posisi dari ToF / Magnet) */}
          {trainVisible && (
            <g
              style={{
                transform: `translateX(${trainX}px)`,
                transition: 'transform 200ms ease-out',
              }}
            >
              <rect
                x="0"
                y="95"
                width="78"
                height="30"
                rx="4"
                fill="#C0392B"
                stroke="#EAECE9"
                strokeWidth="1.5"
              />
              <rect x="58" y="100" width="14" height="20" rx="2" fill="#EAECE9" />
              <text
                x="28"
                y="114"
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill="#EAECE9"
                fontFamily="IBM Plex Mono, monospace"
              >
                KA
              </text>
            </g>
          )}

          {/* Palang 1 (Sisi Atas Jalan — Servo D25) */}
          <circle cx="174" cy="76" r="6" fill="#2C312E" stroke="#939A95" strokeWidth="1.5" />
          <g
            style={{
              transformOrigin: '174px 76px',
              transform: closed ? 'rotate(0deg)' : 'rotate(-75deg)',
              transition: 'transform 200ms ease-out',
            }}
          >
            <rect x="174" y="73" width="112" height="6" rx="2" fill="#EAECE9" />
            <rect x="188" y="73" width="16" height="6" fill="#C0392B" />
            <rect x="220" y="73" width="16" height="6" fill="#C0392B" />
            <rect x="252" y="73" width="16" height="6" fill="#C0392B" />
          </g>

          {/* Palang 2 (Sisi Bawah Jalan — Servo D26) */}
          <circle cx="286" cy="144" r="6" fill="#2C312E" stroke="#939A95" strokeWidth="1.5" />
          <g
            style={{
              transformOrigin: '286px 144px',
              transform: closed ? 'rotate(0deg)' : 'rotate(-75deg)',
              transition: 'transform 200ms ease-out',
            }}
          >
            <rect x="174" y="141" width="112" height="6" rx="2" fill="#EAECE9" />
            <rect x="188" y="141" width="16" height="6" fill="#C0392B" />
            <rect x="220" y="141" width="16" height="6" fill="#C0392B" />
            <rect x="252" y="141" width="16" height="6" fill="#C0392B" />
          </g>

          {/* Label Orientasi & Indikator ToF TX + ToF RX */}
          <text x="10" y="20" fontSize="10" fill="#939A95" fontFamily="IBM Plex Sans, sans-serif">
            Arah Datang Kereta &rarr;
          </text>
          <rect x="10" y="28" width="128" height="18" rx="3" fill="#181B19" stroke="#2C312E" />
          <text x="16" y="40" fontSize="8.5" fill="#EAECE9" fontFamily="IBM Plex Mono, monospace">
            ToF TX: {txDistanceMm != null && txDistanceMm >= 0 ? `${txDistanceMm} mm` : '--'}
          </text>
          <rect x="316" y="28" width="134" height="18" rx="3" fill="#181B19" stroke="#2C312E" />
          <text x="322" y="40" fontSize="8.5" fill="#EAECE9" fontFamily="IBM Plex Mono, monospace">
            ToF RX: {rxDistanceMm != null && rxDistanceMm >= 0 ? `${rxDistanceMm} mm` : '--'}
          </text>
          <text
            x="230"
            y="212"
            textAnchor="middle"
            fontSize="10"
            fill="#939A95"
            fontFamily="IBM Plex Sans, sans-serif"
          >
            Jalan Raya
          </text>
        </svg>
      </div>
    </section>
  );
}
