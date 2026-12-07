import {
  Activity,
  Bell,
  BellOff,
  FileSpreadsheet,
  LogOut,
  Radio,
  Sliders,
} from 'lucide-react';

const BROKER_BADGE = {
  connected: {
    label: 'Broker Terhubung',
    dot: 'bg-emerald-400',
    cls: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300',
  },
  connecting: {
    label: 'Menyambungkan...',
    dot: 'bg-sky-400',
    cls: 'border-sky-500/35 bg-sky-500/12 text-sky-300',
  },
  reconnecting: {
    label: 'Menyambung Ulang...',
    dot: 'bg-amber-400',
    cls: 'border-amber-500/35 bg-amber-500/12 text-amber-300',
  },
  offline: {
    label: 'Broker Terputus',
    dot: 'bg-rose-400',
    cls: 'border-rose-500/35 bg-rose-500/12 text-rose-300',
  },
  error: {
    label: 'Koneksi Error',
    dot: 'bg-rose-400',
    cls: 'border-rose-500/35 bg-rose-500/12 text-rose-300',
  },
};

export default function Navbar({
  brokerState,
  activeTab,
  onSelectTab,
  soundEnabled,
  onToggleSound,
  eventCount,
  user,
  onLogout,
}) {
  const badge = BROKER_BADGE[brokerState] || BROKER_BADGE.offline;

  const tabs = [
    { id: 'overview', label: 'Dashboard Utama', icon: Activity },
    { id: 'logs', label: `Log Kejadian (${eventCount})`, icon: FileSpreadsheet },
    { id: 'control', label: 'Kendali & Pengaturan', icon: Sliders },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#212c3b] bg-[#111720]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-lg border border-[#314156] bg-[#161e2a] text-sky-300">
            <Radio className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-[#edf2f7]">
              Smart Railway Master Dashboard
            </h1>
            <p className="text-xs text-[#98aab9]">
              Pemantauan &amp; Kendali Palang Perlintasan MQTT &middot; Operator:{' '}
              <span className="font-semibold text-[#edf2f7]">{user}</span>
            </p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Navigasi Dashboard">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                  active
                    ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                    : 'border-transparent bg-transparent text-[#98aab9] hover:border-[#314156] hover:bg-[#161e2a] hover:text-[#edf2f7]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold ${badge.cls}`}
          >
            <span className={`h-2 w-2 rounded-full ${badge.dot}`} />
            <span>{badge.label}</span>
          </span>

          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? 'Matikan suara peringatan' : 'Aktifkan suara peringatan'}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#314156] bg-[#161e2a] px-2.5 py-1.5 text-xs font-semibold text-[#edf2f7] transition-colors hover:border-[#455b78] hover:bg-[#1c2636]"
          >
            {soundEnabled ? (
              <>
                <Bell className="h-3.5 w-3.5 text-amber-300" strokeWidth={1.8} />
                <span className="hidden sm:inline">Suara Aktif</span>
              </>
            ) : (
              <>
                <BellOff className="h-3.5 w-3.5 text-[#98aab9]" strokeWidth={1.8} />
                <span className="hidden sm:inline">Suara Bisu</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#314156] bg-[#161e2a] px-2.5 py-1.5 text-xs font-semibold text-rose-300 transition-colors hover:border-rose-500/45 hover:bg-rose-500/12"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
