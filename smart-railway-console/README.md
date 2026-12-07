# Smart Railway Master Console

Konsol kontrol infrastruktur berbasis **React + TypeScript + Vite + Tailwind CSS** untuk memantau dan mengendalikan sistem palang perlintasan kereta api dua ESP32 (**Transmitter** & **Receiver**) melalui link publik HTTPS.

## Catatan Keamanan Penting

1. **Login Prototipe (Bukan Keamanan Produksi):** Halaman login memverifikasi hash SHA-256 di sisi browser dan menyimpan token di `sessionStorage`. Mekanisme ini **bukan keamanan tingkat produksi**; untuk penggunaan nyata, gunakan autentikasi server (OAuth/JWT).
2. **Broker Publik Tanpa Autentikasi:** Default `wss://broker.hivemq.com:8884/mqtt` bersifat publik—siapa pun yang tahu nama topik dapat membaca maupun mengirim pesan. **Wajib pindahkan ke broker privat ber-TLS dengan autentikasi username/password dan ACL** sebelum dipakai di lapangan.
3. **Environment Variables:** Jangan pernah menuliskan password di kode sumber; gunakan `.env` (lokal) atau *Environment Variables* di Vercel/Netlify.

## Menjalankan Secara Lokal

```bash
cd smart-railway-console
cp .env.example .env
npm install
npm run dev
```

Buka `http://localhost:5173`, masuk dengan `admin` / `railway2026`.

## Deploy ke Vercel / Netlify (HTTPS Publik)

1. Push folder proyek ke GitHub.
2. Di **Vercel** (Add New → Project) atau **Netlify** (Add new site), set **Root/Base Directory** ke `smart-railway-console`.
3. Tambahkan Environment Variables dari `.env.example` (`VITE_MQTT_BROKER_URL`, `VITE_AUTH_USERNAME`, `VITE_AUTH_PASSWORD_SHA256`, dst.).
4. Klik **Deploy** untuk mendapatkan link `https://...`.

## Migrasi ke Broker Privat (HiveMQ Cloud / Mosquitto) + ACL

- **HiveMQ Cloud:** Buat cluster di `console.hivemq.cloud`, buat user di *Access Management*, lalu isi `VITE_MQTT_BROKER_URL=wss://<cluster>.s1.eu.hivemq.cloud:8884/mqtt`, `VITE_MQTT_USERNAME`, dan `VITE_MQTT_PASSWORD`.
- **Mosquitto Pribadi (VPS + TLS):** Aktifkan `allow_anonymous false`, `password_file`, listener `8083` (`protocol websockets` + sertifikat Let's Encrypt), dan **ACL** agar hanya perangkat ESP32 dan akun dashboard yang diizinkan `write` ke `smartrailway/control/cmd`:
  ```conf
  user dashboard_web
  topic read smartrailway/sensor/data
  topic read smartrailway/receiver/status
  topic write smartrailway/control/cmd
  ```
