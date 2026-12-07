import { Cpu, RadioTower, Wifi } from 'lucide-react';

function formatUptime(ms) {
  if (!ms || ms < 0) return '--';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}j ${m}m ${s}d`;
  if (m > 0) return `${m}m ${s}d`;
  return `${s}d`;
}

function formatAge(ageMs) {
  if (ageMs == null) return 'Belum ada paket';
  if (ageMs < 1000) return 'Baru saja (<1 dtk)';
  return `${(ageMs / 1000).toFixed(1)} dtk lalu`;
}

export default function DeviceStatusBar({
  txOnline,
  txAgeMs,
  rxOnline,
  rxAgeMs,
  rxInferred,
  telemetry,
  rxStatus,
}) {
  const staRssi = telemetry?.sta_rssi ?? null;
  const staSsid = telemetry?.sta_ssid || '--';
  const staIp = telemetry?.sta_ip || '--';
  const uptimeMs = telemetry?.uptime_ms ?? null;
  const mqttPub = telemetry?.mqtt_pub ?? 0;

  return (
    <section
      aria-label="Status Koneksi Perangkat ESP32"
      className="grid grid-cols-1 gap-3 md:grid-cols-2"
    >
      {/* ESP32 Transmitter */}
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#212c3b] bg-[#111720] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.34)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-md border border-[#314156] bg-[#161e2a] text-sky-300">
              <RadioTower className="h-4 w-4" strokeWidth={1.8} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#edf2f7]">ESP32 Transmitter (Sensor)</h2>
              <p className="text-xs text-[#98aab9] tabular-nums">
                Paket terakhir: {formatAge(txAgeMs)}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              txOnline
                ? 'border-emerald-500/35 bg-emerald-500/14 text-emerald-300'
                : 'border-rose-500/35 bg-rose-500/15 text-rose-300'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                txOnline ? 'bg-emerald-400' : 'bg-rose-400'
              }`}
            />
            {txOnline ? 'ONLINE' : 'OFFLINE'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-[#212c3b] pt-2.5 text-xs sm:grid-cols-4">
          <div>
            <span className="block text-[11px] text-[#98aab9]">WiFi STA</span>
            <strong className="truncate font-semibold text-[#edf2f7]">{staSsid}</strong>
          </div>
          <div>
            <span className="block text-[11px] text-[#98aab9]">Sinyal RSSI</span>
            <strong className="font-mono font-semibold text-[#edf2f7] tabular-nums">
              {staRssi != null && staRssi !== 0 ? `${staRssi} dBm` : '--'}
            </strong>
          </div>
          <div>
            <span className="block text-[11px] text-[#98aab9]">Uptime TX</span>
            <strong className="font-mono font-semibold text-[#edf2f7] tabular-nums">
              {formatUptime(uptimeMs)}
            </strong>
          </div>
          <div>
            <span className="block text-[11px] text-[#98aab9]">IP / Terkirim</span>
            <strong className="font-mono font-semibold text-[#edf2f7] tabular-nums">
              {staIp !== '--' ? staIp : `${mqttPub} pkt`}
            </strong>
          </div>
        </div>
      </div>

      {/* ESP32 Receiver */}
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#212c3b] bg-[#111720] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.34)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-md border border-[#314156] bg-[#161e2a] text-sky-300">
              <Cpu className="h-4 w-4" strokeWidth={1.8} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#edf2f7]">ESP32 Receiver (Aktuator Palang)</h2>
              <p className="text-xs text-[#98aab9] tabular-nums">
                {rxAgeMs != null
                  ? `Heartbeat terakhir: ${formatAge(rxAgeMs)}`
                  : rxInferred
                    ? 'Sinkron via broker MQTT aktif (menunggu heartbeat RX)'
                    : 'Menunggu koneksi Receiver...'}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              rxOnline
                ? 'border-emerald-500/35 bg-emerald-500/14 text-emerald-300'
                : rxInferred
                  ? 'border-sky-500/35 bg-sky-500/14 text-sky-300'
                  : 'border-rose-500/35 bg-rose-500/15 text-rose-300'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                rxOnline ? 'bg-emerald-400' : rxInferred ? 'bg-sky-400' : 'bg-rose-400'
              }`}
            />
            {rxOnline ? 'ONLINE' : rxInferred ? 'SIAGA BROKER' : 'OFFLINE'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-[#212c3b] pt-2.5 text-xs sm:grid-cols-4">
          <div>
            <span className="block text-[11px] text-[#98aab9]">Mode Operasi</span>
            <strong className="font-semibold uppercase text-[#edf2f7]">
              {rxStatus?.mode || 'AUTO'}
            </strong>
          </div>
          <div>
            <span className="block text-[11px] text-[#98aab9]">Servo 1 &amp; 2</span>
            <strong className="font-mono font-semibold text-[#edf2f7]">D25 &amp; D26</strong>
          </div>
          <div>
            <span className="block text-[11px] text-[#98aab9]">Buzzer &amp; LED</span>
            <strong className="font-mono font-semibold text-[#edf2f7]">D27 / D16 / D17</strong>
          </div>
          <div>
            <span className="block text-[11px] text-[#98aab9]">RSSI / Uptime RX</span>
            <strong className="inline-flex items-center gap-1 font-mono font-semibold text-[#edf2f7] tabular-nums">
              <Wifi className="h-3 w-3 text-[#98aab9]" />
              {rxStatus?.sta_rssi ? `${rxStatus.sta_rssi} dBm` : formatUptime(rxStatus?.uptime_ms)}
            </strong>
          </div>
        </div>
      </div>
    </section>
  );
}
