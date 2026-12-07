import { useState } from 'react';
import { Download, Trash2 } from 'lucide-react';

const CATEGORY_BADGE = {
  PALANG: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  SENSOR: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  PERANGKAT: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  KENDALI: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
};

export default function EventLogTable({ logs, onClearLogs }) {
  const [filter, setFilter] = useState('ALL');

  const filteredLogs =
    filter === 'ALL' ? logs : logs.filter((item) => item.category === filter);

  const handleExportCsv = () => {
    if (filteredLogs.length === 0) return;
    const header = 'timestamp_iso,waktu_lokal,kategori,status,keterangan\n';
    const rows = filteredLogs
      .map((row) => {
        const safeMsg = `"${String(row.message).replace(/"/g, '""')}"`;
        return `${row.iso},${row.time},${row.category},${row.status},${safeMsg}`;
      })
      .join('\n');

    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smart-railway-events-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Tabel Log Kejadian Sistem"
      className="flex flex-col gap-3 rounded-lg border border-[#212c3b] bg-[#111720] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.34)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#212c3b] pb-3">
        <div>
          <h2 className="text-sm font-bold text-[#edf2f7]">Log Kejadian Real-time</h2>
          <p className="mt-0.5 text-xs text-[#98aab9]">
            Mencatat otomatis perubahan status palang, pemicu sensor, perintah kontrol, serta status online/offline perangkat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter kategori log"
            className="rounded-md border border-[#314156] bg-[#161e2a] px-2.5 py-1.5 text-xs font-semibold text-[#edf2f7]"
          >
            <option value="ALL">Semua Kategori ({logs.length})</option>
            <option value="PALANG">Palang</option>
            <option value="SENSOR">Pemicu Sensor</option>
            <option value="PERANGKAT">Status Perangkat</option>
            <option value="KENDALI">Perintah Kendali</option>
          </select>

          <button
            type="button"
            disabled={filteredLogs.length === 0}
            onClick={handleExportCsv}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#2e6391] bg-[#1c3d5a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#234c70] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Ekspor CSV</span>
          </button>

          <button
            type="button"
            disabled={logs.length === 0}
            onClick={onClearLogs}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#314156] bg-[#161e2a] px-3 py-1.5 text-xs font-semibold text-[#98aab9] hover:text-[#edf2f7] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Bersihkan</span>
          </button>
        </div>
      </div>

      <div className="max-h-96 overflow-auto rounded-md border border-[#212c3b] bg-[#0c1118]">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 bg-[#161e2a] text-[11px] uppercase text-[#98aab9]">
            <tr>
              <th className="border-b border-[#212c3b] px-3 py-2.5 font-semibold">Waktu</th>
              <th className="border-b border-[#212c3b] px-3 py-2.5 font-semibold">Kategori</th>
              <th className="border-b border-[#212c3b] px-3 py-2.5 font-semibold">Status</th>
              <th className="border-b border-[#212c3b] px-3 py-2.5 font-semibold">Keterangan Kejadian</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#212c3b]">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-[#98aab9]">
                  Belum ada kejadian tercatat pada kategori ini. Biarkan dashboard terhubung ke broker MQTT untuk merekam aktivitas.
                </td>
              </tr>
            ) : (
              filteredLogs.map((row) => (
                <tr key={row.id} className="hover:bg-[#111720]/70">
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-[#98aab9] tabular-nums">
                    {row.time}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <span
                      className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        CATEGORY_BADGE[row.category] || ''
                      }`}
                    >
                      {row.category}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono font-semibold text-[#edf2f7]">
                    {row.status}
                  </td>
                  <td className="px-3 py-2 text-[#edf2f7]">{row.message}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
