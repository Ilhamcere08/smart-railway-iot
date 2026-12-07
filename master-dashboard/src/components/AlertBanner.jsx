import { AlertTriangle, ShieldAlert, X } from 'lucide-react';

export default function AlertBanner({ alerts, onDismiss }) {
  if (!alerts || alerts.length === 0) return null;

  return (
    <div className="flex flex-col gap-2" role="region" aria-label="Notifikasi Peringatan Aktif">
      {alerts.map((alert) => {
        const isDanger = alert.severity === 'danger';
        return (
          <div
            key={alert.id}
            role="alert"
            className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs font-medium shadow-lg ${
              isDanger
                ? 'border-rose-500/45 bg-rose-500/15 text-rose-200'
                : 'border-amber-500/45 bg-amber-500/15 text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {isDanger ? (
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" strokeWidth={2} />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" strokeWidth={2} />
              )}
              <div>
                <span className="font-bold">{alert.title}: </span>
                <span>{alert.message}</span>
                <span className="ml-2 text-[11px] opacity-80 tabular-nums">({alert.time})</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onDismiss(alert.id)}
              aria-label="Tutup peringatan"
              className="cursor-pointer rounded p-1 opacity-80 transition-opacity hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
