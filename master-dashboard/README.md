# Smart Railway Master Dashboard

Aplikasi web publik berbasis **React + Vite + Tailwind CSS + MQTT.js + Chart.js** untuk memantau dan mengendalikan sistem palang pintu perlintasan kereta api dua unit ESP32 (**Transmitter** & **Receiver**) secara real-time dari internet.

---

## Peringatan Keamanan Penting

1. **Broker Publik Tanpa Autentikasi:** Secara default proyek ini menggunakan `wss://broker.hivemq.com:8884/mqtt` agar mudah diuji coba. Siapa pun di internet yang mengetahui nama topik dapat membaca maupun mengirim pesan ke topik tersebut. **Segera pindahkan ke broker privat dengan TLS (`wss://`), autentikasi username/password, dan Access Control List (ACL)** sebelum digunakan pada perangkat fisik di lapangan.
2. **Login Sisi Klien (Prototipe):** Halaman login pada aplikasi ini memverifikasi hash SHA-256 di sisi browser tanpa server backend. Ini **bukan keamanan tingkat produksi**; gunakan autentikasi berbasis server (mis. OAuth/JWT) untuk sistem produksi.
3. **Jangan Simpan Password di Kode Sumber:** Seluruh kredensial broker wajib disimpan pada variabel lingkungan (`.env` lokal yang di-ignore Git, atau menu *Environment Variables* di Vercel/Netlify).

---

## Struktur Folder

```text
master-dashboard/
├── public/
├── src/
│   ├── components/
│   │   ├── AlertBanner.jsx      # Notifikasi visual saat palang TUTUP / perangkat offline >10 dtk
│   │   ├── BarrierGateCard.jsx  # Kartu status & animasi visual palang perlintasan
│   │   ├── ControlPanel.jsx     # Tombol tes MQTT berkonfirmasi & pengaturan topik
│   │   ├── DeviceStatusBar.jsx  # Status Online/Offline ESP32 TX & RX (timeout 5 dtk)
│   │   ├── EventLogTable.jsx    # Tabel riwayat kejadian + filter + ekspor CSV
│   │   ├── Navbar.jsx           # Navigasi atas, indikator broker, bisu suara, logout
│   │   └── RealtimeCharts.jsx   # Grafik garis Chart.js (30 sampel terakhir)
│   ├── lib/
│   │   ├── auth.js              # Verifikasi hash SHA-256 Web Crypto & sesi login
│   │   ├── mqtt.js              # Klien MQTT over WebSocket (subscribe & publish)
│   │   └── sound.js             # Sintesis audio lonceng perlintasan (Web Audio API)
│   ├── pages/
│   │   ├── DashboardPage.jsx    # Halaman utama pemantauan & kendali
│   │   └── LoginPage.jsx        # Halaman login wajib sebelum akses dashboard
│   ├── App.jsx                  # Proteksi rute berbasis status sesi login
│   ├── config.js                # Konfigurasi terpusat berbasis environment variable
│   ├── index.css                # Styling Tailwind CSS v4 & animasi lampu sinyal
│   └── main.jsx                 # Entry point React
├── .env.example                 # Contoh variabel lingkungan
├── index.html
├── netlify.toml                 # Konfigurasi deploy Netlify
├── package.json
├── vercel.json                  # Konfigurasi deploy Vercel
└── vite.config.js
```

---

## 1. Cara Menjalankan Secara Lokal

Pastikan **Node.js versi 18+** sudah terpasang di komputer Anda.

```bash
# 1. Masuk ke folder aplikasi web
cd master-dashboard

# 2. Salin contoh file environment
cp .env.example .env
# (Di Windows PowerShell: Copy-Item .env.example .env)

# 3. Instal seluruh dependensi
npm install

# 4. Jalankan server pengembangan lokal
npm run dev
```

Buka URL yang muncul di terminal (umumnya `http://localhost:5173`), lalu masuk menggunakan akun demo default:
- **Username:** `admin`
- **Kata Sandi:** `railway2026`

---

## 2. Cara Deploy ke Vercel / Netlify (Mendapatkan Link Publik HTTPS)

Karena halaman publik menggunakan **HTTPS**, browser hanya mengizinkan koneksi WebSocket terenkripsi (**`wss://`**). Konfigurasi default `wss://broker.hivemq.com:8884/mqtt` sudah mendukung HTTPS secara langsung.

### Opsi A — Deploy ke Vercel (Direkomendasikan)
1. Upload proyek ini ke repositori **GitHub** Anda.
2. Buka [https://vercel.com](https://vercel.com) dan login dengan akun GitHub.
3. Klik **Add New... → Project**, lalu pilih repositori Anda.
4. Pada bagian **Root Directory**, klik **Edit** dan pilih folder `master-dashboard`.
5. Buka bagian **Environment Variables**, lalu tambahkan variabel dari `.env.example` (mis. `VITE_MQTT_BROKER_URL`, `VITE_AUTH_USERNAME`, `VITE_AUTH_PASSWORD_SHA256`).
6. Klik **Deploy**. Dalam ~1 menit Anda akan mendapatkan link publik seperti `https://smart-railway-dashboard.vercel.app`.

### Opsi B — Deploy ke Netlify
1. Buka [https://app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project**.
2. Pilih repositori GitHub Anda.
3. Isi **Base directory** dengan `master-dashboard`, **Build command** `npm run build`, dan **Publish directory** `dist`.
4. Masukkan variabel lingkungan di menu **Site configuration → Environment variables**.
5. Klik **Deploy site** untuk mendapatkan link publik `https://nama-proyek.netlify.app`.

---

## 3. Cara Mengganti Broker ke HiveMQ Cloud atau Mosquitto Pribadi

### A. Menggunakan HiveMQ Cloud (Gratis Serverless TLS)
1. Buat cluster gratis di [https://console.hivemq.cloud](https://console.hivemq.cloud).
2. Buat kredensial di menu **Access Management** (mis. username `railway_web` dan password kuat).
3. Catat **Cluster URL** Anda, lalu setel Environment Variables di `.env` (atau di pengaturan Vercel/Netlify):
   ```env
   VITE_MQTT_BROKER_URL=wss://<cluster-id>.s1.eu.hivemq.cloud:8884/mqtt
   VITE_MQTT_USERNAME=railway_web
   VITE_MQTT_PASSWORD=PasswordRahasiaAnda
   ```
4. Pada firmware ESP32 (`src/main.cpp`), gunakan `WiFiClientSecure` ke port TLS `8883` dengan username dan password perangkat ESP32.

### B. Menggunakan Mosquitto Pribadi (VPS dengan Domain & Sertifikat Let's Encrypt)
1. Aktifkan listener WebSocket ber-TLS di `/etc/mosquitto/conf.d/wss.conf`:
   ```conf
   allow_anonymous false
   password_file /etc/mosquitto/passwd

   listener 1883
   protocol mqtt

   listener 8083
   protocol websockets
   certfile /etc/letsencrypt/live/mqtt.domainanda.com/fullchain.pem
   keyfile /etc/letsencrypt/live/mqtt.domainanda.com/privkey.pem
   ```
2. Buat akun pengguna dengan `sudo mosquitto_passwd -c /etc/mosquitto/passwd railway_user`.
3. Setel variabel lingkungan aplikasi web:
   ```env
   VITE_MQTT_BROKER_URL=wss://mqtt.domainanda.com:8083/mqtt
   VITE_MQTT_USERNAME=railway_user
   VITE_MQTT_PASSWORD=PasswordMosquittoAnda
   ```

### Mengganti Password Login Dashboard
Jalankan perintah berikut di terminal untuk menghasilkan hash SHA-256 dari password baru Anda, lalu simpan hasilnya ke `VITE_AUTH_PASSWORD_SHA256`:

```bash
node -e "console.log(require('crypto').createHash('sha256').update('PasswordBaruSaya').digest('hex'))"
```
