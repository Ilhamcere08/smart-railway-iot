const env = import.meta.env;

export const CONSOLE_CONFIG = {
  crossingName: 'Perlintasan JPL-01 — Smart Railway',
  mqtt: {
    brokerUrl: env.VITE_MQTT_BROKER_URL || 'wss://broker.emqx.io:8084/mqtt',
    username: env.VITE_MQTT_USERNAME || '',
    password: env.VITE_MQTT_PASSWORD || '',
    dataTopic: env.VITE_MQTT_DATA_TOPIC || 'smartrailway/sensor/data',
    rxStatusTopic: env.VITE_MQTT_RX_STATUS_TOPIC || 'smartrailway/receiver/status',
    controlTopic: env.VITE_MQTT_CONTROL_TOPIC || 'smartrailway/control/cmd',
    reconnectPeriodMs: 3000,
    connectTimeoutMs: 12000,
  },
  auth: {
    username: env.VITE_AUTH_USERNAME || 'admin',
    // SHA-256 default untuk kata sandi demo: railway2026
    passwordSha256:
      env.VITE_AUTH_PASSWORD_SHA256 ||
      '7e207cb4c71b3de99f543b115694abc136cf3ed29dd618ca6dbdf3dfe6970c39',
    sessionKey: 'sr_console_session_v1',
    themeKey: 'sr_console_theme_v1',
  },
  thresholds: {
    tofCloseMm: 500,
    vibCloseG: 0.25,
    holdOpenMs: 3000,
    deviceTimeoutMs: 5000,
    commandAckTimeoutMs: 3000,
    maxChartSamples: 60,
  },
} as const;
