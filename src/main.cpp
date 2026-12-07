#include <Arduino.h>
#include <WiFi.h>
#include <WebSocketsServer.h>
#include <WebSocketsClient.h>
 
// =================================================
// PILIH MODE PERANGKAT:
//   1 = TRANSMITTER (Menangkap WiFi + Hotspot + Sensor + MQTT Publish + Web OTA)
//   2 = RECEIVER    (Menangkap WiFi + MQTT Subscribe + Olah Data Palang/LED/Buzzer + Panel Tes)
// =================================================
#ifndef DEVICE_MODE
#define DEVICE_MODE 2
#endif
 
// =================================================
// KONFIGURASI DEFAULT WIFI & MQTT (SHARED)
// =================================================
const char* DEFAULT_WIFI_SSID   = "TRSE B";
const char* DEFAULT_WIFI_PASS   = "12345678";
 
const char* AP_SSID             = "SmartRailway-ESP32";
const char* AP_PASSWORD         = "railway123";
 
const char* DEFAULT_MQTT_BROKER     = "broker.emqx.io";
const uint16_t MQTT_PORT            = 1883;
const char* DEFAULT_MQTT_TOPIC      = "smartrailway/sensor/data";
const char* DEFAULT_MQTT_CTRL_TOPIC = "smartrailway/control/cmd";
const char* DEFAULT_MQTT_RX_TOPIC   = "smartrailway/receiver/status";
 
#if DEVICE_MODE == 1
// #################################################
// MODE 1: TRANSMITTER (WIFI AP+STA + MQTT PUBLISHER + WEB DASHBOARD + OTA)
// #################################################
 
#include <WebServer.h>
#include <Update.h>
#include <ArduinoOTA.h>
#include <Preferences.h>
#include <PubSubClient.h>
#include <Wire.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_ADXL345_U.h>
#include <Adafruit_VL53L0X.h>
#include <math.h>
 
#include "web_ui.h"
 
#define I2C_SDA_PIN 18
#define I2C_SCL_PIN 19
 
#define TOF_SDA_PIN 25
#define TOF_SCL_PIN 26
 
#define HALL_DO_PIN 2
#define HALL_AO_PIN 34
 
const int HALL_ACTIVE_LEVEL = LOW;
constexpr float GRAVITY_MS2 = 9.80665f;
constexpr uint8_t MAX_SCAN_LIST = 8;
 
WebServer httpServer(80);
WebSocketsServer webSocket(81);
WiFiClient txWifiClient;
PubSubClient mqttClient(txWifiClient);
Preferences prefs;
TwoWire I2C_TOF = TwoWire(1);
 
String cfgWifiSsid   = DEFAULT_WIFI_SSID;
String cfgWifiPass   = DEFAULT_WIFI_PASS;
String cfgMqttBroker = DEFAULT_MQTT_BROKER;
String cfgMqttTopic  = DEFAULT_MQTT_TOPIC;
 
bool otaInProgress = false;
String otaErrorMsg = "";
unsigned long lastStaRetryMs  = 0;
unsigned long lastMqttRetryMs = 0;
uint32_t mqttPublishedCount   = 0;
 
uint8_t adxlScanAddrs[MAX_SCAN_LIST] = {0};
uint8_t adxlScanCount = 0;
uint8_t tofScanAddrs[MAX_SCAN_LIST] = {0};
uint8_t tofScanCount = 0;
 
Adafruit_ADXL345_Unified adxl = Adafruit_ADXL345_Unified(12345);
Adafruit_VL53L0X tof = Adafruit_VL53L0X();
 
bool adxlReady = false;
uint8_t adxlAddr = 0x53;
int adxlSda = I2C_SDA_PIN;
int adxlScl = I2C_SCL_PIN;
float ax = 0.0f, ay = 0.0f, az = 0.0f;
float axG = 0.0f, ayG = 0.0f, azG = 0.0f;
float accelMagnitude = 0.0f;
float baseXG = 0.0f, baseYG = 0.0f, baseZG = 1.0f;
bool adxlHasBaseline = false;
float vibG = 0.0f;
float vibMs2 = 0.0f;
float vibPeakG = 0.0f;
float pitchDeg = 0.0f;
float rollDeg = 0.0f;
uint32_t adxlErrors = 0;
 
bool tofReady = false;
bool tofValid = false;
bool tofOutOfRange = false;
int distanceMm = -1;
uint16_t tofMinMm = 0;
uint16_t tofMaxMm = 0;
bool tofHasStats = false;
uint32_t tofErrors = 0;
int tofSda = TOF_SDA_PIN;
int tofScl = TOF_SCL_PIN;
uint32_t txNearStartMs = 0;
uint32_t txLastPassMs = 0;
 
int hallDigitalRaw = HIGH;
bool hallDetected = false;
bool prevD2Active = false;
uint32_t d2Triggers = 0;
 
int d34DigitalRaw = HIGH;
bool d34Detected = false;
bool prevD34Active = false;
uint32_t d34Triggers = 0;
int hallAnalogRaw = 0;
int hallBaseAdc = 2048;
int hallDeltaAdc = 0;
constexpr int HALL_ANALOG_THRESHOLD = 250;
uint32_t hallMilliVolts = 0;
 
unsigned long lastHallMs = 0;
unsigned long lastRead = 0;
const unsigned long HALL_INTERVAL_MS = 20;
const unsigned long READ_INTERVAL_MS = 300;
 
// =================================================
// HELPER KONFIGURASI NVS & JARINGAN
// =================================================
 
bool hasValidStaSsid() {
  return cfgWifiSsid.length() > 0 && cfgWifiSsid != "namawifiku";
}
 
void loadNetworkConfig() {
  prefs.begin("railway", false);
  cfgWifiSsid   = prefs.getString("ssid", DEFAULT_WIFI_SSID);
  cfgWifiPass   = prefs.getString("pass", DEFAULT_WIFI_PASS);
  cfgMqttBroker = prefs.getString("broker", DEFAULT_MQTT_BROKER);
  cfgMqttTopic  = prefs.getString("topic", DEFAULT_MQTT_TOPIC);
  if (cfgMqttBroker == "broker.hivemq.com" || cfgMqttBroker.length() == 0) {
    cfgMqttBroker = DEFAULT_MQTT_BROKER;
    prefs.putString("broker", cfgMqttBroker);
  }
  prefs.end();
}
 
void saveNetworkConfig(const String& ssid, const String& pass, const String& broker, const String& topic) {
  prefs.begin("railway", false);
  if (ssid.length() > 0) {
    cfgWifiSsid = ssid;
    prefs.putString("ssid", cfgWifiSsid);
  }
  if (pass.length() > 0) {
    cfgWifiPass = pass;
    prefs.putString("pass", cfgWifiPass);
  }
  if (broker.length() > 0) {
    cfgMqttBroker = broker;
    prefs.putString("broker", cfgMqttBroker);
  }
  if (topic.length() > 0) {
    cfgMqttTopic = topic;
    prefs.putString("topic", cfgMqttTopic);
  }
  prefs.end();
}
 
void startNetwork() {
  WiFi.disconnect(false);
  WiFi.setSleep(false);
  WiFi.mode(WIFI_AP_STA);
  delay(100);
 
  bool apOk = WiFi.softAP(AP_SSID, AP_PASSWORD);
  delay(100);
  WiFi.softAPConfig(
    IPAddress(192, 168, 4, 1),
    IPAddress(192, 168, 4, 1),
    IPAddress(255, 255, 255, 0)
  );
 
  Serial.printf("[Hotspot] Status   : %s\n", apOk ? "AKTIF" : "GAGAL");
  Serial.printf("[Hotspot] SSID     : %s (Pass: %s)\n", AP_SSID, AP_PASSWORD);
  Serial.print("[Hotspot] URL      : http://");
  Serial.println(WiFi.softAPIP());
 
  if (hasValidStaSsid()) {
    Serial.printf("[WiFi STA] Menyambungkan ke '%s'", cfgWifiSsid.c_str());
    WiFi.begin(cfgWifiSsid.c_str(), cfgWifiPass.c_str());
    unsigned long t0 = millis();
    while (WiFi.status() != WL_CONNECTED && millis() - t0 < 8000) {
      delay(350);
      Serial.print(".");
    }
    Serial.println();
    if (WiFi.status() == WL_CONNECTED) {
      Serial.print("[WiFi STA] Terhubung! IP Router: http://");
      Serial.println(WiFi.localIP());
    } else {
      Serial.println("[WiFi STA] Belum tersambung, akan dicoba ulang otomatis di background.");
    }
    lastStaRetryMs = millis();
  } else {
    Serial.println("[WiFi STA] SSID belum diatur. Atur lewat Web Dashboard http://192.168.4.1");
  }
}
 
void maintainConnections() {
  if (!hasValidStaSsid()) return;
 
  if (WiFi.status() != WL_CONNECTED) {
    if (millis() - lastStaRetryMs >= 10000) {
      lastStaRetryMs = millis();
      Serial.printf("[WiFi STA] Mencoba sambung ulang ke '%s'...\n", cfgWifiSsid.c_str());
      WiFi.begin(cfgWifiSsid.c_str(), cfgWifiPass.c_str());
    }
    return;
  }
 
  if (!mqttClient.connected() && (millis() - lastMqttRetryMs >= 3500)) {
    lastMqttRetryMs = millis();
    mqttClient.setServer(cfgMqttBroker.c_str(), MQTT_PORT);
    String clientId = "SmartRailway-TX-" + String((uint32_t)ESP.getEfuseMac(), HEX);
    if (mqttClient.connect(clientId.c_str())) {
      mqttClient.subscribe(DEFAULT_MQTT_CTRL_TOPIC);
      Serial.printf("[MQTT TX] Terhubung ke %s:%u (Topic: %s)\n",
                    cfgMqttBroker.c_str(), MQTT_PORT, cfgMqttTopic.c_str());
    } else {
      Serial.printf("[MQTT TX] Gagal konek ke %s (rc=%d)\n",
                    cfgMqttBroker.c_str(), mqttClient.state());
    }
  }
}
 
// =================================================
// HELPER I2C & SENSOR
// =================================================
 
void scanI2CBus(TwoWire& bus, uint8_t* outList, uint8_t& outCount, const char* label, int sda, int scl) {
  outCount = 0;
  Serial.printf("[I2C] Memindai %s (SDA=%d, SCL=%d):", label, sda, scl);
  for (uint8_t address = 1; address < 127; address++) {
    bus.beginTransmission(address);
    if (bus.endTransmission() == 0) {
      Serial.printf(" 0x%02X", address);
      if (outCount < MAX_SCAN_LIST) outList[outCount++] = address;
    }
  }
  if (outCount == 0) Serial.print(" (kosong)");
  Serial.println();
}
 
void runDualI2CScan() {
  scanI2CBus(Wire, adxlScanAddrs, adxlScanCount, "Wire/ADXL345", adxlSda, adxlScl);
  scanI2CBus(I2C_TOF, tofScanAddrs, tofScanCount, "I2C_TOF/VL53L0X", tofSda, tofScl);
}
 
bool initADXL345Auto() {
  Wire.setPins(I2C_SDA_PIN, I2C_SCL_PIN);
  Wire.begin(I2C_SDA_PIN, I2C_SCL_PIN, 100000);
  Wire.setTimeOut(50);
  delay(40);
 
  if (adxl.begin(0x53)) { adxlAddr = 0x53; adxlSda = I2C_SDA_PIN; adxlScl = I2C_SCL_PIN; return true; }
  if (adxl.begin(0x1D)) { adxlAddr = 0x1D; adxlSda = I2C_SDA_PIN; adxlScl = I2C_SCL_PIN; return true; }
 
  Wire.end();
  Wire.setPins(I2C_SCL_PIN, I2C_SDA_PIN);
  Wire.begin(I2C_SCL_PIN, I2C_SDA_PIN, 100000);
  Wire.setTimeOut(50);
  delay(40);
 
  if (adxl.begin(0x53)) { adxlAddr = 0x53; adxlSda = I2C_SCL_PIN; adxlScl = I2C_SDA_PIN; return true; }
  if (adxl.begin(0x1D)) { adxlAddr = 0x1D; adxlSda = I2C_SCL_PIN; adxlScl = I2C_SDA_PIN; return true; }
 
  return false;
}
 
bool initVL53L0XAuto() {
  I2C_TOF.setPins(TOF_SDA_PIN, TOF_SCL_PIN);
  I2C_TOF.begin(TOF_SDA_PIN, TOF_SCL_PIN, 100000);
  I2C_TOF.setTimeOut(50);
  delay(40);
 
  if (tof.begin(VL53L0X_I2C_ADDR, false, &I2C_TOF)) {
    tofSda = TOF_SDA_PIN;
    tofScl = TOF_SCL_PIN;
    return true;
  }
 
  I2C_TOF.end();
  I2C_TOF.setPins(TOF_SCL_PIN, TOF_SDA_PIN);
  I2C_TOF.begin(TOF_SCL_PIN, TOF_SDA_PIN, 100000);
  I2C_TOF.setTimeOut(50);
  delay(40);
 
  if (tof.begin(VL53L0X_I2C_ADDR, false, &I2C_TOF)) {
    tofSda = TOF_SCL_PIN;
    tofScl = TOF_SDA_PIN;
    return true;
  }
 
  return false;
}
 
void calibrateHallBaseline() {
  long sum = 0;
  for (int i = 0; i < 16; i++) {
    sum += analogRead(HALL_AO_PIN);
    delay(2);
  }
  hallBaseAdc = (int)(sum / 16);
}
 
void updateHallFast() {
  hallDigitalRaw = digitalRead(HALL_DO_PIN);
  bool d2Now = (hallDigitalRaw == HALL_ACTIVE_LEVEL);
  if (d2Now && !prevD2Active) d2Triggers++;
  prevD2Active = d2Now;
 
  long sumAdc = 0;
  for (int i = 0; i < 4; i++) sumAdc += analogRead(HALL_AO_PIN);
  hallAnalogRaw = (int)(sumAdc / 4);
  hallMilliVolts = analogReadMilliVolts(HALL_AO_PIN);
  hallDeltaAdc = hallAnalogRaw - hallBaseAdc;
  d34DigitalRaw = (abs(hallDeltaAdc) >= HALL_ANALOG_THRESHOLD) ? LOW : HIGH;
 
  bool d34Now = (abs(hallDeltaAdc) >= HALL_ANALOG_THRESHOLD);
  if (d34Now && !prevD34Active) d34Triggers++;
  prevD34Active = d34Now;
  d34Detected = d34Now;
 
  hallDetected = d34Now || d2Now;
}
 
void readI2CSensors() {
  if (adxlReady) {
    sensors_event_t event;
    if (adxl.getEvent(&event)) {
      ax = event.acceleration.x;
      ay = event.acceleration.y;
      az = event.acceleration.z;
      axG = ax / GRAVITY_MS2;
      ayG = ay / GRAVITY_MS2;
      azG = az / GRAVITY_MS2;
      accelMagnitude = sqrtf(ax * ax + ay * ay + az * az);
 
      if (!adxlHasBaseline) {
        baseXG = axG; baseYG = ayG; baseZG = azG;
        adxlHasBaseline = true;
      }
 
      float dx = axG - baseXG, dy = ayG - baseYG, dz = azG - baseZG;
      vibG = sqrtf(dx * dx + dy * dy + dz * dz);
      vibMs2 = vibG * GRAVITY_MS2;
      if (vibG > vibPeakG) vibPeakG = vibG;
 
      pitchDeg = atan2f(-axG, sqrtf(ayG * ayG + azG * azG)) * 57.29578f;
      rollDeg  = atan2f(ayG, azG) * 57.29578f;
    } else {
      adxlErrors++;
    }
  }
 
  tofValid = false;
  tofOutOfRange = false;
  distanceMm = -1;
 
  if (tofReady) {
    VL53L0X_RangingMeasurementData_t measurement;
    tof.rangingTest(&measurement, false);
 
    if (measurement.RangeStatus != 4 && measurement.RangeMilliMeter < 8000) {
      distanceMm = measurement.RangeMilliMeter;
      tofValid = true;
      uint16_t mm = (uint16_t)distanceMm;
      if (!tofHasStats) {
        tofMinMm = mm; tofMaxMm = mm; tofHasStats = true;
      } else {
        if (mm < tofMinMm) tofMinMm = mm;
        if (mm > tofMaxMm) tofMaxMm = mm;
      }
    } else {
      tofOutOfRange = true;
    }

    bool txNear = tofValid && (distanceMm >= 0) && (distanceMm < 500);
    uint32_t nowMs = millis();
    if (txNear) {
      if (txNearStartMs == 0) txNearStartMs = nowMs;
      uint32_t dur = nowMs - txNearStartMs;
      if (dur > 25000) dur = 25000;
      txLastPassMs = dur;
    } else if (txNearStartMs != 0) {
      uint32_t dur = nowMs - txNearStartMs;
      if (dur > 25000) dur = 25000;
      if (dur >= 150) txLastPassMs = dur;
      txNearStartMs = 0;
    }
  }
}
 
void calibrateAndResetStats() {
  if (adxlReady) {
    baseXG = axG; baseYG = ayG; baseZG = azG;
    adxlHasBaseline = true;
  }
  calibrateHallBaseline();
  vibPeakG = 0.0f;
  tofHasStats = false;
  tofMinMm = 0;
  tofMaxMm = 0;
  d2Triggers = 0;
  d34Triggers = 0;
}
 
// =================================================
// JSON TELEMETRI
// =================================================
 
void appendAddrArray(String& json, const uint8_t* list, uint8_t count) {
  json += "[";
  for (uint8_t i = 0; i < count; i++) {
    if (i > 0) json += ",";
    char hexBuf[8];
    snprintf(hexBuf, sizeof(hexBuf), "\"0x%02X\"", list[i]);
    json += hexBuf;
  }
  json += "]";
}
 
String escapeJson(const String& s) {
  String out;
  out.reserve(s.length() + 4);
  for (size_t i = 0; i < s.length(); i++) {
    char c = s[i];
    if (c == '\"' || c == '\\') out += '\\';
    out += c;
  }
  return out;
}
 
String makeSensorJSON() {
  String json;
  json.reserve(820);
 
  char addrHex[8];
  snprintf(addrHex, sizeof(addrHex), "0x%02X", adxlAddr);
 
  char tofBusStr[24];
  snprintf(tofBusStr, sizeof(tofBusStr), "SDA=%d, SCL=%d", tofSda, tofScl);
 
  char adxlBusStr[24];
  snprintf(adxlBusStr, sizeof(adxlBusStr), "SDA=%d, SCL=%d", adxlSda, adxlScl);
 
  bool staOk = (WiFi.status() == WL_CONNECTED);
 
  json = "{";
  json += "\"hall_detected\":";
  json += hallDetected ? "true" : "false";
  json += ",\"hall_digital_raw\":";
  json += String(hallDigitalRaw);
  json += ",\"hall_analog_raw\":";
  json += String(hallAnalogRaw);
  json += ",\"adxl_ok\":";
  json += adxlReady ? "true" : "false";
  json += ",\"ax\":";
  json += String(ax, 2);
  json += ",\"ay\":";
  json += String(ay, 2);
  json += ",\"az\":";
  json += String(az, 2);
  json += ",\"accel_magnitude\":";
  json += String(accelMagnitude, 2);
  json += ",\"tof_ok\":";
  json += tofValid ? "true" : "false";
  json += ",\"distance_mm\":";
  json += String(distanceMm);
  json += ",\"train_pass_ms\":";
  json += String(txLastPassMs);
  json += ",\"uptime_ms\":";
  json += String(millis());
 
  json += ",\"tof_ready\":";
  json += tofReady ? "true" : "false";
  json += ",\"tof_oor\":";
  json += tofOutOfRange ? "true" : "false";
  json += ",\"tof_min\":";
  json += String(tofMinMm);
  json += ",\"tof_max\":";
  json += String(tofMaxMm);
  json += ",\"tof_err\":";
  json += String(tofErrors);
  json += ",\"tof_bus\":\"";
  json += tofBusStr;
  json += "\"";
 
  json += ",\"ax_g\":";
  json += String(axG, 3);
  json += ",\"ay_g\":";
  json += String(ayG, 3);
  json += ",\"az_g\":";
  json += String(azG, 3);
  json += ",\"vib_g\":";
  json += String(vibG, 3);
  json += ",\"vib_ms2\":";
  json += String(vibMs2, 2);
  json += ",\"peak_g\":";
  json += String(vibPeakG, 3);
  json += ",\"pitch\":";
  json += String(pitchDeg, 1);
  json += ",\"roll\":";
  json += String(rollDeg, 1);
  json += ",\"adxl_err\":";
  json += String(adxlErrors);
  json += ",\"adxl_addr\":\"";
  json += addrHex;
  json += "\",\"adxl_bus\":\"";
  json += adxlBusStr;
  json += "\"";
 
  json += ",\"d2_trig\":";
  json += String(d2Triggers);
  json += ",\"d34_raw\":";
  json += String(d34DigitalRaw);
  json += ",\"d34_detected\":";
  json += d34Detected ? "true" : "false";
  json += ",\"d34_trig\":";
  json += String(d34Triggers);
  json += ",\"d34_mv\":";
  json += String(hallMilliVolts);
  json += ",\"hall_base\":";
  json += String(hallBaseAdc);
  json += ",\"hall_delta\":";
  json += String(hallDeltaAdc);
  json += ",\"hall_thresh\":";
  json += String(HALL_ANALOG_THRESHOLD);
  json += ",\"wifi_clients\":";
  json += String(WiFi.softAPgetStationNum());
 
  json += ",\"sta_ok\":";
  json += staOk ? "true" : "false";
  json += ",\"sta_ssid\":\"";
  json += escapeJson(cfgWifiSsid);
  json += "\",\"sta_ip\":\"";
  json += staOk ? WiFi.localIP().toString() : String("");
  json += "\",\"sta_rssi\":";
  json += String(staOk ? WiFi.RSSI() : 0);
  json += ",\"mqtt_ok\":";
  json += mqttClient.connected() ? "true" : "false";
  json += ",\"mqtt_broker\":\"";
  json += escapeJson(cfgMqttBroker);
  json += "\",\"mqtt_topic\":\"";
  json += escapeJson(cfgMqttTopic);
  json += "\",\"mqtt_pub\":";
  json += String(mqttPublishedCount);
 
  json += ",\"i2c_norm\":";
  appendAddrArray(json, adxlScanAddrs, adxlScanCount);
  json += ",\"i2c_swap\":";
  appendAddrArray(json, tofScanAddrs, tofScanCount);
 
  json += "}";
  return json;
}
 
void webSocketEvent(uint8_t clientNum, WStype_t type, uint8_t* payload, size_t length) {
  (void)payload;
  (void)length;
 
  if (type == WStype_CONNECTED) {
    Serial.printf("[WebSocket] Client %u terhubung\n", clientNum);
    String json = makeSensorJSON();
    webSocket.sendTXT(clientNum, json);
  } else if (type == WStype_DISCONNECTED) {
    Serial.printf("[WebSocket] Client %u terputus\n", clientNum);
  }
}
 
// =================================================
// ROUTES HTTP & WEB OTA
// =================================================
 
void setupWebOTA() {
  httpServer.on("/update", HTTP_GET, []() {
    httpServer.sendHeader("Location", "/#ota", true);
    httpServer.send(302, "text/plain", "");
  });
 
  httpServer.on(
    "/update",
    HTTP_POST,
    []() {
      bool ok = !Update.hasError();
      httpServer.sendHeader("Connection", "close");
      if (ok) {
        httpServer.send(200, "text/plain; charset=utf-8", "OK");
        Serial.println("[OTA] Update selesai! Restarting ESP32...");
        delay(400);
        ESP.restart();
      } else {
        String msg = otaErrorMsg.length() ? otaErrorMsg : String(Update.errorString());
        httpServer.send(500, "text/plain; charset=utf-8", msg);
        otaInProgress = false;
      }
    },
    []() {
      HTTPUpload& upload = httpServer.upload();
 
      if (upload.status == UPLOAD_FILE_START) {
        otaInProgress = true;
        otaErrorMsg = "";
        Serial.printf("[OTA] Mulai upload: %s\n", upload.filename.c_str());
        if (!Update.begin(UPDATE_SIZE_UNKNOWN)) {
          otaErrorMsg = Update.errorString();
          Update.printError(Serial);
        }
      } else if (upload.status == UPLOAD_FILE_WRITE) {
        if (!Update.hasError()) {
          if (Update.write(upload.buf, upload.currentSize) != upload.currentSize) {
            otaErrorMsg = Update.errorString();
            Update.printError(Serial);
          }
        }
      } else if (upload.status == UPLOAD_FILE_END) {
        if (!Update.hasError()) {
          if (Update.end(true)) {
            Serial.printf("[OTA] Berhasil menulis %u bytes.\n", upload.totalSize);
          } else {
            otaErrorMsg = Update.errorString();
            Update.printError(Serial);
          }
        }
        otaInProgress = false;
      } else if (upload.status == UPLOAD_FILE_ABORTED) {
        Update.end();
        otaInProgress = false;
        otaErrorMsg = "Upload dibatalkan";
        Serial.println("[OTA] Upload dibatalkan.");
      }
    }
  );
 
  ArduinoOTA.setHostname("SmartRailway-ESP32");
  ArduinoOTA.onStart([]() { otaInProgress = true; });
  ArduinoOTA.onEnd([]() { otaInProgress = false; });
  ArduinoOTA.onError([](ota_error_t) { otaInProgress = false; });
  ArduinoOTA.begin();
}
 
void setupRoutes() {
  httpServer.on("/", HTTP_GET, []() {
    httpServer.send_P(200, "text/html; charset=utf-8", INDEX_HTML, sizeof(INDEX_HTML) - 1);
  });
 
  httpServer.on("/favicon.ico", HTTP_GET, []() {
    httpServer.send(204, "text/plain", "");
  });
 
  httpServer.on("/data", HTTP_GET, []() {
    httpServer.send(200, "application/json; charset=utf-8", makeSensorJSON());
  });
 
  httpServer.on("/api/sensors", HTTP_GET, []() {
    httpServer.send(200, "application/json; charset=utf-8", makeSensorJSON());
  });
 
  httpServer.on("/api/scan", HTTP_POST, []() {
    runDualI2CScan();
    if (!adxlReady) adxlReady = initADXL345Auto();
    if (!tofReady) tofReady = initVL53L0XAuto();
    String json = makeSensorJSON();
    webSocket.broadcastTXT(json);
    httpServer.send(200, "application/json; charset=utf-8", json);
  });
 
  httpServer.on("/api/calibrate", HTTP_POST, []() {
    calibrateAndResetStats();
    Serial.println("[CMD] Kalibrasi ADXL345 & Hall Analog selesai.");
    httpServer.send(200, "application/json; charset=utf-8", "{\"ok\":true}");
  });
 
  httpServer.on("/api/wifi-scan", HTTP_GET, []() {
    int n = WiFi.scanNetworks();
    String json = "[";
    for (int i = 0; i < n; i++) {
      if (i > 0) json += ",";
      json += "{\"ssid\":\"" + escapeJson(WiFi.SSID(i)) + "\",";
      json += "\"rssi\":" + String(WiFi.RSSI(i)) + ",";
      json += "\"open\":" + String(WiFi.encryptionType(i) == WIFI_AUTH_OPEN ? "true" : "false") + "}";
    }
    json += "]";
    WiFi.scanDelete();
    httpServer.send(200, "application/json; charset=utf-8", json);
  });
 
  httpServer.on("/api/wifi-config", HTTP_POST, []() {
    String ssid   = httpServer.arg("ssid");
    String pass   = httpServer.arg("pass");
    String broker = httpServer.arg("broker");
    String topic  = httpServer.arg("topic");
 
    saveNetworkConfig(ssid, pass, broker, topic);
    httpServer.send(200, "application/json; charset=utf-8", "{\"ok\":true}");
 
    if (mqttClient.connected()) {
      mqttClient.disconnect();
    }
    mqttClient.setServer(cfgMqttBroker.c_str(), MQTT_PORT);
 
    if (hasValidStaSsid()) {
      Serial.printf("[CFG] Menyambungkan ulang ke WiFi '%s' & Broker '%s'\n",
                    cfgWifiSsid.c_str(), cfgMqttBroker.c_str());
      WiFi.disconnect(false);
      delay(80);
      WiFi.begin(cfgWifiSsid.c_str(), cfgWifiPass.c_str());
      lastStaRetryMs = millis();
      lastMqttRetryMs = 0;
    }
  });
 
  setupWebOTA();
 
  httpServer.onNotFound([]() {
    httpServer.sendHeader("Location", "/", true);
    httpServer.send(302, "text/plain", "");
  });
}
 
// =================================================
// SETUP & LOOP TRANSMITTER
// =================================================
 
void setup() {
  Serial.begin(115200);
  delay(400);
  Serial.println();
  Serial.println("=== SMART RAILWAY CROSSING TRANSMITTER (MODE 1) ===");
 
  loadNetworkConfig();
  startNetwork();
 
  mqttClient.setServer(cfgMqttBroker.c_str(), MQTT_PORT);
  mqttClient.setBufferSize(1024);
  mqttClient.setCallback([](char* topic, byte* payload, unsigned int length) {
    (void)topic;
    String msg;
    msg.reserve(length + 1);
    for (unsigned int i = 0; i < length; i++) msg += (char)payload[i];
    if (msg.indexOf("reset_stats") >= 0) {
      calibrateAndResetStats();
      Serial.println("[MQTT CMD] Statistik & baseline sensor direset dari Master Dashboard.");
    }
  });
 
  setupRoutes();
  httpServer.begin();
  webSocket.begin();
  webSocket.onEvent(webSocketEvent);
 
  Serial.println("[OK] HTTP server & Web OTA port 80");
  Serial.println("[OK] WebSocket server port 81");
 
  pinMode(HALL_DO_PIN, INPUT_PULLUP);
  pinMode(HALL_AO_PIN, INPUT);
  analogReadResolution(12);
  analogSetPinAttenuation(HALL_AO_PIN, ADC_11db);
  calibrateHallBaseline();
  Serial.printf("[Hall Analog] Baseline ADC GPIO 34: %d (Threshold: +/-%d)\n",
                hallBaseAdc, HALL_ANALOG_THRESHOLD);
 
  adxlReady = initADXL345Auto();
  if (adxlReady) {
    adxl.setRange(ADXL345_RANGE_16_G);
    Serial.printf("[OK] ADXL345 terdeteksi di 0x%02X (SDA=%d, SCL=%d)\n",
                  adxlAddr, adxlSda, adxlScl);
  } else {
    Serial.println("[ERROR] ADXL345 tidak terdeteksi (Pin 18/19)");
  }
 
  tofReady = initVL53L0XAuto();
  if (tofReady) {
    Serial.printf("[OK] VL53L0X terdeteksi di 0x29 (SDA=%d, SCL=%d)\n",
                  tofSda, tofScl);
  } else {
    Serial.println("[ERROR] VL53L0X tidak terdeteksi (Pin 25/26)");
  }
 
  runDualI2CScan();
 
  unsigned long now = millis();
  lastHallMs = now;
  lastRead = now;
  Serial.println("Sistem Transmitter siap.");
}
 
void loop() {
  httpServer.handleClient();
  ArduinoOTA.handle();
 
  if (otaInProgress) {
    return;
  }
 
  webSocket.loop();
  maintainConnections();
  if (mqttClient.connected()) {
    mqttClient.loop();
  }
 
  unsigned long now = millis();
 
  if (now - lastHallMs >= HALL_INTERVAL_MS) {
    lastHallMs = now;
    updateHallFast();
  }
 
  if (now - lastRead >= READ_INTERVAL_MS) {
    lastRead = now;
    readI2CSensors();
 
    String data = makeSensorJSON();
    Serial.println(data);
    webSocket.broadcastTXT(data);
 
    if (mqttClient.connected()) {
      if (mqttClient.publish(cfgMqttTopic.c_str(), data.c_str())) {
        mqttPublishedCount++;
      }
    }
  }
}
 
#elif DEVICE_MODE == 2
// #################################################
// MODE 2: RECEIVER (HOTSPOT + WIFI STA + MQTT SUBSCRIBER + WEB + PANEL TES)
// #################################################
 
#include <WebServer.h>
#include <Update.h>
#include <Preferences.h>
#include <ArduinoJson.h>
#include <ESP32Servo.h>
#include <PubSubClient.h>
#include <Wire.h>
#include <Adafruit_VL53L0X.h>
 
const char* RX_AP_SSID = "SmartRailway-RX";
const char* RX_AP_PASS = "railway123";
 
// ===== PIN RECEIVER (SESUAI SKEMATIK) =====
#define PIN_SERVO1      25   // D25 (U2 SERVO 1)
#define PIN_SERVO2      26   // D26 (U3 SERVO 2)
#define PIN_BUZZER      27   // D27 (BZ1 BUZZER)
#define PIN_LED_MERAH   16   // D16 (D1 LED 1)
#define PIN_LED_HIJAU   17   // D17 (D2 LED 2)
#define RX_TOF_SDA_PIN  21   // D21 (U4 VL53L0X SDA)
#define RX_TOF_SCL_PIN  22   // D22 (U4 VL53L0X SCL)
 
// ===== AMBANG BATAS DETEKSI =====
constexpr int      TOF_NEAR_MM   = 500;    // Jarak kereta/objek < 500 mm (panjang > 30 cm)
constexpr float    VIB_ALERT_G   = 0.25f;  // Getaran rel >= 0.25 g
constexpr int      SERVO_BUKA    = 90;     // Sudut palang terbuka
constexpr int      SERVO_TUTUP   = 0;      // Sudut palang tertutup
constexpr uint32_t HOLD_CLOSE_MS = 3000;   // Tahan palang tertutup 3 detik setelah aman
 
WebServer httpServer(80);
WiFiClient rxWifiClient;
PubSubClient mqttClient(rxWifiClient);
Preferences prefs;
Servo palangServo1;
Servo palangServo2;
Adafruit_VL53L0X rxTof = Adafruit_VL53L0X();
bool rxTofReady = false;
bool rxTofValid = false;
int  rxDistanceMm = -1;
bool rxTofAutoClose = false;
uint32_t rxNearStartMs = 0;
uint32_t rxLastTriggerMs = 0;
uint32_t lastRxTofReadMs = 0;
uint32_t txSideStartMs = 0;
uint32_t txMeasuredPassMs = 0;
uint32_t cfgExtraHoldMs = HOLD_CLOSE_MS; // Tambahan delay aman (default 3000 ms)
int      cfgTofNearMm   = TOF_NEAR_MM;   // Ambang ToF (default 500 mm)
uint32_t activeHoldMs   = HOLD_CLOSE_MS;
constexpr uint32_t RX_TRAIN_CONFIRM_MS = 200; // Konfirmasi kereta kena ToF Receiver
 
String cfgWifiSsid   = DEFAULT_WIFI_SSID;
String cfgWifiPass   = DEFAULT_WIFI_PASS;
String cfgMqttBroker = DEFAULT_MQTT_BROKER;
String cfgMqttTopic  = DEFAULT_MQTT_TOPIC;
 
bool otaInProgress = false;
String otaErrorMsg = "";
bool alarmAktif = false;
bool lastMagnet = false;
int lastHallAdc = 0;
int lastToFMm = -1;
float lastVibG = 0.0f;
uint32_t rxMsgCount = 0;
uint32_t lastTriggerMs = 0;
uint32_t lastBlinkMs = 0;
uint32_t lastStaRetryMs = 0;
uint32_t lastMqttRetryMs = 0;
bool blinkState = false;
 
// ===== MODE TES MANUAL =====
// 0 = otomatis (ikut MQTT / simulasi), 1 = paksa TUTUP, 2 = paksa BUKA
uint8_t testMode = 0;
 
const char RX_HTML[] PROGMEM = R"rawliteral(<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Smart Railway — Receiver Console</title>
<style>
:root{--bg:#0b0f14;--surf:#111720;--alt:#161e2a;--bd:#212c3b;--ink:#edf2f7;--mut:#98aab9;--ok:#22c55e;--err:#ef4444;--info:#38bdf8}
*{box-sizing:border-box}
body{margin:0;padding:16px;background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;font-size:13px}
.wrap{max-width:780px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
.card{background:var(--surf);border:1px solid var(--bd);border-radius:8px;padding:14px;display:flex;flex-direction:column;gap:10px}
.head{display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid var(--bd);padding-bottom:8px}
h1{margin:0;font-size:1.05rem}
h2{margin:0;font-size:0.92rem}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px}
.box{background:var(--alt);border:1px solid var(--bd);border-radius:6px;padding:10px}
.lbl{font-size:0.72rem;color:var(--mut)}
.val{font-size:1.15rem;font-weight:700;margin-top:3px;font-family:ui-monospace,Consolas,monospace}
.badge{padding:3px 9px;border-radius:999px;font-size:0.72rem;font-weight:600;border:1px solid var(--bd);background:var(--alt)}
.ok{color:#4ade80;border-color:rgba(74,222,128,.35);background:rgba(34,197,94,.14)}
.err{color:#f87171;border-color:rgba(248,113,113,.38);background:rgba(239,68,68,.16)}
.inp{width:100%;padding:6px 9px;border-radius:6px;border:1px solid var(--bd);background:#0c1118;color:var(--ink);font-size:0.78rem}
.row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
@media(max-width:520px){.row{grid-template-columns:1fr}}
.btn{padding:6px 12px;border-radius:6px;border:1px solid #2e6391;background:#1c3d5a;color:#fff;font-weight:600;cursor:pointer;font-size:0.78rem}
.btn:disabled{opacity:.5;cursor:not-allowed}
.btn.red{border-color:#8f2f2f;background:#5a1c1c}
.btn.grn{border-color:#2f8f4a;background:#1c5a30}
</style>
</head>
<body>
<div class="wrap">
  <div class="card">
    <div class="head">
      <div><h1>Smart Railway Crossing &mdash; Receiver</h1><div class="lbl">Hotspot: SmartRailway-RX (192.168.4.1)</div></div>
      <span id="palangBadge" class="badge">BUKA</span>
    </div>
    <div class="grid">
      <div class="box"><div class="lbl">WiFi Tertangkap (STA)</div><div id="staVal" class="val" style="font-size:0.85rem">--</div></div>
      <div class="box"><div class="lbl">MQTT Broker</div><div id="mqttVal" class="val" style="font-size:0.85rem">--</div></div>
      <div class="box"><div class="lbl">Magnet / ADC (TX)</div><div id="magVal" class="val">--</div></div>
      <div class="box"><div class="lbl">ToF TX / Getaran</div><div id="senVal" class="val">--</div></div>
      <div class="box"><div class="lbl">ToF Lokal RX (D21/D22)</div><div id="rxTofVal" class="val">--</div></div>
    </div>
    <div class="grid">
      <div class="box"><div class="lbl">Servo 1 (D25) &amp; Servo 2 (D26)</div><div id="srvVal" class="val" style="font-size:0.95rem">--</div></div>
      <div class="box"><div class="lbl">Buzzer (D27)</div><div id="buzVal" class="val" style="font-size:0.95rem">--</div></div>
      <div class="box"><div class="lbl">LED 1 Merah (D16)</div><div id="led1Val" class="val" style="font-size:0.95rem">--</div></div>
      <div class="box"><div class="lbl">LED 2 Hijau (D17)</div><div id="led2Val" class="val" style="font-size:0.95rem">--</div></div>
    </div>
  </div>
 
  <div class="card">
    <div class="head">
      <h2>Tes Perangkat Receiver</h2>
      <span id="modeBadge" class="badge">MODE: AUTO</span>
    </div>
    <div class="lbl">Tes langsung output (tanpa transmitter / MQTT)</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn red" type="button" onclick="cmd('/api/test?mode=close')">Tes TUTUP</button>
      <button class="btn grn" type="button" onclick="cmd('/api/test?mode=open')">Tes BUKA</button>
      <button class="btn" type="button" onclick="cmd('/api/test?mode=auto')">Kembali Auto</button>
    </div>
    <div class="lbl">Simulasi data sensor (menguji logika ambang, mode harus Auto)</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn" type="button" onclick="cmd('/api/sim?mag=1&tof=1000&vib=0')">Sim Magnet</button>
      <button class="btn" type="button" onclick="cmd('/api/sim?mag=0&tof=100&vib=0')">Sim ToF Dekat</button>
      <button class="btn" type="button" onclick="cmd('/api/sim?mag=0&tof=1000&vib=0.5')">Sim Getaran</button>
      <button class="btn" type="button" onclick="cmd('/api/sim?mag=0&tof=1000&vib=0')">Sim Aman</button>
    </div>
  </div>
 
  <div class="card">
    <div class="head">
      <h2>Pengaturan WiFi &amp; MQTT Receiver</h2>
      <button id="btnScan" class="btn" type="button">Cari WiFi Sekitar</button>
    </div>
    <select id="wifiList" class="inp" style="display:none"></select>
    <form id="netForm" style="display:flex;flex-direction:column;gap:8px">
      <div class="row">
        <div><div class="lbl">SSID WiFi Internet</div><input id="ssid" class="inp" required></div>
        <div><div class="lbl">Password WiFi</div><input id="pass" class="inp" type="password" placeholder="Kosongkan jika tidak diubah"></div>
      </div>
      <div class="row">
        <div><div class="lbl">MQTT Broker</div><input id="broker" class="inp" required></div>
        <div><div class="lbl">MQTT Topic</div><input id="topic" class="inp" required></div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <span id="msg" class="lbl">Tersimpan permanen di memori ESP32.</span>
        <button class="btn" type="submit">Simpan &amp; Sambungkan</button>
      </div>
    </form>
  </div>
 
  <div class="card">
    <div class="head"><h2>Web OTA Firmware (.bin)</h2></div>
    <form id="otaForm" style="display:flex;gap:8px;flex-wrap:wrap">
      <input id="otaFile" type="file" accept=".bin" class="inp" style="flex:1" required>
      <button id="otaBtn" class="btn" type="submit">Upload OTA</button>
    </form>
    <div id="otaMsg" class="lbl"></div>
  </div>
</div>
<script>
const $=id=>document.getElementById(id);
let init=false;
const MODES=['AUTO','TES TUTUP','TES BUKA'];
async function cmd(u){try{await fetch(u,{cache:'no-store'});poll();}catch(e){}}
async function poll(){
  try{
    const r=await fetch('/api/status',{cache:'no-store'});
    const d=await r.json();
    if(!init){
      init=true;
      if(d.sta_ssid&&d.sta_ssid!=='namawifiku')$('ssid').value=d.sta_ssid;
      $('broker').value=d.mqtt_broker||'broker.emqx.io';
      $('topic').value=d.mqtt_topic||'smartrailway/sensor/data';
    }
    $('staVal').textContent=d.sta_ok?(d.sta_ssid+' ('+d.sta_ip+')'):'Belum konek';
    $('mqttVal').textContent=(d.mqtt_ok?'ONLINE ':'OFFLINE ')+'('+d.rx_count+' RX)';
    $('magVal').textContent=(d.mag?'AKTIF':'AMAN')+' ('+d.adc+')';
    $('senVal').textContent=d.tof+'mm / '+Number(d.vib).toFixed(2)+'g';
    $('rxTofVal').textContent=d.rx_tof_ok?(d.rx_tof>=0?(d.rx_tof+' mm'):'OOR'):'OFF';
    $('palangBadge').textContent=d.palang?'PALANG TUTUP':'PALANG BUKA';
    $('palangBadge').className='badge '+(d.palang?'err':'ok');
    $('srvVal').textContent=d.palang?'TUTUP (0°)':'BUKA (90°)';
    $('buzVal').textContent=d.palang?'AKTIF (KEDIP)':'MATI';
    $('led1Val').textContent=d.palang?'KEDIP':'MATI';
    $('led2Val').textContent=d.palang?'MATI':'NYALA';
    $('modeBadge').textContent='MODE: '+(MODES[d.test_mode]||'AUTO');
    $('modeBadge').className='badge '+(d.test_mode?'err':'ok');
  }catch(e){}
}
$('btnScan').onclick=async()=>{
  $('btnScan').disabled=true;$('btnScan').textContent='Memindai...';
  try{
    const r=await fetch('/api/wifi-scan');const l=await r.json();
    const s=$('wifiList');s.innerHTML='<option value="">-- Pilih WiFi ('+l.length+') --</option>';
    l.forEach(x=>{const o=document.createElement('option');o.value=x.ssid;o.textContent=x.ssid+' ('+x.rssi+' dBm)';s.appendChild(o);});
    s.style.display='block';
  }finally{$('btnScan').disabled=false;$('btnScan').textContent='Cari WiFi Sekitar';}
};
$('wifiList').onchange=function(){if(this.value)$('ssid').value=this.value;};
$('netForm').onsubmit=async e=>{
  e.preventDefault();
  const p=new URLSearchParams({ssid:$('ssid').value.trim(),pass:$('pass').value,broker:$('broker').value.trim(),topic:$('topic').value.trim()});
  const r=await fetch('/api/wifi-config',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:p});
  $('msg').textContent=r.ok?'Tersimpan! Menyambungkan ke WiFi & MQTT...':'Gagal menyimpan';
  $('pass').value='';
};
$('otaForm').onsubmit=e=>{
  e.preventDefault();
  const f=$('otaFile').files[0];if(!f)return;
  const fd=new FormData();fd.append('update',f,f.name);
  const x=new XMLHttpRequest();x.open('POST','/update',true);
  x.upload.onprogress=ev=>{if(ev.lengthComputable)$('otaMsg').textContent='Upload: '+Math.round(ev.loaded*100/ev.total)+'%';};
  x.onload=()=>{$('otaMsg').textContent=x.status===200?'Berhasil! Restart...':'Gagal: '+x.responseText;if(x.status===200)setTimeout(()=>location.reload(),6000);};
  x.send(fd);
};
poll();setInterval(poll,600);
</script>
</body>
</html>)rawliteral";
 
bool hasValidStaSsid() {
  return cfgWifiSsid.length() > 0 && cfgWifiSsid != "namawifiku";
}
 
void loadNetworkConfig() {
  prefs.begin("railway_rx", false);
  cfgWifiSsid   = prefs.getString("ssid", DEFAULT_WIFI_SSID);
  cfgWifiPass   = prefs.getString("pass", DEFAULT_WIFI_PASS);
  cfgMqttBroker = prefs.getString("broker", DEFAULT_MQTT_BROKER);
  cfgMqttTopic  = prefs.getString("topic", DEFAULT_MQTT_TOPIC);
  if (cfgMqttBroker == "broker.hivemq.com" || cfgMqttBroker.length() == 0) {
    cfgMqttBroker = DEFAULT_MQTT_BROKER;
    prefs.putString("broker", cfgMqttBroker);
  }
  prefs.end();
}
 
void saveNetworkConfig(const String& ssid, const String& pass, const String& broker, const String& topic) {
  prefs.begin("railway_rx", false);
  if (ssid.length() > 0) { cfgWifiSsid = ssid; prefs.putString("ssid", cfgWifiSsid); }
  if (pass.length() > 0) { cfgWifiPass = pass; prefs.putString("pass", cfgWifiPass); }
  if (broker.length() > 0) { cfgMqttBroker = broker; prefs.putString("broker", cfgMqttBroker); }
  if (topic.length() > 0) { cfgMqttTopic = topic; prefs.putString("topic", cfgMqttTopic); }
  prefs.end();
}
 
bool initRxVL53L0XAuto() {
  Wire.setPins(RX_TOF_SDA_PIN, RX_TOF_SCL_PIN);
  Wire.begin(RX_TOF_SDA_PIN, RX_TOF_SCL_PIN, 100000);
  Wire.setTimeOut(50);
  delay(40);
  if (rxTof.begin(VL53L0X_I2C_ADDR, false, &Wire)) {
    return true;
  }
  Wire.end();
  Wire.setPins(RX_TOF_SCL_PIN, RX_TOF_SDA_PIN);
  Wire.begin(RX_TOF_SCL_PIN, RX_TOF_SDA_PIN, 100000);
  Wire.setTimeOut(50);
  delay(40);
  if (rxTof.begin(VL53L0X_I2C_ADDR, false, &Wire)) {
    return true;
  }
  return false;
}

void updateRxToF() {
  if (!rxTofReady) return;
  VL53L0X_RangingMeasurementData_t m;
  rxTof.rangingTest(&m, false);
  if (m.RangeStatus != 4 && m.RangeMilliMeter < 8000) {
    rxDistanceMm = m.RangeMilliMeter;
    rxTofValid = true;
  } else {
    rxDistanceMm = -1;
    rxTofValid = false;
  }

  bool nearNow = rxTofValid && (rxDistanceMm >= 0) && (rxDistanceMm < cfgTofNearMm);
  uint32_t now = millis();
  if (nearNow) {
    if (rxNearStartMs == 0) rxNearStartMs = now;
    if (now - rxNearStartMs >= RX_TRAIN_CONFIRM_MS) {
      // Kena ToF Receiver: otomatis menutup kembali (mengalahkan buka manual)
      rxTofAutoClose = true;
      testMode = 0;
      rxLastTriggerMs = now;
      activeHoldMs = txMeasuredPassMs + cfgExtraHoldMs;
      if (activeHoldMs < cfgExtraHoldMs) activeHoldMs = cfgExtraHoldMs;
      if (activeHoldMs > 30000) activeHoldMs = 30000;
    }
  } else {
    rxNearStartMs = 0;
  }

  if (rxTofAutoClose && !nearNow && (now - rxLastTriggerMs >= activeHoldMs)) {
    rxTofAutoClose = false;
    txMeasuredPassMs = 0; // Reset durasi kereta setelah siklus lewat selesai
  }
}

// Status palang efektif: tertutup jika kena ToF Receiver ATAU ditutup manual oleh petugas
bool palangEfektif() {
  if (rxTofAutoClose) return true;
  if (testMode == 1) return true;
  if (testMode == 2) return false;
  return false;
}
 
void setPalang(bool tutup) {
  if (tutup) {
    palangServo1.write(SERVO_TUTUP);
    palangServo2.write(SERVO_TUTUP);
    digitalWrite(PIN_LED_HIJAU, LOW);
 
    if (millis() - lastBlinkMs >= 300) {
      lastBlinkMs = millis();
      blinkState = !blinkState;
      digitalWrite(PIN_LED_MERAH, blinkState ? HIGH : LOW);
      digitalWrite(PIN_BUZZER, blinkState ? HIGH : LOW);
    }
  } else {
    palangServo1.write(SERVO_BUKA);
    palangServo2.write(SERVO_BUKA);
    digitalWrite(PIN_LED_MERAH, LOW);
    digitalWrite(PIN_BUZZER, LOW);
    digitalWrite(PIN_LED_HIJAU, HIGH);
  }
}
 
void handlePayload(uint8_t* payload, size_t length) {
  JsonDocument doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  if (err) {
    Serial.printf("[JSON] Parse error: %s\n", err.c_str());
    return;
  }
 
  bool hallDetected = doc["hall_detected"] | false;
  bool d34Detected  = doc["d34_detected"] | false;
  int  hallAdc      = doc["hall_analog_raw"] | 0;
  bool tofOk        = doc["tof_ok"] | false;
  int  distanceMm   = doc["distance_mm"] | -1;
  uint32_t txPassJson = doc["train_pass_ms"] | 0;
  bool adxlOk       = doc["adxl_ok"] | false;
  float vibG        = doc["vib_g"] | 0.0f;
 
  lastMagnet  = hallDetected || d34Detected;
  lastHallAdc = hallAdc;
  lastToFMm   = distanceMm;
  lastVibG    = vibG;
  rxMsgCount++;
 
  bool jarakDekat = tofOk && (distanceMm >= 0) && (distanceMm < cfgTofNearMm);
  uint32_t nowMs = millis();
  if (jarakDekat) {
    if (txSideStartMs == 0) txSideStartMs = nowMs;
    uint32_t dur = nowMs - txSideStartMs;
    if (dur > 25000) dur = 25000;
    if (dur > txMeasuredPassMs) txMeasuredPassMs = dur;
  } else if (txSideStartMs != 0) {
    uint32_t dur = nowMs - txSideStartMs;
    if (dur > 25000) dur = 25000;
    if (dur >= 150) txMeasuredPassMs = dur;
    txSideStartMs = 0;
  }
  if (txPassJson > txMeasuredPassMs && txPassJson <= 25000) {
    txMeasuredPassMs = txPassJson;
  }
  bool getarKuat  = adxlOk && (vibG >= VIB_ALERT_G);
 
  if (lastMagnet || jarakDekat || getarKuat) {
    alarmAktif = true;
    lastTriggerMs = millis();
  }
  // Pelepasan palang ditangani di loop() berdasarkan waktu (HOLD_CLOSE_MS)
 
  Serial.printf("[MQTT RX] Mag:%d (ADC:%d) | ToF:%dmm | Vib:%.3fg | Palang:%s\n",
                lastMagnet ? 1 : 0, hallAdc, distanceMm, vibG,
                alarmAktif ? "TUTUP" : "BUKA");
}
 
void mqttCallback(char* topic, byte* payload, unsigned int length) {
  if (topic != nullptr && strcmp(topic, DEFAULT_MQTT_CTRL_TOPIC) == 0) {
    JsonDocument cmdDoc;
    if (deserializeJson(cmdDoc, payload, length) == DeserializationError::Ok) {
      const char* cmd = cmdDoc["cmd"] | "";
      if (strcmp(cmd, "test") == 0 || strcmp(cmd, "manual") == 0) {
        const char* m = cmdDoc["state"] | (cmdDoc["mode"] | "auto");
        if (strcmp(m, "close") == 0)      testMode = 1;
        else if (strcmp(m, "open") == 0) {
          testMode = 2;
          rxTofAutoClose = false;
        }
        else                              testMode = 0;
        Serial.printf("[MQTT CMD] Mode kendali Receiver diubah ke: %s (%u)\n", m, testMode);
      } else if (strcmp(cmd, "config") == 0) {
        if (!cmdDoc["tof_mm"].isNull()) {
          int v = cmdDoc["tof_mm"].as<int>();
          if (v >= 50 && v <= 2000) cfgTofNearMm = v;
        }
        if (!cmdDoc["extra_hold_ms"].isNull()) {
          uint32_t h = cmdDoc["extra_hold_ms"].as<uint32_t>();
          if (h <= 30000) cfgExtraHoldMs = h;
        }
      }
    }
    return;
  }
  handlePayload(payload, length);
}
 
void startNetwork() {
  WiFi.disconnect(false);
  WiFi.setSleep(false);
  WiFi.mode(WIFI_AP_STA);
  delay(100);
 
  bool apOk = WiFi.softAP(RX_AP_SSID, RX_AP_PASS);
  delay(100);
  WiFi.softAPConfig(IPAddress(192, 168, 4, 1), IPAddress(192, 168, 4, 1), IPAddress(255, 255, 255, 0));
 
  Serial.printf("[Receiver Hotspot] Status: %s | SSID: %s (Pass: %s)\n",
                apOk ? "AKTIF" : "GAGAL", RX_AP_SSID, RX_AP_PASS);
  Serial.print("[Receiver Web]     URL   : http://");
  Serial.println(WiFi.softAPIP());
 
  if (hasValidStaSsid()) {
    Serial.printf("[Receiver STA] Menyambungkan ke '%s'...\n", cfgWifiSsid.c_str());
    WiFi.begin(cfgWifiSsid.c_str(), cfgWifiPass.c_str());
    lastStaRetryMs = millis();
  }
}
 
void maintainConnections() {
  if (!hasValidStaSsid()) return;
 
  if (WiFi.status() != WL_CONNECTED) {
    if (millis() - lastStaRetryMs >= 10000) {
      lastStaRetryMs = millis();
      WiFi.begin(cfgWifiSsid.c_str(), cfgWifiPass.c_str());
    }
    return;
  }
 
  if (!mqttClient.connected() && (millis() - lastMqttRetryMs >= 3500)) {
    lastMqttRetryMs = millis();
    mqttClient.setServer(cfgMqttBroker.c_str(), MQTT_PORT);
    String clientId = "SmartRailway-RX-" + String((uint32_t)ESP.getEfuseMac(), HEX);
    if (mqttClient.connect(clientId.c_str())) {
      Serial.printf("[MQTT RX] Terhubung ke %s:%u, subscribe: %s & %s\n",
                    cfgMqttBroker.c_str(), MQTT_PORT, cfgMqttTopic.c_str(), DEFAULT_MQTT_CTRL_TOPIC);
      mqttClient.subscribe(cfgMqttTopic.c_str());
      mqttClient.subscribe(DEFAULT_MQTT_CTRL_TOPIC);
    } else {
      Serial.printf("[MQTT RX] Gagal (rc=%d), coba lagi...\n", mqttClient.state());
    }
  }
}
 
void setupRxRoutes() {
  httpServer.on("/", HTTP_GET, []() {
    httpServer.send_P(200, "text/html; charset=utf-8", RX_HTML, sizeof(RX_HTML) - 1);
  });
 
  httpServer.on("/favicon.ico", HTTP_GET, []() {
    httpServer.send(204, "text/plain", "");
  });
 
  httpServer.on("/api/status", HTTP_GET, []() {
    bool staOk = (WiFi.status() == WL_CONNECTED);
    String j = "{";
    j += "\"sta_ok\":" + String(staOk ? "true" : "false");
    j += ",\"sta_ssid\":\"" + cfgWifiSsid + "\"";
    j += ",\"sta_ip\":\"" + (staOk ? WiFi.localIP().toString() : String("")) + "\"";
    j += ",\"mqtt_ok\":" + String(mqttClient.connected() ? "true" : "false");
    j += ",\"mqtt_broker\":\"" + cfgMqttBroker + "\"";
    j += ",\"mqtt_topic\":\"" + cfgMqttTopic + "\"";
    j += ",\"rx_count\":" + String(rxMsgCount);
    j += ",\"mag\":" + String(lastMagnet ? "true" : "false");
    j += ",\"adc\":" + String(lastHallAdc);
    j += ",\"tof\":" + String(lastToFMm);
    j += ",\"vib\":" + String(lastVibG, 3);
    j += ",\"rx_tof_ok\":" + String(rxTofReady ? "true" : "false");
    j += ",\"rx_tof\":" + String(rxDistanceMm);
    j += ",\"palang\":" + String(palangEfektif() ? "true" : "false");
    j += ",\"test_mode\":" + String(testMode);
    j += "}";
    httpServer.send(200, "application/json; charset=utf-8", j);
  });
 
  // Tes manual output: /api/test?mode=close | open | auto
  httpServer.on("/api/test", HTTP_GET, []() {
    String m = httpServer.arg("mode");
    if (m == "close")     testMode = 1;
    else if (m == "open") testMode = 2;
    else                  testMode = 0;
    Serial.printf("[TEST] Mode tes = %u\n", testMode);
    httpServer.send(200, "application/json; charset=utf-8",
                    "{\"ok\":true,\"mode\":" + String(testMode) + "}");
  });
 
  // Simulasi data sensor: /api/sim?mag=1&tof=150&vib=0.3
  httpServer.on("/api/sim", HTTP_GET, []() {
    int tofVal = httpServer.arg("tof").length() ? httpServer.arg("tof").toInt() : 1000;
    float vibVal = httpServer.arg("vib").toFloat();
    String payload = "{\"hall_detected\":" + String(httpServer.arg("mag") == "1" ? "true" : "false") +
                     ",\"d34_detected\":false,\"hall_analog_raw\":0" +
                     ",\"tof_ok\":true,\"distance_mm\":" + String(tofVal) +
                     ",\"adxl_ok\":true,\"vib_g\":" + String(vibVal, 3) + "}";
    handlePayload((uint8_t*)payload.c_str(), payload.length());
    httpServer.send(200, "application/json; charset=utf-8", "{\"ok\":true}");
  });
 
  httpServer.on("/api/wifi-scan", HTTP_GET, []() {
    int n = WiFi.scanNetworks();
    String json = "[";
    for (int i = 0; i < n; i++) {
      if (i > 0) json += ",";
      json += "{\"ssid\":\"" + WiFi.SSID(i) + "\",\"rssi\":" + String(WiFi.RSSI(i)) + "}";
    }
    json += "]";
    WiFi.scanDelete();
    httpServer.send(200, "application/json; charset=utf-8", json);
  });
 
  httpServer.on("/api/wifi-config", HTTP_POST, []() {
    saveNetworkConfig(httpServer.arg("ssid"), httpServer.arg("pass"),
                      httpServer.arg("broker"), httpServer.arg("topic"));
    httpServer.send(200, "application/json; charset=utf-8", "{\"ok\":true}");
    if (mqttClient.connected()) mqttClient.disconnect();
    mqttClient.setServer(cfgMqttBroker.c_str(), MQTT_PORT);
    if (hasValidStaSsid()) {
      WiFi.disconnect(false);
      delay(80);
      WiFi.begin(cfgWifiSsid.c_str(), cfgWifiPass.c_str());
      lastStaRetryMs = millis();
      lastMqttRetryMs = 0;
    }
  });
 
  httpServer.on(
    "/update",
    HTTP_POST,
    []() {
      bool ok = !Update.hasError();
      httpServer.sendHeader("Connection", "close");
      if (ok) {
        httpServer.send(200, "text/plain", "OK");
        delay(400);
        ESP.restart();
      } else {
        httpServer.send(500, "text/plain", otaErrorMsg.length() ? otaErrorMsg : String(Update.errorString()));
        otaInProgress = false;
      }
    },
    []() {
      HTTPUpload& upload = httpServer.upload();
      if (upload.status == UPLOAD_FILE_START) {
        otaInProgress = true;
        otaErrorMsg = "";
        if (!Update.begin(UPDATE_SIZE_UNKNOWN)) otaErrorMsg = Update.errorString();
      } else if (upload.status == UPLOAD_FILE_WRITE) {
        if (!Update.hasError() && Update.write(upload.buf, upload.currentSize) != upload.currentSize) {
          otaErrorMsg = Update.errorString();
        }
      } else if (upload.status == UPLOAD_FILE_END) {
        if (!Update.hasError() && !Update.end(true)) otaErrorMsg = Update.errorString();
        otaInProgress = false;
      } else if (upload.status == UPLOAD_FILE_ABORTED) {
        Update.end();
        otaInProgress = false;
      }
    }
  );
}
 
void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println("\n=== SMART RAILWAY CROSSING RECEIVER (MODE 2 - AP+STA+MQTT) ===");
 
  pinMode(PIN_LED_MERAH, OUTPUT);
  pinMode(PIN_LED_HIJAU, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);
 
  palangServo1.attach(PIN_SERVO1);
  palangServo2.attach(PIN_SERVO2);
  setPalang(false);

  rxTofReady = initRxVL53L0XAuto();
  if (rxTofReady) {
    Serial.println("[OK] Receiver VL53L0X terdeteksi di D21/D22");
  } else {
    Serial.println("[WARN] Receiver VL53L0X tidak terdeteksi di D21/D22");
  }
 
  loadNetworkConfig();
  startNetwork();
  setupRxRoutes();
  httpServer.begin();
 
  mqttClient.setServer(cfgMqttBroker.c_str(), MQTT_PORT);
  mqttClient.setBufferSize(1024);
  mqttClient.setCallback(mqttCallback);
}
 
void loop() {
  httpServer.handleClient();
  if (otaInProgress) return;
 
  if (millis() - lastRxTofReadMs >= 200) {
    lastRxTofReadMs = millis();
    updateRxToF();
  }

  maintainConnections();
  if (mqttClient.connected()) {
    mqttClient.loop();
    static uint32_t lastHbMs = 0;
    if (millis() - lastHbMs >= 500) {
      lastHbMs = millis();
      const char* modeStr = (testMode == 1) ? "close" : (testMode == 2) ? "open" : "auto";
      uint32_t holdRemMs = 0;
      if (rxTofAutoClose) {
        bool nearNow = rxTofValid && (rxDistanceMm >= 0) && (rxDistanceMm < cfgTofNearMm);
        if (nearNow) {
          holdRemMs = activeHoldMs;
        } else {
          uint32_t el = millis() - rxLastTriggerMs;
          holdRemMs = (el < activeHoldMs) ? (activeHoldMs - el) : 0;
        }
      }
      String hb = "{\"sta_ok\":true,\"mqtt_ok\":true,\"sta_rssi\":" + String(WiFi.RSSI()) +
                  ",\"mode\":\"" + String(modeStr) + "\"" +
                  ",\"palang\":" + String(palangEfektif() ? "true" : "false") +
                  ",\"tof_ok\":" + String(rxTofReady && rxTofValid ? "true" : "false") +
                  ",\"tof_ready\":" + String(rxTofReady ? "true" : "false") +
                  ",\"distance_mm\":" + String(rxDistanceMm) +
                  ",\"tx_pass_ms\":" + String(txMeasuredPassMs) +
                  ",\"hold_total_ms\":" + String(rxTofAutoClose ? activeHoldMs : (txMeasuredPassMs + cfgExtraHoldMs)) +
                  ",\"hold_rem_ms\":" + String(holdRemMs) +
                  ",\"rx_count\":" + String(rxMsgCount) +
                  ",\"uptime_ms\":" + String(millis()) + "}";
      mqttClient.publish(DEFAULT_MQTT_RX_TOPIC, hb.c_str());
    }
  }
 
  // Lepas palang otomatis setelah HOLD_CLOSE_MS tanpa pemicu baru
  // (berjalan di loop agar tetap bekerja walau tidak ada pesan MQTT baru / MQTT putus)
  if (alarmAktif && (millis() - lastTriggerMs >= HOLD_CLOSE_MS)) {
    alarmAktif = false;
  }
 
  setPalang(palangEfektif());
}
 
#else
#error "DEVICE_MODE harus bernilai 1 (Transmitter) atau 2 (Receiver)"
#endif
 