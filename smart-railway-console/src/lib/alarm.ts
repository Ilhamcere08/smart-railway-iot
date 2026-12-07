import { CONSOLE_CONFIG } from '../config';
import type { ReceiverStatusPayload, TransmitterPayload } from './mqtt';

export interface TriggerEvaluation {
  trainDetected: boolean;
  reasons: string[];
}

export function evaluateTrainTriggers(
  data: TransmitterPayload | null,
  thresholds?: { tofCloseMm?: number; vibCloseG?: number },
  rxData?: ReceiverStatusPayload | null
): TriggerEvaluation {
  if (!data && !rxData) return { trainDetected: false, reasons: [] };

  const tofLimit = thresholds?.tofCloseMm ?? CONSOLE_CONFIG.thresholds.tofCloseMm;
  const vibLimit = thresholds?.vibCloseG ?? CONSOLE_CONFIG.thresholds.vibCloseG;

  const reasons: string[] = [];
  if (data && (data.hall_detected || data.d34_detected)) {
    reasons.push('Magnet');
  }
  if (
    data?.tof_ok &&
    typeof data.distance_mm === 'number' &&
    data.distance_mm >= 0 &&
    data.distance_mm < tofLimit
  ) {
    reasons.push(`ToF TX (${data.distance_mm} mm)`);
  }
  if (
    rxData?.tof_ok &&
    typeof rxData.distance_mm === 'number' &&
    rxData.distance_mm >= 0 &&
    rxData.distance_mm < tofLimit
  ) {
    reasons.push(`ToF RX (${rxData.distance_mm} mm)`);
  }
  if (data?.adxl_ok && typeof data.vib_g === 'number' && data.vib_g >= vibLimit) {
    reasons.push(`Getaran (${data.vib_g.toFixed(2)} g)`);
  }

  return {
    trainDetected: reasons.length > 0,
    reasons,
  };
}

let audioCtx: AudioContext | null = null;
let userInteracted = false;

export function markUserInteraction(): void {
  userInteracted = true;
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

export function playWarningTone(): void {
  if (!userInteracted || typeof window === 'undefined') return;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;

  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  const now = audioCtx.currentTime;
  [880, 698.46].forEach((freq, idx) => {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const start = now + idx * 0.18;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(0.16, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(start);
    osc.stop(start + 0.17);
  });
}

export function sendBrowserNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    new Notification(title, { body });
  }
}
