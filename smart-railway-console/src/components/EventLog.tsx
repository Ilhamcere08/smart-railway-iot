import { Download } from 'lucide-react';
import type { ConsoleEvent } from '../lib/store';

interface EventLogProps {
  logs: ConsoleEvent[];
}

export default function EventLog({ logs }: EventLogProps) {
  const exportCsv = () => {
    if (logs.length === 0) return;
    const header = 'timestamp_iso,waktu,jenis_kejadian,label,nilai\n';
    const body = logs
      .map((l) => `${l.iso},${l.time},${l.category},"${l.label}","${l.value.replace(/"/g, '""')}"`)
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart-railway-log-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Log Kejadian"
      className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
        <div>
          <h2 className="text-sm font-semibold text-[var(--ink)]">Log Kejadian</h2>
          <p className="text-xs text-[var(--muted)]">
            Kereta terdeteksi, palang tutup/buka, perangkat online/offline, dan kontrol manual
          </p>
        </div>

        <button
          type="button"
          disabled={logs.length === 0}
          onClick={exportCsv}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--muted)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Download className="h-3.5 w-3.5" strokeWidth={1.8} />
          <span>Ekspor CSV</span>
        </button>
      </div>

      <div className="max-h-72 overflow-auto rounded-[4px] border border-[var(--border)] bg-[var(--bg)]">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 bg-[var(--surface-alt)] text-[11px] uppercase text-[var(--muted)]">
            <tr>
              <th className="border-b border-[var(--border)] px-3 py-2 font-semibold">Waktu</th>
              <th className="border-b border-[var(--border)] px-3 py-2 font-semibold">Jenis</th>
              <th className="border-b border-[var(--border)] px-3 py-2 font-semibold">Nilai Terkait</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-3 py-6 text-center text-[var(--muted)]">
                  Belum ada kejadian tercatat.
                </td>
              </tr>
            ) : (
              logs.map((row) => (
                <tr key={row.id}>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-[var(--muted)] tabular-nums">
                    {row.time}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-semibold text-[var(--ink)]">
                    {row.label}
                  </td>
                  <td className="px-3 py-2 font-mono text-[var(--ink)]">{row.value}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
