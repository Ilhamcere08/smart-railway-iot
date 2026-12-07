import { Activity, Compass, Magnet, Ruler } from 'lucide-react';

export default function SensorMetrics({ telemetry }) {
  const d = telemetry || {};

  // 1. VL53L0X ToF
  const tofReady = Boolean(d.tof_ready ?? d.tof_ok);
  const tofOk = Boolean(d.tof_ok);
  const tofOor = Boolean(d.tof_oor);
  const distMm = d.distance_mm != null ? Number(d.distance_mm) : null;

  // 2. ADXL345
  const adxlOk = Boolean(d.adxl_ok);
  const vibG = Number(d.vib_g ?? 0);
  const vibMs2 = Number(d.vib_ms2 ?? 0);
  const peakG = Number(d.peak_g ?? 0);
  const pitch = Number(d.pitch ?? 0);
  const roll = Number(d.roll ?? 0);
  const ax = Number(d.ax ?? 0);
  const ay = Number(d.ay ?? 0);
  const az = Number(d.az ?? 0);

  // 3. Hall Analog & Digital
  const magDetected = Boolean(d.hall_detected || d.d34_detected);
  const hallAdc = d.hall_analog_raw != null ? Number(d.hall_analog_raw) : null;
  const hallMv = d.d34_mv != null ? Number(d.d34_mv) : null;
  const hallBase = d.hall_base ?? 2048;
  const hallDelta = d.hall_delta ?? 0;
  const hallThresh = d.hall_thresh ?? 250;
  const trigCount = Number(d.d34_trig ?? 0) + Number(d.d2_trig ?? 0);

  return (
    <section
      aria-label="Pembacaan Real-time Sensor Transmitter"
      className="grid grid-cols-1 gap-4 lg:grid-cols-3"
    >
      {/* Panel 1: Jarak ToF VL53L0X */}
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#212c3b] bg-[#111720] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.34)]">
        <div className="flex items-start justify-between gap-2 border-b border-[#212c3b] pb-2.5">
          <div className="flex items-center gap-2">
            <Ruler className="h-4 w-4 text-emerald-400" strokeWidth={1.8} />
            <h3 className="text-sm font-bold text-[#edf2f7]">Jarak Optik (VL53L0X)</h3>
          </div>
          <span
            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
              !tofReady
                ? 'border-rose-500/35 bg-rose-500/14 text-rose-300'
                : tofOor || !tofOk
                  ? 'border-amber-500/35 bg-amber-500/14 text-amber-300'
                  : distMm < 200
                    ? 'border-rose-500/40 bg-rose-500/18 text-rose-300'
                    : 'border-emerald-500/35 bg-emerald-500/14 text-emerald-300'
            }`}
          >
            {!tofReady ? 'OFFLINE' : tofOor || !tofOk ? 'OUT OF RANGE' : distMm < 200 ? 'OBJEK DEKAT' : 'ONLINE'}
          </span>
        </div>

        <div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold tracking-tight text-[#edf2f7] tabular-nums">
              {tofOk && distMm != null && distMm >= 0 ? distMm : tofOor ? '>2000' : '--'}
            </span>
            <span className="text-xs font-semibold text-[#98aab9]">mm</span>
            {tofOk && distMm != null && distMm >= 0 && (
              <span className="font-mono text-xs text-[#98aab9] tabular-nums">
                ({(distMm / 10).toFixed(1)} cm)
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#98aab9]">
            Ambang tutup palang: <strong className="text-[#edf2f7]">&lt; 200 mm</strong>
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-md border border-[#212c3b] bg-[#0c1118] p-2.5 text-xs">
          <div>
            <span className="block text-[11px] text-[#98aab9]">Min</span>
            <strong className="font-mono text-[#edf2f7] tabular-nums">
              {d.tof_min ? `${d.tof_min} mm` : '--'}
            </strong>
          </div>
          <div>
            <span className="block text-[11px] text-[#98aab9]">Max</span>
            <strong className="font-mono text-[#edf2f7] tabular-nums">
              {d.tof_max ? `${d.tof_max} mm` : '--'}
            </strong>
          </div>
          <div>
            <span className="block text-[11px] text-[#98aab9]">Bus Pin</span>
            <strong className="font-mono text-[11px] text-[#edf2f7]">
              {d.tof_bus || '25/26'}
            </strong>
          </div>
        </div>
      </div>

      {/* Panel 2: Getaran & Kemiringan ADXL345 */}
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#212c3b] bg-[#111720] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.34)]">
        <div className="flex items-start justify-between gap-2 border-b border-[#212c3b] pb-2.5">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-amber-400" strokeWidth={1.8} />
            <h3 className="text-sm font-bold text-[#edf2f7]">Getaran Rel (ADXL345)</h3>
          </div>
          <span
            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
              !adxlOk
                ? 'border-rose-500/35 bg-rose-500/14 text-rose-300'
                : vibG >= 0.25
                  ? 'border-rose-500/40 bg-rose-500/18 text-rose-300'
                  : vibG >= 0.08
                    ? 'border-amber-500/35 bg-amber-500/14 text-amber-300'
                    : 'border-emerald-500/35 bg-emerald-500/14 text-emerald-300'
            }`}
          >
            {!adxlOk ? 'OFFLINE' : vibG >= 0.25 ? 'GETARAN KUAT' : vibG >= 0.08 ? 'GETARAN RINGAN' : 'STABIL'}
          </span>
        </div>

        <div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold tracking-tight text-[#edf2f7] tabular-nums">
              {adxlOk ? vibG.toFixed(3) : '--'}
            </span>
            <span className="text-xs font-semibold text-[#98aab9]">g</span>
            {adxlOk && (
              <span className="font-mono text-xs text-[#98aab9] tabular-nums">
                ({vibMs2.toFixed(2)} m/s&sup2;)
              </span>
            )}
          </div>
          <p className="mt-1 flex items-center gap-3 text-xs text-[#98aab9]">
            <span>
              Ambang: <strong className="text-[#edf2f7]">&ge; 0.25 g</strong>
            </span>
            <span>&middot;</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Compass className="h-3 w-3" />
              Pitch {adxlOk ? `${pitch.toFixed(1)}°` : '--'} / Roll {adxlOk ? `${roll.toFixed(1)}°` : '--'}
            </span>
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2 rounded-md border border-[#212c3b] bg-[#0c1118] p-2.5 text-xs">
          <div>
            <span className="block text-[11px] text-[#98aab9]">Peak</span>
            <strong className="font-mono text-amber-300 tabular-nums">
              {adxlOk ? `${peakG.toFixed(3)}g` : '--'}
            </strong>
          </div>
          <div>
            <span className="block text-[11px] text-[#98aab9]">X (m/s&sup2;)</span>
            <strong className="font-mono text-[#edf2f7] tabular-nums">
              {adxlOk ? ax.toFixed(2) : '--'}
            </strong>
          </div>
          <div>
            <span className="block text-[11px] text-[#98aab9]">Y (m/s&sup2;)</span>
            <strong className="font-mono text-[#edf2f7] tabular-nums">
              {adxlOk ? ay.toFixed(2) : '--'}
            </strong>
          </div>
          <div>
            <span className="block text-[11px] text-[#98aab9]">Z (m/s&sup2;)</span>
            <strong className="font-mono text-[#edf2f7] tabular-nums">
              {adxlOk ? az.toFixed(2) : '--'}
            </strong>
          </div>
        </div>
      </div>

      {/* Panel 3: Sensor Hall Magnet Analog */}
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#212c3b] bg-[#111720] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.34)]">
        <div className="flex items-start justify-between gap-2 border-b border-[#212c3b] pb-2.5">
          <div className="flex items-center gap-2">
            <Magnet className="h-4 w-4 text-sky-400" strokeWidth={1.8} />
            <h3 className="text-sm font-bold text-[#edf2f7]">Sensor Hall Magnet (ADC)</h3>
          </div>
          <span
            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
              magDetected
                ? 'border-rose-500/45 bg-rose-500/18 text-rose-300'
                : 'border-emerald-500/35 bg-emerald-500/14 text-emerald-300'
            }`}
          >
            {magDetected ? 'MAGNET AKTIF' : 'STANDBY'}
          </span>
        </div>

        <div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold tracking-tight text-[#edf2f7] tabular-nums">
              {hallAdc != null ? hallAdc : '--'}
            </span>
            <span className="text-xs font-semibold text-[#98aab9]">ADC</span>
            {hallMv != null && (
              <span className="font-mono text-xs text-[#98aab9] tabular-nums">
                ({hallMv} mV)
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#98aab9] tabular-nums">
            Simpangan dari baseline ({hallBase}):{' '}
            <strong className={magDetected ? 'text-rose-300' : 'text-[#edf2f7]'}>
              {hallDelta >= 0 ? `+${hallDelta}` : hallDelta}
            </strong>{' '}
            (Ambang &plusmn;{hallThresh})
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-md border border-[#212c3b] bg-[#0c1118] p-2.5 text-xs">
          <div>
            <span className="block text-[11px] text-[#98aab9]">Total Trigger</span>
            <strong className="font-mono text-[#edf2f7] tabular-nums">{trigCount}x</strong>
          </div>
          <div>
            <span className="block text-[11px] text-[#98aab9]">Raw D0 (GPIO2)</span>
            <strong className="font-mono text-[#edf2f7] tabular-nums">
              {d.hall_digital_raw != null ? d.hall_digital_raw : '--'}
            </strong>
          </div>
          <div>
            <span className="block text-[11px] text-[#98aab9]">Klien AP Lokal</span>
            <strong className="font-mono text-[#edf2f7] tabular-nums">
              {d.wifi_clients ?? 0}
            </strong>
          </div>
        </div>
      </div>
    </section>
  );
}
