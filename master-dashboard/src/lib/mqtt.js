import mqtt from 'mqtt';
import { APP_CONFIG } from '../config';

/**
 * Membuat koneksi MQTT over WebSocket ke broker dan mengelola langganan topik.
 */
export function createRailwayMqttClient({
  dataTopic,
  rxStatusTopic,
  onBrokerStateChange,
  onTelemetryMessage,
  onReceiverStatusMessage,
}) {
  const clientId = `sr-web-${Math.random().toString(16).slice(2, 10)}`;

  const options = {
    clientId,
    clean: true,
    reconnectPeriod: APP_CONFIG.mqtt.reconnectPeriodMs,
    connectTimeout: APP_CONFIG.mqtt.connectTimeoutMs,
  };

  if (APP_CONFIG.mqtt.username) {
    options.username = APP_CONFIG.mqtt.username;
    options.password = APP_CONFIG.mqtt.password;
  }

  onBrokerStateChange?.('connecting');
  const client = mqtt.connect(APP_CONFIG.mqtt.brokerUrl, options);

  let activeDataTopic = dataTopic;
  let activeRxTopic = rxStatusTopic;

  const subscribeTopics = () => {
    const topics = [activeDataTopic, activeRxTopic].filter(Boolean);
    if (topics.length > 0) {
      client.subscribe(topics, { qos: 0 }, (err) => {
        if (err) {
          console.error('[MQTT] Gagal subscribe topik:', err);
        }
      });
    }
  };

  client.on('connect', () => {
    onBrokerStateChange?.('connected');
    subscribeTopics();
  });

  client.on('reconnect', () => {
    onBrokerStateChange?.('reconnecting');
  });

  client.on('offline', () => {
    onBrokerStateChange?.('offline');
  });

  client.on('error', (err) => {
    console.error('[MQTT] Connection error:', err?.message || err);
    onBrokerStateChange?.('error');
  });

  client.on('message', (topic, payloadBuffer) => {
    try {
      const text = payloadBuffer.toString('utf-8');
      const json = JSON.parse(text);
      if (topic === activeDataTopic) {
        onTelemetryMessage?.(json, Date.now());
      } else if (topic === activeRxTopic) {
        onReceiverStatusMessage?.(json, Date.now());
      }
    } catch (err) {
      console.warn('[MQTT] Payload bukan JSON valid pada topik', topic, err);
    }
  });

  return {
    publishCommand(controlTopic, commandObj) {
      return new Promise((resolve, reject) => {
        if (!client.connected) {
          reject(new Error('Klien MQTT belum terhubung ke broker.'));
          return;
        }
        const payload = JSON.stringify(commandObj);
        client.publish(controlTopic, payload, { qos: 0 }, (err) => {
          if (err) reject(err);
          else resolve(payload);
        });
      });
    },

    updateSubscriptions(nextDataTopic, nextRxTopic) {
      const oldTopics = [activeDataTopic, activeRxTopic].filter(Boolean);
      if (oldTopics.length > 0 && client.connected) {
        client.unsubscribe(oldTopics);
      }
      activeDataTopic = nextDataTopic;
      activeRxTopic = nextRxTopic;
      if (client.connected) {
        subscribeTopics();
      }
    },

    disconnect() {
      client.end(true);
    },
  };
}
