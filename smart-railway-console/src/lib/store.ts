export interface ChartSample {
  timeLabel: string;
  distanceMm: number | null;
  rxDistanceMm: number | null;
  vibG: number | null;
  hallAdc: number | null;
}

export type EventCategory =
  | 'kereta_terdeteksi'
  | 'palang_tutup'
  | 'palang_buka'
  | 'perangkat'
  | 'kontrol_manual';

export interface ConsoleEvent {
  id: string;
  iso: string;
  time: string;
  category: EventCategory;
  label: string;
  value: string;
}

export function formatTimeStamp(ts = Date.now()): string {
  const d = new Date(ts);
  const base = d.toLocaleTimeString('id-ID', { hour12: false });
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  return `${base}.${ms}`;
}

export function createConsoleEvent(
  category: EventCategory,
  label: string,
  value: string
): ConsoleEvent {
  const ts = Date.now();
  return {
    id: `${ts}-${Math.random().toString(36).slice(2, 7)}`,
    iso: new Date(ts).toISOString(),
    time: formatTimeStamp(ts),
    category,
    label,
    value,
  };
}
