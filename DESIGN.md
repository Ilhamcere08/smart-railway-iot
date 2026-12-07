# Design System — Smart Railway Crossing Console

## Visual Direction

**Mode:** Operate (High-Contrast Railway Signal & Bench Telemetry Console)

Dirancang untuk ruang pengujian dan meja laboratorium dengan pencahayaan redup hingga normal. Mengadopsi estetika panel interlocking sinyal perkeretaapian modern: latar belakang gelap pekat bernuansa biru-baja (*obsidian slate*), garis pembatas struktural tipis 1px, indikator aspek sinyal semantik (Hijau Aman, Kuning Waspada, Merah Deteksi/Bahaya), dan tipografi numerik tabular presisi tinggi.

## Color Tokens

- `--bg`: `#0b0f14` (Latar utama ruang kontrol)
- `--surface`: `#111720` (Permukaan modul instrumen)
- `--surface-alt`: `#161e2a` (Permukaan kontrol & baris sekunder)
- `--well`: `#0c1118` (Area kanvas osiloskop & konsol JSON/log)
- `--border`: `#212c3b` (Garis pembatas struktural 1px)
- `--border-strong`: `#314156` (Batas kontrol interaktif)
- `--ink`: `#edf2f7` (Teks utama kontras tinggi)
- `--muted`: `#94a6b8` (Teks sekunder biru-abu, kontras >= 4.8:1 di atas `--surface`)
- `--sig-ok`: `#22c55e` / `--sig-ok-bg`: `rgba(34, 197, 94, 0.14)` (Aspek Hijau — Aman / Online)
- `--sig-warn`: `#f59e0b` / `--sig-warn-bg`: `rgba(245, 158, 11, 0.15)` (Aspek Kuning — Getaran / Out of Range)
- `--sig-err`: `#ef4444` / `--sig-err-bg`: `rgba(239, 68, 68, 0.16)` (Aspek Merah — Deteksi Kereta / Offline)
- `--sig-info`: `#38bdf8` / `--sig-info-bg`: `rgba(56, 189, 248, 0.14)` (Telemetri & Bus I2C)

## Typography & Hierarchy

- **UI Sans:** `system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif` (100% offline-safe untuk AP ESP32 tanpa internet).
- **Telemetry Mono:** `ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace` dengan `font-variant-numeric: tabular-nums` khusus untuk angka sensor, alamat heksadesimal I2C, pin GPIO, waktu, dan payload JSON.
- **Skala tetap (`rem`):** Judul konsol `1.05rem`, judul modul `0.95rem`, isi/tabel `0.8125rem` (`13px`), label teknis `0.75rem` (`12px`), pembacaan utama `2.125rem` (`34px`).

## Surface & Craft Rules

- Bayangan memiliki offset vertikal lembut (`0 8px 24px rgba(0, 0, 0, 0.35)`), tanpa efek *neon text-shadow* atau *gradient text*.
- Seluruh tombol memiliki state lengkap (`default`, `hover`, `active`, `:focus-visible`, `disabled`).
- Kustomisasi `::selection`, scrollbar, dan ring fokus selaras dengan warna aksen `--sig-info`.
