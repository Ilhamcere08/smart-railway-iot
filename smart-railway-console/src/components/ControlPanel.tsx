import { useState } from 'react';
import { AlertTriangle, Lock, RotateCcw, Unlock } from 'lucide-react';
import type { ManualCommandState } from '../lib/mqtt';

interface ControlPanelProps {
  brokerOnline: boolean;
  actualGateClosed: boolean | null;
  controlMode: 'auto' | 'open' | 'close';
  trainDetected: boolean;
  commandStatus: 'idle' | 'waiting' | 'confirmed' | 'timeout';
  lastCommandState: ManualCommandState | null;
  onSendCommand: (state: ManualCommandState) => void;
  onRetryCommand: () => void;
}

export default function ControlPanel({
  brokerOnline,
  actualGateClosed,
  controlMode,
  trainDetected,
  commandStatus,
  lastCommandState,
  onSendCommand,
  onRetryCommand,
}: ControlPanelProps) {
  const [confirmStep, setConfirmStep] = useState<0 | 1 | 2>(0);
  const [pendingTarget, setPendingTarget] = useState<ManualCommandState | null>(null);

  const nextAction: ManualCommandState = actualGateClosed ? 'open' : 'close';
  const actionLabel = actualGateClosed ? 'BUKA PALANG' : 'TUTUP PALANG';
  const isManual = controlMode !== 'auto';

  const requestAction = (target: ManualCommandState) => {
    setPendingTarget(target);
    setConfirmStep(1);
  };

  const handleConfirm = () => {
    if (!pendingTarget) return;
    // Jika membuka palang saat kereta terdeteksi, minta konfirmasi kedua
    if (pendingTarget === 'open' && trainDetected && confirmStep === 1) {
      setConfirmStep(2);
      return;
    }
    onSendCommand(pendingTarget);
    setConfirmStep(0);
    setPendingTarget(null);
  };

  const cancelConfirm = () => {
    setConfirmStep(0);
    setPendingTarget(null);
  };

  return (
    <section
      aria-label="Kontrol Manual Palang Perlintasan"
      className="sticky top-14 z-20 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-4 lg:static"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
        <div>
          <h2 className="text-sm font-semibold text-[var(--ink)]">Kontrol Manual Palang</h2>
          <p className="text-xs text-[var(--muted)]">
            Mengendalikan 2 servo, LED merah/hijau, dan buzzer sekaligus
          </p>
        </div>

        {isManual && (
          <span className="rounded-[4px] border border-[#B7791F] bg-[#B7791F]/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#B7791F]">
            MODE MANUAL ({controlMode.toUpperCase()})
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          disabled={!brokerOnline || commandStatus === 'waiting'}
          onClick={() => requestAction(nextAction)}
          className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-[6px] border px-4 py-3 text-sm font-bold text-white transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-45"
          style={{
            backgroundColor: nextAction === 'close' ? '#C0392B' : '#2F6B4F',
            borderColor: nextAction === 'close' ? '#C0392B' : '#2F6B4F',
          }}
        >
          {nextAction === 'close' ? (
            <Lock className="h-4 w-4" strokeWidth={2} />
          ) : (
            <Unlock className="h-4 w-4" strokeWidth={2} />
          )}
          <span>{actionLabel}</span>
        </button>

        {isManual && (
          <button
            type="button"
            disabled={!brokerOnline || commandStatus === 'waiting'}
            onClick={() => requestAction('auto')}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-[6px] border border-[#B7791F] bg-[#B7791F]/15 px-4 py-3 text-xs font-bold text-[#B7791F] transition-colors duration-200 hover:bg-[#B7791F]/25 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={2} />
            <span>KEMBALI OTOMATIS</span>
          </button>
        )}
      </div>

      {/* Status Konfirmasi dari Receiver */}
      {commandStatus === 'waiting' && (
        <div className="mt-3 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-2 text-xs text-[var(--muted)]">
          Menunggu konfirmasi status dari ESP32 Receiver untuk perintah{' '}
          <code className="font-mono text-[var(--ink)]">{lastCommandState}</code>...
        </div>
      )}

      {commandStatus === 'confirmed' && (
        <div className="mt-3 rounded-[4px] border border-[#2F6B4F] bg-[#2F6B4F]/15 px-3 py-2 text-xs font-medium text-[#2F6B4F] dark:text-[#68b891]">
          Perintah dikonfirmasi oleh ESP32 Receiver.
        </div>
      )}

      {commandStatus === 'timeout' && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[#B7791F] bg-[#B7791F]/15 px-3 py-2 text-xs">
          <span className="font-medium text-[#B7791F]">Perintah belum dikonfirmasi</span>
          <button
            type="button"
            disabled={!brokerOnline}
            onClick={onRetryCommand}
            className="cursor-pointer rounded-[4px] border border-[#B7791F] px-2.5 py-1 text-xs font-semibold text-[#B7791F] hover:bg-[#B7791F]/20"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Dialog Konfirmasi */}
      {confirmStep > 0 && pendingTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="mt-3 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3.5 text-xs"
        >
          {confirmStep === 1 ? (
            <>
              <div className="font-semibold text-[var(--ink)]">
                Konfirmasi Perintah: {pendingTarget.toUpperCase()}
              </div>
              <p className="mt-1 text-[var(--muted)]">
                Kirim payload{' '}
                <code className="font-mono text-[var(--ink)]">
                  {JSON.stringify({ cmd: 'manual', state: pendingTarget })}
                </code>{' '}
                ke topik kontrol?
              </p>
            </>
          ) : (
            <div className="space-y-1 text-[#C0392B]">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>PERINGATAN: KERETA MASIH TERDETEKSI</span>
              </div>
              <p>
                Membuka palang saat sensor mendeteksi kereta sangat berbahaya. Tekan{' '}
                <strong>Konfirmasi Kedua</strong> hanya jika jalur dipastikan aman.
              </p>
            </div>
          )}

          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={cancelConfirm}
              className="cursor-pointer rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-1.5 font-semibold text-[var(--ink)]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="cursor-pointer rounded-[4px] border px-3 py-1.5 font-semibold text-white"
              style={{
                backgroundColor: confirmStep === 2 ? '#C0392B' : '#2F6B4F',
                borderColor: confirmStep === 2 ? '#C0392B' : '#2F6B4F',
              }}
            >
              {confirmStep === 2 ? 'Konfirmasi Kedua: Buka Palang' : 'Ya, Kirim'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
