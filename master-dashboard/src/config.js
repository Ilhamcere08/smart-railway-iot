const env = import.meta.env;

export const APP_CONFIG = {
  // Konfigurasi MQTT Broker (WSS wajib untuk halaman publik HTTPS di Vercel/Netlify)
  mqtt: {
    brokerUrl: env.VITE_MQTT_BROKER_URL || 'wss://broker.emqx.io:8084/mqtt',
    username: env.VITE_MQTT_USERNAME || '',
    password: env.VITE_MQTT_PASSWORD || '',
    defaultDataTopic: env.VITE_MQTT_DATA_TOPIC || 'smartrailway/sensor/data',
    defaultRxStatusTopic: env.VITE_MQTT_RX_STATUS_TOPIC || 'smartrailway/receiver/status',
    defaultControlTopic: env.VITE_MQTT_CONTROL_TOPIC || 'smartrailway/control/cmd',
    reconnectPeriodMs: 3000,
    connectTimeoutMs: 12000,
  },

  // Kredensial login demo sisi klien (hanya menyimpan hash SHA-256, bukan teks biasa)
  auth: {
    username: env.VITE_AUTH_USERNAME || 'admin',
    // Hash SHA-256 default untuk kata sandi demo: railway2026
    passwordSha256:
      env.VITE_AUTH_PASSWORD_SHA256 ||
      '7e207cb4c71b3de99f543b115694abc136cf3ed29dd618ca6dbdf3dfe6970c39',
    storageKey: 'sr_master_auth_v1',
    topicsStorageKey: 'sr_master_topics_v1',
  },

  // Ambang batas logika sistem perlintasan (selaras dengan firmware ESP32 Receiver)
  thresholds: {
    tofCloseMm: 200,
    vibCloseG: 0.25,
    holdOpenMs: 3000,
    deviceOnlineTimeoutMs: 5000,
    deviceOfflineAlertMs: 10000,
    chartMaxSamples: 30,
  },
};
