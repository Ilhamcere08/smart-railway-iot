import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  Cpu,
  LayoutGrid,
  ListChecks,
  LogOut,
  Moon,
  RadioTower,
  Settings,
  SlidersHorizontal,
  Sun,
  TrainFront,
} from 'lucide-react';
import { CONSOLE_CONFIG } from '../config';
import {
  createConsoleMqttClient,
  isDeviceOnline,
  type BrokerState,
  type ConsoleMqttClient,
  type ManualCommandState,
  type ReceiverStatusPayload,
  type TransmitterPayload,
} from '../lib/mqtt';
import {
  evaluateTrainTriggers,
  markUserInteraction,
  playWarningTone,
  sendBrowserNotification,
} from '../lib/alarm';
import { createConsoleEvent, type ChartSample, type ConsoleEvent } from '../lib/store';
import type { AuthSession } from '../lib/auth';
import AlertBanner from '../components/AlertBanner';
import CrossingDiagram from '../components/CrossingDiagram';
import ControlPanel from '../components/ControlPanel';
import SensorCharts from '../components/SensorCharts';
import EventLog from '../components/EventLog';

interface ConsoleProps {
  session: AuthSession;
  onLogout: () => void;
}

function formatUptime(ms: number | undefined): string {
  if (!ms || ms < 0) return '--';
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}j ${m}m ${r}d`;
  if (m > 0) return `${m}m ${r}d`;
  return `${r}d`;
}

type NavSection = 'all' | 'overview' | 'charts' | 'logs' | 'settings';

const THRESHOLDS_STORAGE_KEY = 'sr_console_thresholds_v1';

interface DetectionThresholds {
  tofCloseMm: number;
  vibCloseG: number;
  holdOpenMs: number;
}

function loadSavedThresholds(): DetectionThresholds {
  try {
    const raw = localStorage.getItem(THRESHOLDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DetectionThresholds>;
      return {
        tofCloseMm: Number(parsed.tofCloseMm) > 0 ? Number(parsed.tofCloseMm) : CONSOLE_CONFIG.thresholds.tofCloseMm,
        vibCloseG: Number(parsed.vibCloseG) > 0 ? Number(parsed.vibCloseG) : CONSOLE_CONFIG.thresholds.vibCloseG,
        holdOpenMs: Number(parsed.holdOpenMs) >= 0 ? Number(parsed.holdOpenMs) : CONSOLE_CONFIG.thresholds.holdOpenMs,
      };
    }
  } catch {
    // ignore
  }
  return {
    tofCloseMm: CONSOLE_CONFIG.thresholds.tofCloseMm,
    vibCloseG: CONSOLE_CONFIG.thresholds.vibCloseG,
    holdOpenMs: CONSOLE_CONFIG.thresholds.holdOpenMs,
  };
}

export default function Console({ session, onLogout }: ConsoleProps) {
  const [activeNav, setActiveNav] = useState<NavSection>('all');
  const [thresholds, setThresholds] = useState<DetectionThresholds>(loadSavedThresholds);
  const [draftTof, setDraftTof] = useState(() => String(loadSavedThresholds().tofCloseMm));
  const [draftVib, setDraftVib] = useState(() => String(loadSavedThresholds().vibCloseG));
  const [draftHoldSec, setDraftHoldSec] = useState(() =>
    String(loadSavedThresholds().holdOpenMs / 1000)
  );
  const [paramSavedMsg, setParamSavedMsg] = useState('');
  const thresholdsRef = useRef(thresholds);
  thresholdsRef.current = thresholds;
  const [darkTheme, setDarkTheme] = useState<boolean>(() => {
    const saved = localStorage.getItem(CONSOLE_CONFIG.auth.themeKey);
    return saved !== 'light';
  });

  const [brokerState, setBrokerState] = useState<BrokerState>('connecting');
  const [telemetry, setTelemetry] = useState<TransmitterPayload | null>(null);
  const [txLastSeen, setTxLastSeen] = useState<number | null>(null);
  const [rxStatus, setRxStatus] = useState<ReceiverStatusPayload | null>(null);
  const [rxLastSeen, setRxLastSeen] = useState<number | null>(null);

  const [nowTick, setNowTick] = useState(() => Date.now());
  const [warningStartedAt, setWarningStartedAt] = useState<number | null>(null);
  const [history, setHistory] = useState<ChartSample[]>([]);
  const [logs, setLogs] = useState<ConsoleEvent[]>([]);

  const [commandStatus, setCommandStatus] = useState<
    'idle' | 'waiting' | 'confirmed' | 'timeout'
  >('idle');
  const [lastCommandState, setLastCommandState] = useState<ManualCommandState | null>(null);

  const mqttRef = useRef<ConsoleMqttClient | null>(null);
  const ackTimerRef = useRef<number | null>(null);

  const prevTrainRef = useRef(false);
  const prevGateRef = useRef<boolean | null>(null);
  const prevTxOnlineRef = useRef<boolean | null>(null);
  const prevRxOnlineRef = useRef<boolean | null>(null);
  const latestRxTofRef = useRef<number | null>(null);
  const lastBeepSecRef = useRef<number | null>(null);

  const pushLog = useCallback(
    (category: ConsoleEvent['category'], label: string, value: string) => {
      setLogs((prev) => [createConsoleEvent(category, label, value), ...prev.slice(0, 299)]);
    },
    []
  );

  // Terapkan tema gelap (#111312) atau terang hangat (#EDEBE6)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkTheme);
    localStorage.setItem(CONSOLE_CONFIG.auth.themeKey, darkTheme ? 'dark' : 'light');
  }, [darkTheme]);

  // Catat interaksi pengguna untuk kebijakan autoplay Web Audio API
  useEffect(() => {
    const onFirstClick = () => markUserInteraction();
    window.addEventListener('pointerdown', onFirstClick, { once: true });
    return () => window.removeEventListener('pointerdown', onFirstClick);
  }, []);

  // Koneksi MQTT
  useEffect(() => {
    const client = createConsoleMqttClient({
      onBrokerState: (state) => setBrokerState(state),
      onTelemetry: (data, receivedAt) => {
        setTelemetry(data);
        setTxLastSeen(receivedAt);

        const evalRes = evaluateTrainTriggers(data, thresholdsRef.current);
        if (evalRes.trainDetected) {
          setWarningStartedAt((curr) => (curr === null ? receivedAt : curr));
        }

        setHistory((prev) => {
          const sample: ChartSample = {
            timeLabel: new Date(receivedAt).toLocaleTimeString('id-ID', { hour12: false }),
            distanceMm:
              data.tof_ok && data.distance_mm >= 0 ? data.distance_mm : null,
            rxDistanceMm: latestRxTofRef.current,
            vibG: data.adxl_ok ? Number(data.vib_g.toFixed(3)) : null,
            hallAdc:
              typeof data.hall_analog_raw === 'number' ? data.hall_analog_raw : null,
          };
          return [...prev, sample].slice(-CONSOLE_CONFIG.thresholds.maxChartSamples);
        });
      },
      onReceiverStatus: (data, receivedAt) => {
        setRxStatus(data);
        setRxLastSeen(receivedAt);
        latestRxTofRef.current =
          data.tof_ok && typeof data.distance_mm === 'number' && data.distance_mm >= 0
            ? data.distance_mm
            : null;

        const rxEval = evaluateTrainTriggers(null, thresholdsRef.current, data);
        if (rxEval.trainDetected) {
          setWarningStartedAt((curr) => (curr === null ? receivedAt : curr));
        }

        if (latestRxTofRef.current !== null) {
          setTxLastSeen((currTx) => {
            if (!currTx || receivedAt - currTx > CONSOLE_CONFIG.thresholds.deviceTimeoutMs) {
              setHistory((prev) => {
                const sample: ChartSample = {
                  timeLabel: new Date(receivedAt).toLocaleTimeString('id-ID', { hour12: false }),
                  distanceMm: null,
                  rxDistanceMm: latestRxTofRef.current,
                  vibG: null,
                  hallAdc: null,
                };
                return [...prev, sample].slice(-CONSOLE_CONFIG.thresholds.maxChartSamples);
              });
            }
            return currTx;
          });
        }
      },
    });

    mqttRef.current = client;
    return () => {
      client.disconnect();
      mqttRef.current = null;
    };
  }, []);

  // Tick 250 ms agar hitungan mundur 10 -> 1 detik responsif dan akurat
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const txOnline = isDeviceOnline(txLastSeen, nowTick);
  const rxOnline = isDeviceOnline(rxLastSeen, nowTick);
  const brokerOnline = brokerState === 'connected';

  const triggerEval = evaluateTrainTriggers(
    txOnline ? telemetry : null,
    thresholds,
    rxOnline ? rxStatus : null
  );

  // Status palang aktual dari receiver (tidak ditebak)
  const actualGateClosed: boolean | null =
    rxOnline && typeof rxStatus?.palang === 'boolean' ? rxStatus.palang : null;
  const controlMode: 'auto' | 'open' | 'close' = rxStatus?.mode || 'auto';

  // Hitungan mundur 10 -> 1 detik saat kereta terdeteksi sebelum petugas menutup palang
  const COUNTDOWN_DURATION_MS = 10000;
  const countdownSec: number | null =
    warningStartedAt !== null
      ? Math.max(0, Math.ceil((COUNTDOWN_DURATION_MS - (nowTick - warningStartedAt)) / 1000))
      : null;

  // Reset hitungan mundur jika palang sudah ditutup petugas atau pemicu hilang & countdown selesai
  useEffect(() => {
    if (warningStartedAt === null) {
      lastBeepSecRef.current = null;
      return;
    }
    if (actualGateClosed === true) {
      if (!triggerEval.trainDetected) {
        setWarningStartedAt(null);
      }
      return;
    }
    if (!triggerEval.trainDetected && countdownSec === 0) {
      setWarningStartedAt(null);
    }
  }, [warningStartedAt, actualGateClosed, triggerEval.trainDetected, countdownSec]);

  // Bunyi peringatan tiap detik selama hitungan mundur 10 -> 1 (saat palang masih terbuka)
  useEffect(() => {
    if (countdownSec !== null && countdownSec > 0 && actualGateClosed !== true) {
      if (lastBeepSecRef.current !== countdownSec) {
        lastBeepSecRef.current = countdownSec;
        playWarningTone();
      }
    }
  }, [countdownSec, actualGateClosed]);

  // Konfirmasi perintah manual dari data status receiver
  useEffect(() => {
    if (commandStatus !== 'waiting' || !lastCommandState || !rxOnline || !rxStatus) return;

    const confirmed =
      (lastCommandState === 'auto' && rxStatus.mode === 'auto') ||
      (lastCommandState === 'close' && rxStatus.mode === 'close' && rxStatus.palang === true) ||
      (lastCommandState === 'open' && rxStatus.mode === 'open' && rxStatus.palang === false);

    if (confirmed) {
      if (ackTimerRef.current) window.clearTimeout(ackTimerRef.current);
      setCommandStatus('confirmed');
      pushLog('kontrol_manual', 'KONTROL DIKONFIRMASI', `mode=${lastCommandState}`);
    }
  }, [commandStatus, lastCommandState, rxOnline, rxStatus, pushLog]);

  // Log perubahan kereta terdeteksi + bunyi + notifikasi browser
  useEffect(() => {
    if (triggerEval.trainDetected && !prevTrainRef.current) {
      const reasonStr = triggerEval.reasons.join(', ');
      pushLog('kereta_terdeteksi', 'KERETA TERDETEKSI', reasonStr);
      playWarningTone();
      sendBrowserNotification('KERETA TERDETEKSI', `Pemicu: ${reasonStr}`);
    }
    prevTrainRef.current = triggerEval.trainDetected;
  }, [triggerEval.trainDetected, triggerEval.reasons, pushLog]);

  // Log perubahan status palang aktual dari receiver
  useEffect(() => {
    if (actualGateClosed === null) return;
    if (prevGateRef.current !== null && prevGateRef.current !== actualGateClosed) {
      pushLog(
        actualGateClosed ? 'palang_tutup' : 'palang_buka',
        actualGateClosed ? 'PALANG TUTUP' : 'PALANG BUKA',
        `mode=${controlMode}`
      );
    }
    prevGateRef.current = actualGateClosed;
  }, [actualGateClosed, controlMode, pushLog]);

  // Log online/offline perangkat
  useEffect(() => {
    if (prevTxOnlineRef.current !== null && prevTxOnlineRef.current !== txOnline) {
      pushLog(
        'perangkat',
        txOnline ? 'TRANSMITTER ONLINE' : 'TRANSMITTER OFFLINE',
        txOnline ? telemetry?.sta_ip || 'MQTT' : 'Timeout > 5 dtk'
      );
    }
    prevTxOnlineRef.current = txOnline;
  }, [txOnline, telemetry?.sta_ip, pushLog]);

  useEffect(() => {
    if (prevRxOnlineRef.current !== null && prevRxOnlineRef.current !== rxOnline) {
      pushLog(
        'perangkat',
        rxOnline ? 'RECEIVER ONLINE' : 'RECEIVER OFFLINE',
        rxOnline ? 'Heartbeat aktif' : 'Timeout > 5 dtk'
      );
    }
    prevRxOnlineRef.current = rxOnline;
  }, [rxOnline, pushLog]);

  const sendCommand = (state: ManualCommandState) => {
    if (!mqttRef.current) return;
    if (ackTimerRef.current) window.clearTimeout(ackTimerRef.current);

    setLastCommandState(state);
    setCommandStatus('waiting');
    pushLog('kontrol_manual', 'KIRIM KONTROL', `{"cmd":"manual","state":"${state}"}`);

    mqttRef.current.publishManualCommand(state).catch(() => {
      setCommandStatus('timeout');
    });

    ackTimerRef.current = window.setTimeout(() => {
      setCommandStatus((curr) => (curr === 'waiting' ? 'timeout' : curr));
    }, CONSOLE_CONFIG.thresholds.commandAckTimeoutMs);
  };

  const requestNotifPermission = () => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  };

  const clockStr = new Date(nowTick).toLocaleTimeString('id-ID', { hour12: false });

  const navItems: { id: NavSection; label: string; icon: typeof LayoutGrid }[] = [
    { id: 'all', label: 'Semua', icon: LayoutGrid },
    { id: 'overview', label: 'Ringkasan', icon: SlidersHorizontal },
    { id: 'charts', label: 'Grafik', icon: Activity },
    { id: 'logs', label: 'Log', icon: ListChecks },
    { id: 'settings', label: 'Parameter', icon: Settings },
  ];

  const showOverview = activeNav === 'all' || activeNav === 'overview';
  const showCharts = activeNav === 'all' || activeNav === 'charts';
  const showLogs = activeNav === 'all' || activeNav === 'logs';
  const showSettings = activeNav === 'all' || activeNav === 'settings';

  const handleSaveThresholds = (e: React.FormEvent) => {
    e.preventDefault();
    const next: DetectionThresholds = {
      tofCloseMm: Math.max(50, Math.min(2000, Number(draftTof) || CONSOLE_CONFIG.thresholds.tofCloseMm)),
      vibCloseG: Math.max(0.05, Math.min(5, Number(draftVib) || CONSOLE_CONFIG.thresholds.vibCloseG)),
      holdOpenMs: Math.max(0, Math.min(30000, Math.round((Number(draftHoldSec) || 0) * 1000))),
    };
    setThresholds(next);
    setDraftTof(String(next.tofCloseMm));
    setDraftVib(String(next.vibCloseG));
    setDraftHoldSec(String(next.holdOpenMs / 1000));
    localStorage.setItem(THRESHOLDS_STORAGE_KEY, JSON.stringify(next));
    mqttRef.current?.publishReceiverConfig(next.tofCloseMm, next.holdOpenMs);
    setParamSavedMsg('Parameter disimpan & dikirim ke Receiver.');
    window.setTimeout(() => setParamSavedMsg(''), 2500);
  };

  const handleResetThresholds = () => {
    const def: DetectionThresholds = {
      tofCloseMm: CONSOLE_CONFIG.thresholds.tofCloseMm,
      vibCloseG: CONSOLE_CONFIG.thresholds.vibCloseG,
      holdOpenMs: CONSOLE_CONFIG.thresholds.holdOpenMs,
    };
    setThresholds(def);
    setDraftTof(String(def.tofCloseMm));
    setDraftVib(String(def.vibCloseG));
    setDraftHoldSec(String(def.holdOpenMs / 1000));
    localStorage.removeItem(THRESHOLDS_STORAGE_KEY);
    mqttRef.current?.publishReceiverConfig(def.tofCloseMm, def.holdOpenMs);
    setParamSavedMsg('Direset ke default.');
    window.setTimeout(() => setParamSavedMsg(''), 2500);
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* 1. Header */}
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <TrainFront className="h-5 w-5 text-[var(--ink)]" strokeWidth={1.8} />
            <div>
              <h1 className="text-sm font-bold text-[var(--ink)] sm:text-base">
                {CONSOLE_CONFIG.crossingName}
              </h1>
              <p className="text-xs text-[var(--muted)]">
                Operator: <span className="font-mono">{session.user}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className="rounded-[4px] border px-2 py-1 font-mono font-semibold"
              style={{
                borderColor: brokerOnline ? 'var(--ok)' : 'var(--alarm)',
                color: brokerOnline ? 'var(--ok)' : 'var(--alarm)',
              }}
            >
              BROKER: {brokerOnline ? 'ONLINE' : 'OFFLINE'}
            </span>

            <span className="rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] px-2 py-1 font-mono tabular-nums">
              {clockStr}
            </span>

            <span
              className="rounded-[4px] border px-2 py-1 font-mono font-semibold uppercase"
              style={{
                borderColor: controlMode === 'auto' ? 'var(--ok)' : 'var(--warn)',
                color: controlMode === 'auto' ? 'var(--ok)' : 'var(--warn)',
              }}
            >
              MODE: {controlMode === 'auto' ? 'OTOMATIS' : 'MANUAL'}
            </span>

            <button
              type="button"
              onClick={requestNotifPermission}
              title="Aktifkan izin notifikasi browser"
              className="cursor-pointer rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] p-1.5 text-[var(--ink)]"
            >
              <Bell className="h-4 w-4" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={() => setDarkTheme((d) => !d)}
              title="Ganti tema terang/gelap"
              className="cursor-pointer rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] p-1.5 text-[var(--ink)]"
            >
              {darkTheme ? (
                <Sun className="h-4 w-4" strokeWidth={1.8} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.8} />
              )}
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] px-2.5 py-1.5 font-semibold text-[var(--ink)]"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-4 px-4 py-4">
        {/* Left Vertical Dock (Corbel-style navigation rhythm) */}
        <aside
          aria-label="Navigasi Konsol"
          className="hidden w-14 shrink-0 flex-col items-center gap-2 self-start rounded-[8px] border border-[var(--border)] bg-[var(--surface)] py-3 lg:sticky lg:top-4 lg:flex"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                title={item.label}
                className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-[6px] border transition-colors ${
                  active
                    ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                    : 'border-transparent text-[var(--muted)] hover:border-[var(--border)] hover:bg-[var(--surface-alt)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.8} />
              </button>
            );
          })}
        </aside>

        <main className="flex min-w-0 flex-1 flex-col gap-4">
          {/* Mobile / Tablet Pill Nav */}
          <nav
            aria-label="Navigasi Konsol Mobile"
            className="flex flex-wrap items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-1.5 lg:hidden"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--ink)] text-[var(--bg)]'
                      : 'text-[var(--muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <AlertBanner
            trainDetected={triggerEval.trainDetected}
            reasons={triggerEval.reasons}
            countdownSec={countdownSec}
            actualGateClosed={actualGateClosed}
            brokerOnline={brokerOnline}
            rxHoldRemMs={rxOnline ? rxStatus?.hold_rem_ms ?? 0 : 0}
            txPassMs={
              (rxOnline ? rxStatus?.tx_pass_ms : undefined) ??
              telemetry?.train_pass_ms ??
              0
            }
            extraHoldMs={thresholds.holdOpenMs}
            onCloseGateManual={() => sendCommand('close')}
          />

          {showOverview && (
            /* Grid Responsif: Desktop 3 kolom (diagram 2 + status/kontrol 1), Tablet 2 kolom, HP 1 kolom */
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {/* Panel Kiri: Diagram Skematik SVG */}
              <div className="md:col-span-2 lg:col-span-2">
                <CrossingDiagram
                  actualGateClosed={actualGateClosed}
                  distanceMm={
                    rxOnline && rxStatus?.tof_ok && (rxStatus.distance_mm ?? -1) >= 0
                      ? rxStatus.distance_mm!
                      : telemetry?.distance_mm ?? null
                  }
                  txDistanceMm={
                    txOnline && telemetry?.tof_ok && telemetry.distance_mm >= 0
                      ? telemetry.distance_mm
                      : null
                  }
                  rxDistanceMm={
                    rxOnline && rxStatus?.tof_ok && (rxStatus.distance_mm ?? -1) >= 0
                      ? rxStatus.distance_mm!
                      : null
                  }
                  tofOk={Boolean(
                    (rxOnline && rxStatus?.tof_ok) || (txOnline && telemetry?.tof_ok)
                  )}
                  magnetDetected={Boolean(telemetry?.hall_detected || telemetry?.d34_detected)}
                />
              </div>

              {/* Panel Kanan: Kontrol Manual + Status 2 Perangkat + Nilai Real-time */}
              <div className="flex flex-col gap-4 md:col-span-2 lg:col-span-1">
                <ControlPanel
                  brokerOnline={brokerOnline}
                  actualGateClosed={actualGateClosed}
                  controlMode={controlMode}
                  trainDetected={triggerEval.trainDetected}
                  commandStatus={commandStatus}
                  lastCommandState={lastCommandState}
                  onSendCommand={sendCommand}
                  onRetryCommand={() => lastCommandState && sendCommand(lastCommandState)}
                />

                <section
                  aria-label="Status Perangkat dan Telemetri"
                  className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-4"
                >
                  <h2 className="mb-3 border-b border-[var(--border)] pb-2 text-sm font-semibold text-[var(--ink)]">
                    Status Perangkat &amp; Nilai Real-time
                  </h2>

                  <div className="space-y-2 border-b border-[var(--border)] pb-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <RadioTower className="h-3.5 w-3.5 text-[var(--muted)]" strokeWidth={1.8} />
                        Transmitter ESP32
                      </span>
                      <span
                        className="font-mono font-semibold"
                        style={{ color: txOnline ? 'var(--ok)' : 'var(--alarm)' }}
                      >
                        {txOnline ? 'ONLINE' : 'OFFLINE'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Cpu className="h-3.5 w-3.5 text-[var(--muted)]" strokeWidth={1.8} />
                        Receiver ESP32
                      </span>
                      <span
                        className="font-mono font-semibold"
                        style={{ color: rxOnline ? 'var(--ok)' : 'var(--alarm)' }}
                      >
                        {rxOnline ? 'ONLINE' : 'OFFLINE'}
                      </span>
                    </div>
                  </div>

                  <dl className="mt-3 space-y-2 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[var(--muted)]">Jarak ToF TX (VL53L0X)</dt>
                      <dd className="text-right font-mono font-semibold tabular-nums">
                        {telemetry?.tof_ok && telemetry.distance_mm >= 0
                          ? `${telemetry.distance_mm} mm`
                          : '--'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[var(--muted)]">Jarak ToF RX (D21/D22)</dt>
                      <dd className="text-right font-mono font-semibold tabular-nums">
                        {rxOnline && rxStatus?.tof_ok && (rxStatus.distance_mm ?? -1) >= 0
                          ? `${rxStatus.distance_mm} mm`
                          : '--'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[var(--muted)]">Durasi Kereta (ToF TX)</dt>
                      <dd className="text-right font-mono font-semibold tabular-nums">
                        {((rxOnline ? rxStatus?.tx_pass_ms : undefined) ??
                          telemetry?.train_pass_ms ??
                          0) > 0
                          ? `${(
                              (((rxOnline ? rxStatus?.tx_pass_ms : undefined) ??
                                telemetry?.train_pass_ms ??
                                0) as number) / 1000
                            ).toFixed(2)} dtk`
                          : '--'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[var(--muted)]">Getaran (ADXL345)</dt>
                      <dd className="text-right font-mono font-semibold tabular-nums">
                        {telemetry?.adxl_ok ? `${telemetry.vib_g.toFixed(3)} g` : '--'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[var(--muted)]">ADC Magnet (Hall)</dt>
                      <dd className="text-right font-mono font-semibold tabular-nums">
                        {telemetry?.hall_analog_raw != null ? telemetry.hall_analog_raw : '--'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[var(--muted)]">RSSI WiFi (TX)</dt>
                      <dd className="text-right font-mono font-semibold tabular-nums">
                        {telemetry?.sta_rssi ? `${telemetry.sta_rssi} dBm` : '--'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[var(--muted)]">Uptime (TX)</dt>
                      <dd className="text-right font-mono font-semibold tabular-nums">
                        {formatUptime(telemetry?.uptime_ms)}
                      </dd>
                    </div>
                  </dl>
                </section>
              </div>
            </div>
          )}

          {/* 4. Grafik 60 Sampel Terakhir */}
          {showCharts && <SensorCharts history={history} />}

          {/* 5. Log Kejadian & Ekspor CSV */}
          {showLogs && <EventLog logs={logs} />}

          {/* 6. Pengaturan Parameter Deteksi Kereta */}
          {showSettings && (
            <section
              aria-label="Pengaturan Parameter Deteksi"
              className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2">
                <h2 className="text-sm font-semibold text-[var(--ink)]">
                  Parameter Deteksi Kereta (Web Console)
                </h2>
                {paramSavedMsg && (
                  <span className="font-mono text-xs font-semibold text-[var(--ok)]">
                    {paramSavedMsg}
                  </span>
                )}
              </div>

              <form
                onSubmit={handleSaveThresholds}
                className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end"
              >
                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-[var(--muted)]">Ambang Jarak ToF (mm)</span>
                  <input
                    type="number"
                    min={50}
                    max={2000}
                    step={10}
                    value={draftTof}
                    onChange={(e) => setDraftTof(e.target.value)}
                    className="rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-[var(--muted)]">Ambang Getaran (g)</span>
                  <input
                    type="number"
                    min={0.05}
                    max={5}
                    step={0.05}
                    value={draftVib}
                    onChange={(e) => setDraftVib(e.target.value)}
                    className="rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-[var(--muted)]">Tambahan Delay Buka (detik)</span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    step={0.5}
                    value={draftHoldSec}
                    onChange={(e) => setDraftHoldSec(e.target.value)}
                    className="rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]"
                  />
                </label>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 cursor-pointer rounded-[4px] bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-[var(--bg)]"
                  >
                    Simpan
                  </button>
                  <button
                    type="button"
                    onClick={handleResetThresholds}
                    className="cursor-pointer rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)]"
                  >
                    Reset
                  </button>
                </div>
              </form>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
