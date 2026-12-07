import { useState } from 'react';
import {
  Check,
  Lock,
  RefreshCw,
  RotateCcw,
  Send,
  Settings,
  Unlock,
} from 'lucide-react';
import { APP_CONFIG } from '../config';

const COMMAND_PRESETS = [
  {
    id: 'close',
    label: 'Tes Tutup Palang',
    desc: 'Memaksa servo palang ke posisi TUTUP (0°) dan menyalakan alarm.',
    payload: { cmd: 'test', mode: 'close' },
    icon: Lock,
    tone: 'border-rose-500/40 bg-rose-500/14 text-rose-200 hover:bg-rose-500/22',
  },
  {
    id: 'open',
    label: 'Tes Buka Palang',
    desc: 'Memaksa servo palang ke posisi BUKA (90°) dan mematikan alarm.',
    payload: { cmd: 'test', mode: 'open' },
    icon: Unlock,
    tone: 'border-emerald-500/40 bg-emerald-500/14 text-emerald-200 hover:bg-emerald-500/22',
  },
  {
    id: 'auto',
    label: 'Kembalikan Mode Auto',
    desc: 'Mengembalikan kendali palang otomatis mengikuti sensor Transmitter.',
    payload: { cmd: 'test', mode: 'auto' },
    icon: RefreshCw,
    tone: 'border-sky-500/40 bg-sky-500/14 text-sky-200 hover:bg-sky-500/22',
  },
  {
    id: 'reset_stats',
    label: 'Reset Statistik Sensor',
    desc: 'Mereset nilai Min/Max ToF, Peak getaran, dan mengkalibrasi ulang titik nol.',
    payload: { cmd: 'reset_stats' },
    icon: RotateCcw,
    tone: 'border-amber-500/40 bg-amber-500/14 text-amber-200 hover:bg-amber-500/22',
  },
];

export default function ControlPanel({
  brokerConnected,
  dataTopic,
  rxStatusTopic,
  controlTopic,
  onSaveTopics,
  onSendCommand,
}) {
  const [pendingCmd, setPendingCmd] = useState(null);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [draftDataTopic, setDraftDataTopic] = useState(dataTopic);
  const [draftRxTopic, setDraftRxTopic] = useState(rxStatusTopic);
  const [draftCtrlTopic, setDraftCtrlTopic] = useState(controlTopic);
  const [topicSavedMsg, setTopicSavedMsg] = useState('');

  const handleConfirmSend = async () => {
    if (!pendingCmd) return;
    setSending(true);
    setFeedback(null);
    try {
      await onSendCommand(pendingCmd.payload, pendingCmd.label);
      setFeedback({
        ok: true,
        text: `Perintah "${pendingCmd.label}" berhasil dikirim ke ${controlTopic}.`,
      });
      setPendingCmd(null);
    } catch (err) {
      setFeedback({
        ok: false,
        text: err?.message || 'Gagal mengirim perintah MQTT.',
      });
    } finally {
      setSending(false);
    }
  };

  const handleTopicSubmit = (e) => {
    e.preventDefault();
    onSaveTopics({
      dataTopic: draftDataTopic.trim() || APP_CONFIG.mqtt.defaultDataTopic,
      rxStatusTopic: draftRxTopic.trim() || APP_CONFIG.mqtt.defaultRxStatusTopic,
      controlTopic: draftCtrlTopic.trim() || APP_CONFIG.mqtt.defaultControlTopic,
    });
    setTopicSavedMsg('Topik MQTT berhasil diperbarui.');
    setTimeout(() => setTopicSavedMsg(''), 3000);
  };

  const handleResetDefaultTopics = () => {
    setDraftDataTopic(APP_CONFIG.mqtt.defaultDataTopic);
    setDraftRxTopic(APP_CONFIG.mqtt.defaultRxStatusTopic);
    setDraftCtrlTopic(APP_CONFIG.mqtt.defaultControlTopic);
    onSaveTopics({
      dataTopic: APP_CONFIG.mqtt.defaultDataTopic,
      rxStatusTopic: APP_CONFIG.mqtt.defaultRxStatusTopic,
      controlTopic: APP_CONFIG.mqtt.defaultControlTopic,
    });
    setTopicSavedMsg('Dikembalikan ke topik default.');
    setTimeout(() => setTopicSavedMsg(''), 3000);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Panel Kendali Jarak Jauh MQTT */}
      <section
        aria-label="Panel Kendali Palang MQTT"
        className="flex flex-col justify-between gap-4 rounded-lg border border-[#212c3b] bg-[#111720] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.34)]"
      >
        <div className="border-b border-[#212c3b] pb-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#edf2f7]">
              Panel Kendali Jarak Jauh (MQTT)
            </h2>
            <span className="font-mono text-[11px] text-sky-300">{controlTopic}</span>
          </div>
          <p className="mt-0.5 text-xs text-[#98aab9]">
            Setiap tombol meminta konfirmasi terlebih dahulu sebelum mempublikasikan payload JSON ke Receiver/Transmitter.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {COMMAND_PRESETS.map((item) => {
            const Icon = item.icon;
            const selected = pendingCmd?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!brokerConnected || sending}
                onClick={() => {
                  setFeedback(null);
                  setPendingCmd(item);
                }}
                className={`flex cursor-pointer flex-col items-start gap-1 rounded-md border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${item.tone} ${
                  selected ? 'ring-2 ring-sky-400' : ''
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold">
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.9} />
                  <span>{item.label}</span>
                </div>
                <span className="text-[11px] opacity-85">{item.desc}</span>
              </button>
            );
          })}
        </div>

        {/* Konfirmasi Inline Sebelum Kirim */}
        {pendingCmd && (
          <div className="rounded-md border border-sky-500/40 bg-[#0c1118] p-3 text-xs">
            <div className="font-semibold text-[#edf2f7]">
              Konfirmasi Pengiriman Perintah: {pendingCmd.label}
            </div>
            <p className="mt-1 text-[#98aab9]">
              Payload yang akan dikirim ke <code className="text-sky-300">{controlTopic}</code>:
            </p>
            <pre className="mt-1.5 overflow-x-auto rounded border border-[#212c3b] bg-[#111720] px-2.5 py-1.5 font-mono text-[11px] text-sky-200">
              {JSON.stringify(pendingCmd.payload)}
            </pre>
            <div className="mt-2.5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={sending}
                onClick={() => setPendingCmd(null)}
                className="cursor-pointer rounded border border-[#314156] bg-[#161e2a] px-3 py-1.5 font-semibold text-[#edf2f7] hover:bg-[#1e2938]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={handleConfirmSend}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-sky-500/50 bg-sky-600 px-3 py-1.5 font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{sending ? 'Mengirim...' : 'Ya, Kirim Perintah'}</span>
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-md border px-3 py-2 text-xs font-medium ${
              feedback.ok
                ? 'border-emerald-500/35 bg-emerald-500/14 text-emerald-300'
                : 'border-rose-500/35 bg-rose-500/14 text-rose-300'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </section>

      {/* Panel Pengaturan Topik MQTT */}
      <section
        aria-label="Pengaturan Topik MQTT"
        className="flex flex-col justify-between gap-4 rounded-lg border border-[#212c3b] bg-[#111720] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.34)]"
      >
        <div className="border-b border-[#212c3b] pb-3">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-sky-400" strokeWidth={1.8} />
            <h2 className="text-sm font-bold text-[#edf2f7]">Pengaturan Topik MQTT</h2>
          </div>
          <p className="mt-0.5 text-xs text-[#98aab9]">
            Broker aktif: <code className="font-mono text-sky-300">{APP_CONFIG.mqtt.brokerUrl}</code>
          </p>
        </div>

        <form onSubmit={handleTopicSubmit} className="flex flex-col gap-3 text-xs">
          <div>
            <label htmlFor="topicData" className="mb-1 block font-semibold text-[#98aab9]">
              Topik Data Sensor (Transmitter &rarr; Dashboard)
            </label>
            <input
              id="topicData"
              type="text"
              value={draftDataTopic}
              onChange={(e) => setDraftDataTopic(e.target.value)}
              className="w-full rounded-md border border-[#314156] bg-[#0c1118] px-3 py-2 font-mono text-xs text-[#edf2f7]"
              required
            />
          </div>

          <div>
            <label htmlFor="topicRx" className="mb-1 block font-semibold text-[#98aab9]">
              Topik Heartbeat Status Receiver
            </label>
            <input
              id="topicRx"
              type="text"
              value={draftRxTopic}
              onChange={(e) => setDraftRxTopic(e.target.value)}
              className="w-full rounded-md border border-[#314156] bg-[#0c1118] px-3 py-2 font-mono text-xs text-[#edf2f7]"
              required
            />
          </div>

          <div>
            <label htmlFor="topicCtrl" className="mb-1 block font-semibold text-[#98aab9]">
              Topik Perintah Kontrol (Dashboard &rarr; ESP32)
            </label>
            <input
              id="topicCtrl"
              type="text"
              value={draftCtrlTopic}
              onChange={(e) => setDraftCtrlTopic(e.target.value)}
              className="w-full rounded-md border border-[#314156] bg-[#0c1118] px-3 py-2 font-mono text-xs text-[#edf2f7]"
              required
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
              {topicSavedMsg && (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>{topicSavedMsg}</span>
                </>
              )}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetDefaultTopics}
                className="cursor-pointer rounded-md border border-[#314156] bg-[#161e2a] px-3 py-1.5 font-semibold text-[#98aab9] hover:text-[#edf2f7]"
              >
                Reset Default
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-md border border-[#2e6391] bg-[#1c3d5a] px-3.5 py-1.5 font-semibold text-white hover:bg-[#234c70]"
              >
                Simpan Topik
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
