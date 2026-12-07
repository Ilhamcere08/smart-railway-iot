#pragma once

#include <Arduino.h>

// Pin mapping
constexpr int PIN_I2C_NORM_SDA = 21;
constexpr int PIN_I2C_NORM_SCL = 22;
constexpr int PIN_I2C_SWAP_SDA = 22;
constexpr int PIN_I2C_SWAP_SCL = 21;
constexpr int PIN_MAG_D2       = 2;
constexpr int PIN_MAG_D34      = 34;

constexpr uint8_t MAX_SCAN_ADDRS = 8;

struct MagnetChannel {
    bool rawLow = false;
    bool stableDetected = false;
    bool lastSampleLow = false;
    uint32_t lastEdgeMs = 0;
    uint32_t triggers = 0;
};

struct SensorState {
    // VL53L0X (Normal I2C: SDA=21, SCL=22)
    bool tofOk = false;
    bool tofOutOfRange = false;
    uint16_t tofMm = 0;
    uint16_t tofMinMm = 0;
    uint16_t tofMaxMm = 0;
    bool tofHasStats = false;
    uint32_t tofErrors = 0;
    uint8_t tofConsecErrors = 0;
    uint32_t tofLastRecoverMs = 0;

    // ADXL345 (Swapped I2C: SDA=22, SCL=21)
    bool adxlOk = false;
    uint8_t adxlAddr = 0;
    float axG = 0.0f;
    float ayG = 0.0f;
    float azG = 0.0f;
    float baseX = 0.0f;
    float baseY = 0.0f;
    float baseZ = 1.0f;
    bool adxlHasBaseline = false;
    float vibG = 0.0f;
    float vibMs2 = 0.0f;
    float vibPeakG = 0.0f;
    float pitchDeg = 0.0f;
    float rollDeg = 0.0f;
    uint32_t adxlErrors = 0;
    uint8_t adxlConsecErrors = 0;
    uint32_t adxlLastRecoverMs = 0;

    // A3144 Magnet sensors (D2 & D34)
    MagnetChannel magD2;
    MagnetChannel magD34;
    uint16_t magD34Adc = 0;
    uint32_t magD34Mv = 0;

    // Dual I2C scan results
    uint8_t normalBusAddrs[MAX_SCAN_ADDRS] = {0};
    uint8_t normalBusCount = 0;
    uint8_t swappedBusAddrs[MAX_SCAN_ADDRS] = {0};
    uint8_t swappedBusCount = 0;
};

void initSensors();
void updateMagnet();
void updateI2CSensors();
void runDualI2CScan();
void calibrateAndResetStats();

String buildSensorsJson(uint8_t wifiClients);
String buildScanJson();
void printSerialScanReport();
void printSerialTelemetry();

const SensorState& getSensorState();

