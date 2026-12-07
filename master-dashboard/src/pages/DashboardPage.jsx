import { useCallback, useEffect, useRef, useState } from 'react';
import { APP_CONFIG } from '../config';
import { createRailwayMqttClient } from '../lib/mqtt';
import { playGateCloseAlarm, playOfflineWarningBeep } from '../lib/sound';
import Navbar from '../components/Navbar';
import AlertBanner from '../components/AlertBanner';
import DeviceStatusBar from '../components/DeviceStatusBar';
import BarrierGateCard from '../components/BarrierGateCard';
import SensorMetrics from '../components/SensorMetrics';
import RealtimeCharts from '../components/RealtimeCharts';
import ControlPanel from '../components/ControlPanel';
import EventLogTable from '../components/EventLogTable';

function loadSavedTopics() {
  try {
    const raw = localStorage.getItem(APP_CONFIG.auth.topicsStorageKey);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function formatClock(ts = Date.now()) {
  const d = new Date(ts);
  const base = d.toLocaleTimeString('id-ID', { hour12: false });
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  return `${base}.${ms}`;
}

export default function DashboardPage({ session, onLogout }) {
  const savedTopics = loadSavedTopics();
  const [dataTopic, setDataTopic] = useState(
    savedTopics?.dataTopic || APP_CONFIG.mqtt.defaultDataTopic
  );
  const [rxStatusTopic, setRxStatusTopic] = useState(
    savedTopics?.rxStatusTopic || APP_CONFIG.mqtt.defaultRxStatusTopic
  );
  const [controlTopic, setControlTopic] = useState(
    savedTopics?.controlTopic || APP_CONFIG.mqtt.defaultControlTopic
  );

  const [activeTab, setActiveTab] = useState('overview');
  const [brokerState, setBrokerState] = useState('connecting');
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [telemetry, setTelemetry] = useState(null);
  const [txLastSeenAt, setTxLastSeenAt] = useState(null);

  const [rxStatus, setRxStatus] = useState(null);
  const [rxLastSeenAt, setRxLastSeenAt] = useState(null);

  const [controlMode, setControlMode] = useState('auto');
  const [lastTriggerAt, setLastTriggerAt] = useState(0);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const [chartHistory, setChartHistory] = useState([]);
  const [logs, setLogs] = useState([]);
  const [alerts, setAlerts] = useState([]);

  const mqttRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const mountedAtRef = useRef(Date.now());
  const prevGateClosedRef = useRef(false);
  const prevTxOnlineRef = useRef(null);
  const prevRxOnlineRef = useRef(null);
  const prevMagRef = useRef(false);
  const prevNearRef = useRef(false);
  const prevVibRef = useRef(false);
  const txOfflineAlertedRef = useRef(false);
  const rxOfflineAlertedRef = useRef(false);

  const appendLog = useCallback((category, status, message) => {
    const ts = Date.now();
    setLogs((prev) => [
      {
        id: `${ts}-${Math.random().toString(36).slice(2, 7)}`,
        iso: new Date(ts).toISOString(),
        time: formatClock(ts),
        category,
        status,
        message,
      },
      ...prev.slice(0, 299),
    ]);
  }, []);

  const pushAlert = useCallback((key, severity, title, message) => {
    setAlerts((prev) => {
      const filtered = prev.filter((item) => item.key !== key);
      return [
        {
          id: `${key}-${Date.now()}`,
          key,
          severity,
          title,
          message,
          time: formatClock(),
        },
        ...filtered.slice(0, 3),
      ];
    });
  }, []);

  const dismissAlert = useCallback((id) => {
    setAlerts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Inisialisasi klien MQTT WebSocket
  useEffect(() => {
    const client = createRailwayMqttClient({
      dataTopic,
      rxStatusTopic,
      onBrokerStateChange: (state) => {
        setBrokerState(state);
      },
      onTelemetryMessage: (json, receivedAt) => {
        setTelemetry(json);
        setTxLastSeenAt(receivedAt);
        txOfflineAlertedRef.current = false;

        // Evaluasi pemicu sensor sesuai ambang receiver
        const magNow = Boolean(json.hall_detected || json.d34_detected);
        const tofMm = Number(json.distance_mm);
        const nearNow =
          Boolean(json.tof_ok) &&
          !Number.isNaN(tofMm) &&
          tofMm >= 0 &&
          tofMm < APP_CONFIG.thresholds.tofCloseMm;
        const vibVal = Number(json.vib_g ?? 0);
        const vibNow =
          Boolean(json.adxl_ok) && vibVal >= APP_CONFIG.thresholds.vibCloseG;

        if (magNow || nearNow || vibNow) {
          setLastTriggerAt(receivedAt);
        }

        if (magNow && !prevMagRef.current) {
          appendLog(
            'SENSOR',
            'MAGNET AKTIF',
            `Sensor Hall mendeteksi medan magnet (ADC: ${json.hall_analog_raw ?? '--'}, Delta: ${json.hall_delta ?? '--'})`
          );
        }
        if (nearNow && !prevNearRef.current) {
          appendLog(
            'SENSOR',
            'JARAK DEKAT',
            `Objek terdeteksi pada jarak ${tofMm} mm (< ${APP_CONFIG.thresholds.tofCloseMm} mm)`
          );
        }
        if (vibNow && !prevVibRef.current) {
          appendLog(
            'SENSOR',
            'GETARAN KUAT',
            `Getaran rel mencapai ${vibVal.toFixed(3)} g (>= ${APP_CONFIG.thresholds.vibCloseG} g)`
          );
        }

        prevMagRef.current = magNow;
        prevNearRef.current = nearNow;
        prevVibRef.current = vibNow;

        // Tambahkan ke grafik 30 sampel terakhir
        setChartHistory((prev) => {
          const nextItem = {
            timeLabel: new Date(receivedAt).toLocaleTimeString('id-ID', {
              hour12: false,
            }),
            distanceMm:
              json.tof_ok && tofMm >= 0 ? tofMm : null,
            vibG: json.adxl_ok ? Number(vibVal.toFixed(3)) : null,
            hallAdc:
              json.hall_analog_raw != null ? Number(json.hall_analog_raw) : null,
          };
          const updated = [...prev, nextItem];
          return updated.slice(-APP_CONFIG.thresholds.chartMaxSamples);
        });
      },
      onReceiverStatusMessage: (json, receivedAt) => {
        setRxStatus(json);
        setRxLastSeenAt(receivedAt);
        rxOfflineAlertedRef.current = false;
        if (json.mode) {
          setControlMode(String(json.mode).toLowerCase());
        }
      },
    });

    mqttRef.current = client;
    return () => {
      client.disconnect();
      mqttRef.current = null;
    };
    // Sengaja hanya dijalankan saat mount; perubahan topik ditangani updateSubscriptions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Detak waktu 500 ms untuk evaluasi timeout online/offline (5 dtk), alert >10 dtk, dan hold 3 dtk
  useEffect(() => {
    const interval = setInterval(() => {
      setNowTick(Date.now());
    }, 500);
    return () => clearInterval(interval);
  }, []);

  // Hitung status online/offline Transmitter & Receiver (timeout 5 detik + field mqtt_ok & sta_ok)
  const txAgeMs = txLastSeenAt != null ? Math.max(0, nowTick - txLastSeenAt) : null;
  const txFlagsOk =
    telemetry == null
      ? false
      : telemetry.mqtt_ok !== false && telemetry.sta_ok !== false;
  const txOnline =
    txAgeMs != null &&
    txAgeMs <= APP_CONFIG.thresholds.deviceOnlineTimeoutMs &&
    txFlagsOk;

  const rxAgeMs = rxLastSeenAt != null ? Math.max(0, nowTick - rxLastSeenAt) : null;
  const rxFlagsOk =
    rxStatus == null
      ? false
      : rxStatus.mqtt_ok !== false && rxStatus.sta_ok !== false;
  const rxOnline =
    rxAgeMs != null &&
    rxAgeMs <= APP_CONFIG.thresholds.deviceOnlineTimeoutMs &&
    rxFlagsOk;
  const rxInferred = !rxOnline && rxLastSeenAt == null && brokerState === 'connected' && txOnline;

  // Catat log saat Transmitter / Receiver berubah ONLINE <-> OFFLINE & alert > 10 detik
  useEffect(() => {
    if (prevTxOnlineRef.current !== null && prevTxOnlineRef.current !== txOnline) {
      appendLog(
        'PERANGKAT',
        txOnline ? 'TX ONLINE' : 'TX OFFLINE',
        txOnline
          ? `ESP32 Transmitter kembali online (${telemetry?.sta_ip || 'MQTT aktif'})`
          : 'ESP32 Transmitter tidak mengirim data > 5 detik atau koneksi terputus'
      );
    }
    prevTxOnlineRef.current = txOnline;

    const txOfflineDuration =
      txLastSeenAt != null ? nowTick - txLastSeenAt : nowTick - mountedAtRef.current;

    if (
      !txOnline &&
      txOfflineDuration >= APP_CONFIG.thresholds.deviceOfflineAlertMs &&
      !txOfflineAlertedRef.current
    ) {
      txOfflineAlertedRef.current = true;
      pushAlert(
        'tx-offline',
        'warning',
        'Transmitter Offline > 10 Detik',
        'Tidak ada telemetri sensor dari ESP32 Transmitter selama lebih dari 10 detik.'
      );
      if (soundEnabledRef.current) {
        playOfflineWarningBeep();
      }
    }
  }, [txOnline, txLastSeenAt, nowTick, telemetry, appendLog, pushAlert]);

  useEffect(() => {
    if (rxLastSeenAt == null) return;
    if (prevRxOnlineRef.current !== null && prevRxOnlineRef.current !== rxOnline) {
      appendLog(
        'PERANGKAT',
        rxOnline ? 'RX ONLINE' : 'RX OFFLINE',
        rxOnline
          ? 'ESP32 Receiver kembali online'
          : 'ESP32 Receiver tidak mengirim heartbeat > 5 detik'
      );
    }
    prevRxOnlineRef.current = rxOnline;

    if (
      !rxOnline &&
      nowTick - rxLastSeenAt >= APP_CONFIG.thresholds.deviceOfflineAlertMs &&
      !rxOfflineAlertedRef.current
    ) {
      rxOfflineAlertedRef.current = true;
      pushAlert(
        'rx-offline',
        'warning',
        'Receiver Offline > 10 Detik',
        'ESP32 Receiver tidak merespons lebih dari 10 detik.'
      );
      if (soundEnabledRef.current) {
        playOfflineWarningBeep();
      }
    }
  }, [rxOnline, rxLastSeenAt, nowTick, appendLog, pushAlert]);

  // Evaluasi status palang (menggabungkan laporan RX atau perhitungan ambang sensor + hold 3 dtk)
  const activeReasons = [];
  if (telemetry) {
    if (telemetry.hall_detected || telemetry.d34_detected) {
      activeReasons.push('Magnet Terdeteksi');
    }
    if (
      telemetry.tof_ok &&
      Number(telemetry.distance_mm) >= 0 &&
      Number(telemetry.distance_mm) < APP_CONFIG.thresholds.tofCloseMm
    ) {
      activeReasons.push(`ToF ${telemetry.distance_mm} mm (<200 mm)`);
    }
    if (
      telemetry.adxl_ok &&
      Number(telemetry.vib_g) >= APP_CONFIG.thresholds.vibCloseG
    ) {
      activeReasons.push(`Getaran ${Number(telemetry.vib_g).toFixed(2)} g`);
    }
  }

  const holdRemainingMs =
    lastTriggerAt > 0
      ? Math.max(0, APP_CONFIG.thresholds.holdOpenMs - (nowTick - lastTriggerAt))
      : 0;

  let gateClosed = false;
  if (rxOnline && typeof rxStatus?.palang === 'boolean') {
    gateClosed = rxStatus.palang;
  } else if (controlMode === 'close') {
    gateClosed = true;
  } else if (controlMode === 'open') {
    gateClosed = false;
  } else {
    gateClosed = activeReasons.length > 0 || holdRemainingMs > 0;
  }

  // Deteksi perubahan status palang BUKA <-> TUTUP untuk log + alert visual & suara
  useEffect(() => {
    if (prevGateClosedRef.current !== gateClosed) {
      prevGateClosedRef.current = gateClosed;
      if (gateClosed) {
        const reasonText =
          controlMode === 'close'
            ? 'Perintah tes manual (close)'
            : activeReasons.join(', ') || 'Pemicu sensor perlintasan';
        appendLog('PALANG', 'TUTUP', `Palang perlintasan DITUTUP — Pemicu: ${reasonText}`);
        pushAlert(
          'gate-closed',
          'danger',
          'PERINGATAN PALANG DITUTUP',
          `Palang pintu perlintasan tertutup (${reasonText}). Pastikan jalur steril.`
        );
        if (soundEnabledRef.current) {
          playGateCloseAlarm();
        }
      } else {
        appendLog('PALANG', 'BUKA', 'Palang perlintasan kembali TERBUKA (jalur aman)');
      }
    }
  }, [gateClosed, controlMode, activeReasons, appendLog, pushAlert]);

  const handleSaveTopics = ({ dataTopic: nextData, rxStatusTopic: nextRx, controlTopic: nextCtrl }) => {
    setDataTopic(nextData);
    setRxStatusTopic(nextRx);
    setControlTopic(nextCtrl);
    localStorage.setItem(
      APP_CONFIG.auth.topicsStorageKey,
      JSON.stringify({
        dataTopic: nextData,
        rxStatusTopic: nextRx,
        controlTopic: nextCtrl,
      })
    );
    mqttRef.current?.updateSubscriptions(nextData, nextRx);
    appendLog(
      'KENDALI',
      'TOPIK DIUBAH',
      `Langganan topik diperbarui ke Data: ${nextData}, Kontrol: ${nextCtrl}`
    );
  };

  const handleSendCommand = async (payloadObj, label) => {
    if (!mqttRef.current) {
      throw new Error('Klien MQTT belum siap.');
    }
    await mqttRef.current.publishCommand(controlTopic, payloadObj);
    if (payloadObj.cmd === 'test' && payloadObj.mode) {
      setControlMode(payloadObj.mode);
    }
    appendLog(
      'KENDALI',
      'CMD TERKIRIM',
      `${label} dikirim ke ${controlTopic}: ${JSON.stringify(payloadObj)}`
    );
  };

  return (
    <div className="min-h-screen bg-[#0b0f14] text-[#edf2f7]">
      <Navbar
        brokerState={brokerState}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((prev) => !prev)}
        eventCount={logs.length}
        user={session.user}
        onLogout={onLogout}
      />

      <main className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5">
        <AlertBanner alerts={alerts} onDismiss={dismissAlert} />

        {activeTab === 'overview' && (
          <>
            <DeviceStatusBar
              txOnline={txOnline}
              txAgeMs={txAgeMs}
              rxOnline={rxOnline}
              rxAgeMs={rxAgeMs}
              rxInferred={rxInferred}
              telemetry={telemetry}
              rxStatus={rxStatus}
            />

            <BarrierGateCard
              isClosed={gateClosed}
              controlMode={controlMode}
              activeReasons={activeReasons}
              holdRemainingMs={holdRemainingMs}
            />

            <SensorMetrics telemetry={telemetry} />

            <RealtimeCharts history={chartHistory} />

            <ControlPanel
              brokerConnected={brokerState === 'connected'}
              dataTopic={dataTopic}
              rxStatusTopic={rxStatusTopic}
              controlTopic={controlTopic}
              onSaveTopics={handleSaveTopics}
              onSendCommand={handleSendCommand}
            />

            <EventLogTable logs={logs} onClearLogs={() => setLogs([])} />
          </>
        )}

        {activeTab === 'logs' && (
          <EventLogTable logs={logs} onClearLogs={() => setLogs([])} />
        )}

        {activeTab === 'control' && (
          <ControlPanel
            brokerConnected={brokerState === 'connected'}
            dataTopic={dataTopic}
            rxStatusTopic={rxStatusTopic}
            controlTopic={controlTopic}
            onSaveTopics={handleSaveTopics}
            onSendCommand={handleSendCommand}
          />
        )}
      </main>

      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 border-t border-[#212c3b] px-4 py-4 text-xs text-[#98aab9]">
        <span>Smart Railway Master Dashboard &middot; Pemantauan &amp; Kendali Palang Kereta Berbasis MQTT</span>
        <span className="font-mono">
          Topik Data: {dataTopic} &middot; Kontrol: {controlTopic}
        </span>
      </footer>
    </div>
  );
}
