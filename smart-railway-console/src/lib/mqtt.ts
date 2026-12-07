import mqtt, { type MqttClient } from 'mqtt';
import { CONSOLE_CONFIG } from '../config';

export type BrokerState =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'offline'
  | 'error';

export interface TransmitterPayload {
  hall_detected: boolean;
  d34_detected: boolean;
  hall_digital_raw: number;
  hall_analog_raw: number;
  hall_base: number;
  hall_delta: number;
  hall_thresh: number;
  d34_mv: number;
  d34_trig: number;
  d2_trig: number;
  adxl_ok: boolean;
  tof_ok: boolean;
  tof_ready: boolean;
  tof_oor: boolean;
  ax: number;
  ay: number;
  az: number;
  accel_magnitude: number;
  vib_g: number;
  vib_ms2: number;
  peak_g: number;
  pitch: number;
  roll: number;
  distance_mm: number;
  train_pass_ms?: number;
  tof_min: number;
  tof_max: number;
  uptime_ms: number;
  sta_ok: boolean;
  sta_ssid: string;
  sta_ip: string;
  sta_rssi: number;
  mqtt_ok: boolean;
  mqtt_broker: string;
  mqtt_topic: string;
  mqtt_pub: number;
  wifi_clients: number;
  i2c_norm: string[];
  i2c_swap: string[];
}

export interface ReceiverStatusPayload {
  sta_ok?: boolean;
  mqtt_ok?: boolean;
  sta_rssi?: number;
  mode?: 'auto' | 'open' | 'close';
  palang?: boolean;
  tof_ok?: boolean;
  tof_ready?: boolean;
  distance_mm?: number;
  tx_pass_ms?: number;
  hold_total_ms?: number;
  hold_rem_ms?: number;
  rx_count?: number;
  uptime_ms?: number;
}

export type ManualCommandState = 'close' | 'open' | 'auto';

export interface ConsoleMqttClient {
  publishManualCommand: (state: ManualCommandState) => Promise<void>;
  publishReceiverConfig: (tofMm: number, extraHoldMs: number) => void;
  disconnect: () => void;
}

export function isDeviceOnline(lastSeenAt: number | null, nowMs: number): boolean {
  if (lastSeenAt == null) return false;
  return nowMs - lastSeenAt <= CONSOLE_CONFIG.thresholds.deviceTimeoutMs;
}

export function createConsoleMqttClient(handlers: {
  onBrokerState: (state: BrokerState) => void;
  onTelemetry: (data: TransmitterPayload, receivedAt: number) => void;
  onReceiverStatus: (data: ReceiverStatusPayload, receivedAt: number) => void;
}): ConsoleMqttClient {
  const clientId = `sr-console-${Math.random().toString(16).slice(2, 10)}`;

  const client: MqttClient = mqtt.connect(CONSOLE_CONFIG.mqtt.brokerUrl, {
    clientId,
    protocolVersion: 4,
    clean: true,
    reconnectPeriod: CONSOLE_CONFIG.mqtt.reconnectPeriodMs,
    connectTimeout: CONSOLE_CONFIG.mqtt.connectTimeoutMs,
    username: CONSOLE_CONFIG.mqtt.username || undefined,
    password: CONSOLE_CONFIG.mqtt.password || undefined,
  });

  handlers.onBrokerState('connecting');

  client.on('connect', () => {
    handlers.onBrokerState('connected');
    client.subscribe(
      [CONSOLE_CONFIG.mqtt.dataTopic, CONSOLE_CONFIG.mqtt.rxStatusTopic],
      { qos: 0 }
    );
  });

  client.on('reconnect', () => handlers.onBrokerState('reconnecting'));
  client.on('offline', () => handlers.onBrokerState('offline'));
  client.on('error', () => handlers.onBrokerState('error'));

  client.on('message', (topic, buffer) => {
    try {
      const parsed = JSON.parse(buffer.toString('utf-8'));
      const now = Date.now();
      if (topic === CONSOLE_CONFIG.mqtt.dataTopic) {
        handlers.onTelemetry(parsed as TransmitterPayload, now);
      } else if (topic === CONSOLE_CONFIG.mqtt.rxStatusTopic) {
        handlers.onReceiverStatus(parsed as ReceiverStatusPayload, now);
      }
    } catch {
      // Abaikan payload non-JSON
    }
  });

  return {
    publishManualCommand(state: ManualCommandState): Promise<void> {
      return new Promise((resolve, reject) => {
        if (!client.connected) {
          reject(new Error('Broker MQTT sedang offline.'));
          return;
        }
        const payload = JSON.stringify({ cmd: 'manual', state });
        client.publish(CONSOLE_CONFIG.mqtt.controlTopic, payload, { qos: 0 }, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    },
    publishReceiverConfig(tofMm: number, extraHoldMs: number) {
      if (!client.connected) return;
      const payload = JSON.stringify({
        cmd: 'config',
        tof_mm: tofMm,
        extra_hold_ms: extraHoldMs,
      });
      client.publish(CONSOLE_CONFIG.mqtt.controlTopic, payload, { qos: 0 });
    },
    disconnect() {
      client.end(true);
    },
  };
}
