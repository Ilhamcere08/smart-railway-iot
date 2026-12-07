# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Mahasiswa, teknisi laboratorium, dan penguji prototipe sistem perlintasan kereta api pintar (*Smart Railway Crossing*) yang memantau pembacaan sensor transmitter ESP32 secara langsung melalui browser laptop atau ponsel di meja uji maupun ruangan redup.

## Product Purpose

Menyediakan dashboard pemantauan dan diagnostik real-time untuk unit **Smart Railway Crossing Transmitter** berbasis ESP32 agar penguji dapat memverifikasi jarak optik (VL53L0X), getaran 3-sumbu (ADXL345), deteksi medan magnet (Hall Effect A3144 pada D2 & D34), serta kesehatan bus I2C tanpa memerlukan koneksi internet atau MQTT broker eksternal.

## Positioning

Instrumen diagnostik mandiri yang tertanam langsung di memori Flash (`PROGMEM`) ESP32: menyiarkan halaman web dan telemetri WebSocket kecepatan tinggi melalui Hotspot lokal ESP32 (`192.168.4.1`) sekaligus mampu mendeteksi otomatis orientasi kabel I2C normal (`SDA=21, SCL=22`) maupun terbalik (`SDA=22, SCL=21`) tanpa hang.

## Operating Context

- Diakses secara lokal tanpa internet melalui WiFi Access Point ESP32 (`SmartRailway-ESP32` / `192.168.4.1`) atau jaringan LAN lokal.
- Digunakan di meja praktikum / ruang pengujian dengan pencahayaan redup hingga normal untuk menguji respons magnet kereta, getaran rel, jarak objek, kalibrasi baseline getaran, dan pemindaian alamat I2C.

## Capabilities and Constraints

- **Hardware:** Board `DOIT ESP32 DEVKIT V1` (RAM 320 KB, Flash 4 MB).
- **Sensor:**
  - `VL53L0X` Time-of-Flight (`0x29`) — jarak dalam `mm` & `cm`, statistik `Min`/`Max`, penghitung error I2C, dan grafik riwayat 60 sampel.
  - `ADXL345` 3-Axis Accelerometer (`0x53` / `0x1D`) — percepatan `X`, `Y`, `Z` (`g` & `m/s²`), magnitudo & simpangan getaran dari baseline kalibrasi, `Peak`, `Pitch`, `Roll`, dan osiloskop multi-sumbu 60 sampel.
  - `Hall Effect / A3144` — kanal digital `GPIO 2` (`D2`) dan kanal digital+analog `GPIO 34` (`D34`, ADC 12-bit `0–4095` & milivolt), lengkap dengan penghitung trigger.
- **Komunikasi:** HTTP `WebServer` port `80` (`/`, `/data`, `/api/sensors`, `/api/scan`, `/api/calibrate`) + `WebSocketsServer` port `81` dengan fallback polling HTTP otomatis.
- **Batasan Offline Ketat:** Seluruh HTML, CSS, ikon SVG, dan JavaScript wajib mandiri 100% di dalam `PROGMEM` tanpa ketergantungan CDN, font eksternal, atau aset internet karena klien WiFi AP ESP32 tidak memiliki akses internet.

## Brand Commitments

- Nama sistem: **Smart Railway Crossing — Transmitter Sensor Monitor**.
- Bahasa antarmuka: Bahasa Indonesia dengan terminologi teknis sensor/elektronika yang presisi.
- Komitmen visual dari pengguna: Tema gelap kontras tinggi ala panel sinyal perlintasan kereta api, dengan kelengkapan fitur setara bench monitor laboratorium (grafik real-time ToF & getaran, kalibrasi/reset baseline, scan I2C, statistik Min/Max/Peak, log kejadian, dan inspektor JSON).

## Evidence on Hand

- Firmware utama: `src/main.cpp`
- Referensi UI sebelumnya: `include/web_ui.h`
- Konfigurasi proyek: `platformio.ini`

## Product Principles

1. **Kemandirian Offline Mutlak:** Semua tampilan, grafik kanvas, dan interaksi harus berjalan instan dari memori internal ESP32 tanpa satu pun request ke jaringan luar.
2. **Kejelasan Instrumen Sinyal:** Angka pembacaan utama, status sensor, dan indikator deteksi magnet harus terbaca dalam hitungan milidetik dengan kontras tinggi dan angka tabular yang stabil.
3. **Ketahanan Diagnostik Perangkat Keras:** Kegagalan satu sensor I2C atau terputusnya WebSocket tidak boleh menghentikan pembaruan sensor lain maupun akses ke dashboard.
4. **Kontrol Pengujian Langsung:** Penguji dapat menjeda grafik, mengkalibrasi ulang titik nol getaran, memindai ulang bus I2C, dan menyalin/mengunduh data JSON/CSV langsung dari halaman yang sama.
