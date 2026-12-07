#pragma once

#include <pgmspace.h>

static const char INDEX_HTML[] PROGMEM = R"rawliteral(<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Smart Railway Crossing — Transmitter Console</title>
<style>
:root{
  --bg:#0b0f14;
  --surface:#111720;
  --surface-alt:#161e2a;
  --well:#0c1118;
  --border:#212c3b;
  --border-strong:#314156;
  --ink:#edf2f7;
  --muted:#98aab9;
  --sig-ok:#22c55e;
  --sig-ok-ink:#4ade80;
  --sig-ok-bg:rgba(34,197,94,.14);
  --sig-ok-bd:rgba(74,222,128,.34);
  --sig-warn:#f59e0b;
  --sig-warn-ink:#fbbf24;
  --sig-warn-bg:rgba(245,158,11,.15);
  --sig-warn-bd:rgba(251,191,36,.36);
  --sig-err:#ef4444;
  --sig-err-ink:#f87171;
  --sig-err-bg:rgba(239,68,68,.16);
  --sig-err-bd:rgba(248,113,113,.38);
  --sig-info:#38bdf8;
  --sig-info-ink:#7dd3fc;
  --sig-info-bg:rgba(56,189,248,.14);
  --sig-info-bd:rgba(125,211,252,.34);
  --axis-x:#60a5fa;
  --axis-y:#34d399;
  --axis-z:#a78bfa;
  --axis-v:#fbbf24;
  --radius:8px;
  --shadow:0 8px 24px rgba(0,0,0,.36);
  --sans:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;
}
*{box-sizing:border-box;scrollbar-color:#2a384b var(--bg);scrollbar-width:thin}
::selection{background:#38bdf8;color:#081018}
::-webkit-scrollbar{width:8px;height:8px}
::-webkit-scrollbar-track{background:var(--bg)}
::-webkit-scrollbar-thumb{background:#2a384b;border-radius:4px}
::-webkit-scrollbar-thumb:hover{background:#3b4f69}
html,body{
  margin:0;padding:0;background:var(--bg);color:var(--ink);
  font-family:var(--sans);font-size:13px;line-height:1.45;
  caret-color:var(--sig-info);-webkit-font-smoothing:antialiased;
}
button,input,select{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--sig-info);outline-offset:2px}
.num{font-family:var(--mono);font-variant-numeric:tabular-nums}

.topbar{
  position:sticky;top:0;z-index:30;
  background:rgba(17,23,32,.95);
  border-bottom:1px solid var(--border);
  padding:10px 16px;
}
.topbar-inner{
  max-width:1360px;margin:0 auto;
  display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;
}
.brand{display:flex;align-items:center;gap:12px;min-width:0}
.signal-lamp{
  width:36px;height:36px;border-radius:8px;
  background:var(--surface-alt);border:1px solid var(--border-strong);
  display:grid;place-items:center;flex-shrink:0;
}
.lamp-core{
  width:14px;height:14px;border-radius:50%;
  background:var(--sig-ok);
  transition:background-color .18s ease-out,transform .18s ease-out;
}
.signal-lamp.warn .lamp-core{background:var(--sig-warn)}
.signal-lamp.danger .lamp-core{background:var(--sig-err);transform:scale(1.14)}
.brand h1{margin:0;font-size:1.05rem;font-weight:700;letter-spacing:-0.015em;color:var(--ink)}
.brand-sub{
  font-size:0.75rem;color:var(--muted);margin-top:2px;
  display:flex;flex-wrap:wrap;align-items:center;gap:6px;
}

.toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.conn-pill{
  display:inline-flex;align-items:center;gap:7px;
  padding:5px 11px;border-radius:999px;font-size:0.75rem;font-weight:600;
  border:1px solid var(--border-strong);background:var(--surface-alt);color:var(--ink);
}
.dot{width:8px;height:8px;border-radius:50%;background:var(--muted);flex-shrink:0}
.conn-pill.live .dot{background:var(--sig-ok)}
.conn-pill.http .dot{background:var(--sig-info)}
.conn-pill.paused .dot{background:var(--sig-warn)}
.conn-pill.err .dot{background:var(--sig-err)}

.btn{
  display:inline-flex;align-items:center;gap:6px;
  padding:6px 12px;border-radius:6px;border:1px solid var(--border-strong);
  background:var(--surface-alt);color:var(--ink);font-size:0.78rem;font-weight:600;
  cursor:pointer;text-decoration:none;
  transition:background-color .15s ease-out,border-color .15s ease-out,transform .1s ease-out;
}
.btn:hover:not(:disabled){background:#1e2938;border-color:#445975}
.btn:active:not(:disabled){transform:translateY(1px)}
.btn:disabled{opacity:.48;cursor:not-allowed}
.btn-primary{background:#1c3d5a;border-color:#2e6391;color:#edf6ff}
.btn-primary:hover:not(:disabled){background:#234c70;border-color:#4282b8}
.btn-sm{padding:4px 9px;font-size:0.72rem}

.inp{
  background:var(--surface);color:var(--ink);
  border:1px solid var(--border-strong);border-radius:6px;
  padding:6px 9px;font-size:0.76rem;width:100%;
}
.inp::placeholder{color:#6f8396}

.wrap{max-width:1360px;margin:0 auto;padding:16px;display:flex;flex-direction:column;gap:14px}

.banner{
  display:none;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;
  padding:10px 14px;border-radius:var(--radius);
  border:1px solid var(--sig-err-bd);background:var(--sig-err-bg);color:var(--sig-err-ink);
  font-size:0.8rem;font-weight:500;
}
.banner.show{display:flex}

.status-strip{
  display:grid;grid-template-columns:repeat(4,minmax(0,1fr));
  background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);
  box-shadow:var(--shadow);overflow:hidden;
}
@media(max-width:980px){.status-strip{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:540px){.status-strip{grid-template-columns:1fr}}
.strip-cell{
  padding:11px 14px;border-right:1px solid var(--border);
  display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0;
}
.strip-cell:last-child{border-right:none}
@media(max-width:980px){
  .strip-cell:nth-child(2){border-right:none}
  .strip-cell:nth-child(1),.strip-cell:nth-child(2){border-bottom:1px solid var(--border)}
}
@media(max-width:540px){
  .strip-cell{border-right:none;border-bottom:1px solid var(--border)}
  .strip-cell:last-child{border-bottom:none}
}
.strip-title{font-size:0.74rem;color:var(--muted);font-weight:500}
.strip-val{font-size:0.88rem;font-weight:700;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
@media(max-width:1020px){.grid{grid-template-columns:1fr}}

.panel{
  background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);
  padding:16px;display:flex;flex-direction:column;gap:13px;min-width:0;
  box-shadow:var(--shadow);
}
.panel-head{
  display:flex;align-items:flex-start;justify-content:space-between;gap:10px;
  padding-bottom:10px;border-bottom:1px solid var(--border);
}
.panel-title{display:flex;align-items:center;gap:8px;min-width:0}
.panel-title svg{color:var(--sig-info-ink);flex-shrink:0}
.panel-title h2{margin:0;font-size:0.95rem;font-weight:700;letter-spacing:-0.01em;color:var(--ink)}
.panel-meta{font-size:0.74rem;color:var(--muted);margin-top:3px}

.badge{
  display:inline-flex;align-items:center;gap:5px;
  padding:3px 9px;border-radius:999px;font-size:0.72rem;font-weight:600;
  white-space:nowrap;border:1px solid var(--border-strong);
  background:var(--surface-alt);color:var(--muted);
}
.badge-ok{background:var(--sig-ok-bg);color:var(--sig-ok-ink);border-color:var(--sig-ok-bd)}
.badge-warn{background:var(--sig-warn-bg);color:var(--sig-warn-ink);border-color:var(--sig-warn-bd)}
.badge-err{background:var(--sig-err-bg);color:var(--sig-err-ink);border-color:var(--sig-err-bd)}
.badge-info{background:var(--sig-info-bg);color:var(--sig-info-ink);border-color:var(--sig-info-bd)}

.readout-row{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:12px}
.readout-main{display:flex;align-items:baseline;gap:7px;flex-wrap:wrap}
.big-val{font-size:2.125rem;font-weight:700;line-height:1.05;letter-spacing:-0.025em;color:var(--ink)}
.big-unit{font-size:0.85rem;color:var(--muted);font-weight:600}
.sub-stats{display:flex;flex-wrap:wrap;gap:12px;font-size:0.75rem;color:var(--muted)}
.sub-stats strong{color:var(--ink);font-weight:600}

.gauge-wrap{display:flex;flex-direction:column;gap:5px}
.gauge-labels{display:flex;justify-content:space-between;font-size:0.72rem;color:var(--muted)}
.gauge-track{
  height:9px;border-radius:5px;background:var(--well);
  border:1px solid var(--border);overflow:hidden;position:relative;
}
.gauge-fill{
  height:100%;width:100%;background:var(--sig-ok);
  transform-origin:left center;transform:scaleX(0);
  transition:transform .16s ease-out,background-color .16s ease-out;
}
.gauge-mark{position:absolute;top:0;bottom:0;left:10%;width:1px;background:rgba(248,113,113,.6);z-index:2}

.chart-box{
  border:1px solid var(--border);border-radius:6px;background:var(--well);
  padding:9px 10px 6px;display:flex;flex-direction:column;gap:5px;
}
.chart-legend{
  display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;
  font-size:0.72rem;color:var(--muted);
}
.legend-items{display:flex;flex-wrap:wrap;gap:10px}
.legend-item{display:inline-flex;align-items:center;gap:5px}
.swatch{width:10px;height:3px;border-radius:2px;display:inline-block}
canvas.wave{width:100%;height:138px;display:block}
canvas.wave-sm{width:100%;height:76px;display:block}

.axis-table{width:100%;border-collapse:collapse;font-size:0.78rem}
.axis-table th,.axis-table td{padding:6px 6px;border-bottom:1px solid var(--border);text-align:left}
.axis-table tr:last-child td{border-bottom:none}
.axis-table th{font-size:0.7rem;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.03em}
.signed-bar{
  width:100%;min-width:84px;height:8px;background:var(--well);
  border:1px solid var(--border);border-radius:4px;position:relative;overflow:hidden;
}
.signed-mid{position:absolute;left:50%;top:0;bottom:0;width:1px;background:var(--border-strong);z-index:2}
.signed-fill{
  position:absolute;top:0;bottom:0;left:50%;width:50%;border-radius:3px;
  transform-origin:left center;transform:scaleX(0);
  transition:transform .14s ease-out;
}

.mag-strip{
  display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;
  padding:11px 12px;border:1px solid var(--border);border-radius:6px;background:var(--surface-alt);
  transition:border-color .16s ease-out,background-color .16s ease-out;
}
.mag-strip.active{background:var(--sig-err-bg);border-color:var(--sig-err-bd)}
.mag-name{font-weight:700;font-size:0.84rem;color:var(--ink)}
.mag-pin{font-size:0.74rem;color:var(--muted);margin-top:2px}
.mag-metrics{display:flex;align-items:center;gap:10px;flex-wrap:wrap}

.adc-box{
  display:flex;flex-direction:column;gap:8px;
  padding:10px 12px;border:1px solid var(--border);border-radius:6px;background:var(--well);
}
.adc-top{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;font-size:0.75rem}

.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
@media(max-width:560px){.form-grid{grid-template-columns:1fr}}
.field-label{display:block;font-size:0.71rem;color:var(--muted);margin-bottom:3px;font-weight:600}

.log-box{
  border:1px solid var(--border);border-radius:6px;background:var(--well);
  display:flex;flex-direction:column;overflow:hidden;
}
.log-head{
  display:flex;align-items:center;justify-content:space-between;gap:8px;
  padding:7px 10px;border-bottom:1px solid var(--border);background:var(--surface-alt);
  font-size:0.74rem;font-weight:600;color:var(--muted);
}
.log-list{
  max-height:120px;overflow-y:auto;padding:6px 10px;margin:0;list-style:none;
  font-size:0.74rem;display:flex;flex-direction:column;gap:4px;
}
.log-item{display:flex;align-items:baseline;gap:8px;color:var(--ink)}
.log-time{color:var(--muted);flex-shrink:0}
.log-empty{color:var(--muted);padding:6px 0}

.bus-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
@media(max-width:560px){.bus-grid{grid-template-columns:1fr}}
.bus-box{
  border:1px solid var(--border);border-radius:6px;padding:9px 11px;background:var(--well);
  display:flex;flex-direction:column;gap:5px;
}
.bus-title{font-size:0.77rem;font-weight:700;color:var(--ink)}
.bus-pins{font-size:0.71rem;color:var(--muted)}
.addr-list{display:flex;flex-wrap:wrap;gap:6px;min-height:22px;align-items:center}

.json-box{border:1px solid var(--border);border-radius:6px;background:var(--well);overflow:hidden}
.json-pre{
  margin:0;padding:9px 11px;max-height:125px;overflow:auto;
  font-size:0.72rem;line-height:1.42;color:#cbd8e6;white-space:pre-wrap;overflow-wrap:anywhere;
}
.foot{
  max-width:1360px;margin:0 auto;padding:2px 16px 20px;
  font-size:0.74rem;color:var(--muted);display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;
}
</style>
</head>
<body>

<header class="topbar">
  <div class="topbar-inner">
    <div class="brand">
      <div id="sigLamp" class="signal-lamp" aria-hidden="true">
        <span class="lamp-core"></span>
      </div>
      <div>
        <h1>Smart Railway Crossing &mdash; Transmitter Console</h1>
        <div class="brand-sub">
          <span>AP <strong id="hostIp" class="num">192.168.4.1</strong></span>
          <span>&middot;</span>
          <span>Uptime <strong id="uptime" class="num">0s</strong></span>
          <span>&middot;</span>
          <span>Paket <strong id="packets" class="num">0</strong></span>
          <span>&middot;</span>
          <span>Update <strong id="updated" class="num">--:--:--</strong></span>
        </div>
      </div>
    </div>

    <div class="toolbar">
      <span id="connPill" class="conn-pill">
        <span class="dot"></span>
        <span id="connText">Menyambungkan...</span>
      </span>
      <button id="btnPause" class="btn" type="button"><span id="pauseLabel">Jeda</span></button>
      <button id="btnScan" class="btn" type="button">Scan I2C</button>
      <button id="btnCal" class="btn btn-primary" type="button">Kalibrasi Nol</button>
      <button id="btnCsv" class="btn" type="button">Unduh CSV</button>
      <a class="btn" href="#netBox">WiFi &amp; MQTT</a>
      <a class="btn" href="#ota">Web OTA</a>
    </div>
  </div>
</header>

<main class="wrap">
  <div id="errBanner" class="banner" role="alert">
    <span>Koneksi ke ESP32 terputus. Mencoba menyambungkan ulang otomatis...</span>
    <span class="num">HTTP :80 / WS :81</span>
  </div>

  <!-- Ringkasan Sinyal, WiFi STA & MQTT -->
  <section class="status-strip" aria-label="Status Sistem dan Jaringan">
    <div class="strip-cell">
      <div>
        <div class="strip-title">Aspek Sinyal Perlintasan</div>
        <div id="crossingText" class="strip-val">MENUNGGU DATA</div>
      </div>
      <span id="crossingBadge" class="badge">Standby</span>
    </div>
    <div class="strip-cell">
      <div style="min-width:0">
        <div class="strip-title">WiFi Tertangkap (STA)</div>
        <div id="staSummary" class="strip-val num">Belum terhubung</div>
      </div>
      <span id="staBadge" class="badge">AP Only</span>
    </div>
    <div class="strip-cell">
      <div style="min-width:0">
        <div class="strip-title">Broker MQTT</div>
        <div id="mqttSummary" class="strip-val num">Menunggu WiFi...</div>
      </div>
      <span id="mqttBadge" class="badge">OFFLINE</span>
    </div>
    <div class="strip-cell">
      <div>
        <div class="strip-title">Trigger Magnet Analog</div>
        <div id="totalTrig" class="strip-val num">0 kejadian</div>
      </div>
      <span id="lastTrigTime" class="badge num">Belum ada</span>
    </div>
  </section>

  <div class="grid">
    <!-- 1. ToF VL53L0X -->
    <section class="panel" aria-label="Sensor Jarak ToF VL53L0X">
      <div class="panel-head">
        <div>
          <div class="panel-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h20M17 7l5 5-5 5M7 7l-5 5 5 5"/></svg>
            <h2>ToF VL53L0X &mdash; Jarak Optik</h2>
          </div>
          <div id="tofMeta" class="panel-meta num">Alamat 0x29 &middot; SDA=25, SCL=26</div>
        </div>
        <span id="tofBadge" class="badge">Menunggu</span>
      </div>

      <div class="readout-row">
        <div class="readout-main">
          <span id="tofMm" class="big-val num">--</span>
          <span class="big-unit">mm</span>
          <span id="tofCm" class="big-unit num">(-- cm)</span>
        </div>
        <div class="sub-stats">
          <span>Min: <strong id="tofMin" class="num">--</strong> mm</span>
          <span>Max: <strong id="tofMax" class="num">--</strong> mm</span>
          <span>Err: <strong id="tofErr" class="num">0</strong></span>
        </div>
      </div>

      <div class="gauge-wrap">
        <div class="gauge-labels">
          <span class="num">0 mm</span>
          <span>Batas dekat &lt; 200 mm &middot; Skala 2000 mm</span>
          <span class="num">2000 mm</span>
        </div>
        <div class="gauge-track">
          <div class="gauge-mark"></div>
          <div id="tofGauge" class="gauge-fill"></div>
        </div>
      </div>

      <div class="chart-box">
        <div class="chart-legend">
          <span>Grafik Jarak Real-time (80 sampel)</span>
          <span class="legend-item"><span class="swatch" style="background:var(--sig-ok)"></span>Jarak (mm)</span>
        </div>
        <canvas id="tofCanvas" class="wave"></canvas>
      </div>
    </section>

    <!-- 2. ADXL345 -->
    <section class="panel" aria-label="Sensor Getaran ADXL345">
      <div class="panel-head">
        <div>
          <div class="panel-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h3l2-6 3 12 3-10 2 7 2-3h5"/></svg>
            <h2>Getaran ADXL345 &mdash; Akselerometer 3-Sumbu</h2>
          </div>
          <div id="adxlMeta" class="panel-meta num">Alamat 0x53 &middot; SDA=18, SCL=19</div>
        </div>
        <span id="adxlBadge" class="badge">Menunggu</span>
      </div>

      <div class="readout-row">
        <div class="readout-main">
          <span id="vibG" class="big-val num">--</span>
          <span class="big-unit">g getaran</span>
          <span id="vibMs2" class="big-unit num">(-- m/s&sup2;)</span>
        </div>
        <div class="sub-stats">
          <span>Peak: <strong id="vibPeak" class="num">--</strong> g</span>
          <span>|a|: <strong id="accelMag" class="num">--</strong> m/s&sup2;</span>
          <span>Pitch: <strong id="adxlPitch" class="num">--</strong>&deg;</span>
          <span>Roll: <strong id="adxlRoll" class="num">--</strong>&deg;</span>
        </div>
      </div>

      <table class="axis-table">
        <thead>
          <tr>
            <th>Sumbu</th>
            <th>g</th>
            <th>m/s&sup2;</th>
            <th style="width:46%">Simpangan (&minus;2g s/d +2g)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>X</strong></td>
            <td id="axGVal" class="num">0.000</td>
            <td id="axMsVal" class="num">0.00</td>
            <td><div class="signed-bar"><div class="signed-mid"></div><div id="axBar" class="signed-fill" style="background:var(--axis-x)"></div></div></td>
          </tr>
          <tr>
            <td><strong>Y</strong></td>
            <td id="ayGVal" class="num">0.000</td>
            <td id="ayMsVal" class="num">0.00</td>
            <td><div class="signed-bar"><div class="signed-mid"></div><div id="ayBar" class="signed-fill" style="background:var(--axis-y)"></div></div></td>
          </tr>
          <tr>
            <td><strong>Z</strong></td>
            <td id="azGVal" class="num">0.000</td>
            <td id="azMsVal" class="num">0.00</td>
            <td><div class="signed-bar"><div class="signed-mid"></div><div id="azBar" class="signed-fill" style="background:var(--axis-z)"></div></div></td>
          </tr>
        </tbody>
      </table>

      <div class="chart-box">
        <div class="chart-legend">
          <span>Osiloskop Getaran &amp; Sumbu (80 sampel)</span>
          <span class="legend-items">
            <span class="legend-item"><span class="swatch" style="background:var(--axis-v)"></span>Vib</span>
            <span class="legend-item"><span class="swatch" style="background:var(--axis-x)"></span>X</span>
            <span class="legend-item"><span class="swatch" style="background:var(--axis-y)"></span>Y</span>
            <span class="legend-item"><span class="swatch" style="background:var(--axis-z)"></span>Z</span>
          </span>
        </div>
        <canvas id="adxlCanvas" class="wave"></canvas>
      </div>
    </section>

    <!-- 3. Sensor Magnet Analog & Log Kejadian -->
    <section class="panel" aria-label="Sensor Magnet Analog dan Log Kejadian">
      <div class="panel-head">
        <div>
          <div class="panel-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15V7a6 6 0 1 1 12 0v8"/><path d="M6 15h3v3H6zM15 15h3v3h-3z"/></svg>
            <h2>Sensor Magnet Analog &mdash; GPIO 34 (A0)</h2>
          </div>
          <div class="panel-meta">Deteksi simpangan medan magnet analog terhadap baseline kalibrasi</div>
        </div>
        <span id="magBadge" class="badge">Standby</span>
      </div>

      <div id="d34Strip" class="mag-strip">
        <div>
          <div class="mag-name">Hall Analog Utama (GPIO 34 / ADC1)</div>
          <div class="mag-pin num">Base: <strong id="hallBase">2048</strong> &middot; Delta: <strong id="hallDelta">+0</strong> (Ambang &plusmn;<span id="hallThresh">250</span>)</div>
        </div>
        <div class="mag-metrics">
          <span class="num" style="font-size:0.75rem">Trigger: <strong id="d34Trig">0</strong></span>
          <span id="d34State" class="badge">TIDAK ADA</span>
        </div>
      </div>

      <div class="adc-box">
        <div class="adc-top">
          <span>Nilai Analog Real-time (0 &ndash; 4095)</span>
          <span class="num"><strong id="d34Adc">0</strong> ADC &middot; <strong id="d34Mv">0</strong> mV</span>
        </div>
        <div class="gauge-track">
          <div id="d34Gauge" class="gauge-fill" style="background:var(--sig-info)"></div>
        </div>
        <canvas id="adcCanvas" class="wave-sm"></canvas>
      </div>

      <div class="log-box">
        <div class="log-head">
          <span>Log Kejadian Sensor &amp; MQTT</span>
          <button id="btnClearLog" class="btn btn-sm" type="button">Bersihkan</button>
        </div>
        <ul id="eventLog" class="log-list">
          <li class="log-empty">Menunggu kejadian sensor...</li>
        </ul>
      </div>
    </section>

    <!-- 4. Pengaturan WiFi + MQTT, Diagnostik I2C & Web OTA -->
    <section class="panel" aria-label="Pengaturan WiFi MQTT I2C dan Web OTA">
      <div class="panel-head">
        <div>
          <div class="panel-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1"/></svg>
            <h2>Koneksi WiFi Router, MQTT, I2C &amp; Web OTA</h2>
          </div>
          <div class="panel-meta">Transmitter menangkap WiFi untuk kirim MQTT ke Receiver &amp; menjaga Hotspot lokal</div>
        </div>
        <span id="mqttPubBadge" class="badge badge-info num">0 TX</span>
      </div>

      <!-- Pengaturan WiFi & MQTT -->
      <div id="netBox" class="adc-box">
        <div class="adc-top">
          <strong>Pengaturan WiFi (STA) &amp; MQTT Broker</strong>
          <button id="btnWifiScan" class="btn btn-sm" type="button">Cari WiFi Sekitar</button>
        </div>
        <select id="wifiList" class="inp" style="display:none"></select>
        <form id="netForm" style="display:flex;flex-direction:column;gap:8px">
          <div class="form-grid">
            <div>
              <label class="field-label" for="inSsid">SSID WiFi Router / HP</label>
              <input id="inSsid" class="inp" type="text" placeholder="Nama WiFi" required>
            </div>
            <div>
              <label class="field-label" for="inPass">Password WiFi</label>
              <input id="inPass" class="inp" type="password" placeholder="Kosongkan jika tidak diubah">
            </div>
          </div>
          <div class="form-grid">
            <div>
              <label class="field-label" for="inBroker">MQTT Broker</label>
              <input id="inBroker" class="inp num" type="text" placeholder="broker.emqx.io" required>
            </div>
            <div>
              <label class="field-label" for="inTopic">MQTT Topic</label>
              <input id="inTopic" class="inp num" type="text" placeholder="smartrailway/sensor/data" required>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <span id="netMsg" style="font-size:0.73rem;color:var(--muted)">Tersimpan permanen di memori ESP32.</span>
            <button id="btnSaveNet" class="btn btn-primary" type="submit">Simpan &amp; Sambungkan</button>
          </div>
        </form>
      </div>

      <!-- Bus I2C -->
      <div class="bus-grid">
        <div class="bus-box">
          <div class="bus-title">Bus Wire &mdash; ADXL345</div>
          <div class="bus-pins num">SDA = GPIO 18 &middot; SCL = GPIO 19</div>
          <div id="normAddrs" class="addr-list"><span class="badge">Memuat...</span></div>
        </div>
        <div class="bus-box">
          <div class="bus-title">Bus I2C_TOF &mdash; VL53L0X</div>
          <div class="bus-pins num">SDA = GPIO 25 &middot; SCL = GPIO 26</div>
          <div id="swapAddrs" class="addr-list"><span class="badge">Memuat...</span></div>
        </div>
      </div>

      <!-- Web OTA -->
      <div id="ota" class="adc-box">
        <div class="adc-top">
          <strong>Update Firmware via Web OTA (<span class="num">/update</span>)</strong>
          <span id="otaBadge" class="badge">Siap (.bin)</span>
        </div>
        <form id="otaForm" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
          <input id="otaFile" type="file" name="update" accept=".bin" required class="inp" style="flex:1;min-width:180px">
          <button id="otaBtn" class="btn btn-primary" type="submit">Upload Firmware</button>
        </form>
        <div id="otaProgWrap" style="display:none;flex-direction:column;gap:5px">
          <div class="gauge-track"><div id="otaBar" class="gauge-fill" style="background:var(--sig-info)"></div></div>
          <div id="otaStatus" class="num" style="font-size:0.74rem;color:var(--sig-info-ink)">Menyiapkan upload...</div>
        </div>
      </div>

      <!-- JSON Inspector -->
      <div class="json-box">
        <div class="log-head">
          <span>Payload JSON (Dikirim ke MQTT &amp; WebSocket)</span>
          <button id="btnCopyJson" class="btn btn-sm" type="button">Salin JSON</button>
        </div>
        <pre id="rawJson" class="json-pre num">Menunggu paket pertama...</pre>
      </div>
    </section>
  </div>
</main>

<footer class="foot">
  <span>Smart Railway Crossing Transmitter &middot; Dual WiFi (AP + STA) &middot; MQTT Publisher &middot; Web OTA</span>
  <span class="num">AP: 192.168.4.1 &middot; WS: :81 &middot; MQTT: 1883</span>
</footer>

<script>
(function(){
  const MAX_PTS = 80;
  const MAX_CSV_ROWS = 600;
  const tofHist = [], vibHist = [], axHist = [], ayHist = [], azHist = [], adcHist = [], csvBuffer = [];

  let socket = null, retryTimer = null;
  let wsConnected = false, paused = false, scanning = false, uploadingOta = false;
  let packetCount = 0, lastJsonStr = '', formInitialized = false;
  let prevMag = false, prevStrongVib = false, prevNearObj = false, prevMqttOk = false;

  const $ = id => document.getElementById(id);
  $('hostIp').textContent = location.hostname || '192.168.4.1';

  function nowTimeStr(){
    return new Date().toLocaleTimeString('id-ID', {hour12:false});
  }

  function addEvent(text, badgeClass, tag){
    const list = $('eventLog');
    const empty = list.querySelector('.log-empty');
    if (empty) empty.remove();
    const li = document.createElement('li');
    li.className = 'log-item';
    li.innerHTML = '<span class="log-time num">' + nowTimeStr() + '</span><span class="badge ' + badgeClass + '">' + tag + '</span><span></span>';
    li.lastChild.textContent = text;
    list.prepend(li);
    while (list.children.length > 40) list.removeChild(list.lastChild);
  }

  function setConn(mode, text){
    $('connPill').className = 'conn-pill ' + mode;
    $('connText').textContent = text;
  }

  function formatUptime(ms){
    const s = Math.floor((ms || 0) / 1000);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    if (h > 0) return h + 'j ' + m + 'm ' + r + 's';
    if (m > 0) return m + 'm ' + r + 's';
    return r + 's';
  }

  function pushHist(arr, val){
    arr.push(val);
    if (arr.length > MAX_PTS) arr.shift();
  }

  function setSignedBar(el, gVal){
    const clamped = Math.max(-2, Math.min(2, gVal));
    el.style.transform = 'scaleX(' + (clamped / 2).toFixed(3) + ')';
  }

  function renderAddrList(el, addrs, expected){
    el.innerHTML = '';
    if (!addrs || addrs.length === 0){
      const s = document.createElement('span');
      s.className = 'badge';
      s.textContent = 'Tidak terdeteksi';
      el.appendChild(s);
      return;
    }
    addrs.forEach(a => {
      const s = document.createElement('span');
      s.className = 'badge num ' + (expected.indexOf(a) !== -1 ? 'badge-ok' : 'badge-info');
      s.textContent = a;
      el.appendChild(s);
    });
  }

  function prepCanvas(canvas, defaultH){
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 320;
    const h = canvas.clientHeight || defaultH;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)){
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return {ctx, w, h};
  }

  function drawGrid(ctx, w, h, rows){
    ctx.strokeStyle = '#1a2432';
    ctx.lineWidth = 1;
    for (let i = 1; i < rows; i++){
      const y = Math.round(h * i / rows) + 0.5;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
  }

  function drawSeries(ctx, w, h, data, minV, maxV, color, lw){
    if (data.length < 2) return;
    const span = (maxV - minV) || 1;
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < data.length; i++){
      const x = (i / (MAX_PTS - 1)) * w;
      const norm = Math.max(0, Math.min(1, (data[i] - minV) / span));
      const y = h - 7 - norm * (h - 14);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function drawCharts(){
    const tc = prepCanvas($('tofCanvas'), 138);
    drawGrid(tc.ctx, tc.w, tc.h, 4);
    let maxTof = 500;
    tofHist.forEach(v => { if (v > maxTof) maxTof = v; });
    maxTof = Math.min(2200, Math.ceil(maxTof / 100) * 100);
    tc.ctx.fillStyle = '#8b9db0'; tc.ctx.font = '10px ui-monospace,monospace';
    tc.ctx.fillText(maxTof + ' mm', 4, 11); tc.ctx.fillText('0 mm', 4, tc.h - 4);
    drawSeries(tc.ctx, tc.w, tc.h, tofHist, 0, maxTof, '#22c55e', 2);

    const ac = prepCanvas($('adxlCanvas'), 138);
    drawGrid(ac.ctx, ac.w, ac.h, 4);
    const midY = Math.round(ac.h / 2) + 0.5;
    ac.ctx.strokeStyle = '#283649';
    ac.ctx.beginPath(); ac.ctx.moveTo(0, midY); ac.ctx.lineTo(ac.w, midY); ac.ctx.stroke();
    ac.ctx.fillStyle = '#8b9db0'; ac.ctx.font = '10px ui-monospace,monospace';
    ac.ctx.fillText('+2g', 4, 11); ac.ctx.fillText('-2g', 4, ac.h - 4);
    drawSeries(ac.ctx, ac.w, ac.h, axHist, -2, 2, '#60a5fa', 1.35);
    drawSeries(ac.ctx, ac.w, ac.h, ayHist, -2, 2, '#34d399', 1.35);
    drawSeries(ac.ctx, ac.w, ac.h, azHist, -2, 2, '#a78bfa', 1.35);
    drawSeries(ac.ctx, ac.w, ac.h, vibHist, 0, 2, '#fbbf24', 2);

    const hc = prepCanvas($('adcCanvas'), 76);
    drawGrid(hc.ctx, hc.w, hc.h, 2);
    hc.ctx.fillStyle = '#8b9db0'; hc.ctx.font = '10px ui-monospace,monospace';
    hc.ctx.fillText('4095', 4, 11); hc.ctx.fillText('0', 4, hc.h - 4);
    drawSeries(hc.ctx, hc.w, hc.h, adcHist, 0, 4095, '#38bdf8', 1.8);
  }

  function renderTelemetry(d){
    if (paused) return;

    packetCount++;
    $('packets').textContent = packetCount;
    $('updated').textContent = nowTimeStr();
    $('uptime').textContent = formatUptime(d.uptime_ms);

    lastJsonStr = JSON.stringify(d, null, 2);
    $('rawJson').textContent = lastJsonStr;

    // Isi awal form WiFi & MQTT sekali saja
    if (!formInitialized && d.mqtt_broker){
      formInitialized = true;
      if (d.sta_ssid && d.sta_ssid !== 'namawifiku') $('inSsid').value = d.sta_ssid;
      $('inBroker').value = d.mqtt_broker || 'broker.emqx.io';
      $('inTopic').value = d.mqtt_topic || 'smartrailway/sensor/data';
    }

    // Status WiFi STA & MQTT
    const staOk = Boolean(d.sta_ok);
    const mqttOk = Boolean(d.mqtt_ok);
    if (staOk){
      $('staSummary').textContent = (d.sta_ssid || 'WiFi') + ' · ' + (d.sta_ip || '');
      $('staBadge').className = 'badge badge-ok num';
      $('staBadge').textContent = (d.sta_rssi || 0) + ' dBm';
    } else {
      $('staSummary').textContent = d.sta_ssid && d.sta_ssid !== 'namawifiku'
        ? ('Mencari ' + d.sta_ssid + '...')
        : 'Pilih WiFi di bawah';
      $('staBadge').className = 'badge badge-warn';
      $('staBadge').textContent = 'Belum Konek';
    }

    $('mqttSummary').textContent = (d.mqtt_broker || '-') + ' → ' + (d.mqtt_topic || '');
    $('mqttPubBadge').textContent = (d.mqtt_pub || 0) + ' TX';
    if (mqttOk){
      $('mqttBadge').className = 'badge badge-ok';
      $('mqttBadge').textContent = 'ONLINE';
      if (!prevMqttOk) addEvent('Terhubung ke MQTT Broker ' + d.mqtt_broker, 'badge-ok', 'MQTT');
    } else {
      $('mqttBadge').className = 'badge ' + (staOk ? 'badge-warn' : '');
      $('mqttBadge').textContent = staOk ? 'RECONNECT' : 'OFFLINE';
    }
    prevMqttOk = mqttOk;

    // 1. ToF VL53L0X
    const tofReady = Boolean(d.tof_ready);
    const tofValid = Boolean(d.tof_ok);
    const tofOor = Boolean(d.tof_oor);
    const dist = Number(d.distance_mm);

    $('tofErr').textContent = d.tof_err || 0;
    $('tofMin').textContent = d.tof_min > 0 ? d.tof_min : '--';
    $('tofMax').textContent = d.tof_max > 0 ? d.tof_max : '--';
    if (d.tof_bus) $('tofMeta').textContent = 'Alamat 0x29 · ' + d.tof_bus;

    const tb = $('tofBadge');
    if (!tofReady){
      tb.className = 'badge badge-err'; tb.textContent = 'OFFLINE';
      $('tofMm').textContent = '--'; $('tofCm').textContent = '(-- cm)';
      $('tofGauge').style.transform = 'scaleX(0)';
    } else if (tofOor || !tofValid || dist < 0){
      tb.className = 'badge badge-warn'; tb.textContent = 'OUT OF RANGE';
      $('tofMm').textContent = '> 2000'; $('tofCm').textContent = '(> 200 cm)';
      $('tofGauge').style.transform = 'scaleX(1)';
      $('tofGauge').style.backgroundColor = 'var(--sig-warn)';
    } else {
      tb.className = 'badge badge-ok'; tb.textContent = 'ONLINE (0x29)';
      $('tofMm').textContent = dist;
      $('tofCm').textContent = '(' + (dist / 10).toFixed(1) + ' cm)';
      $('tofGauge').style.transform = 'scaleX(' + Math.max(0, Math.min(1, dist / 2000)).toFixed(3) + ')';
      $('tofGauge').style.backgroundColor = dist < 200 ? 'var(--sig-warn)' : 'var(--sig-ok)';
      pushHist(tofHist, dist);
    }

    // 2. ADXL345
    const adxlOk = Boolean(d.adxl_ok);
    const vibG = Number(d.vib_g || 0), vibMs2 = Number(d.vib_ms2 || 0);
    const axMs = Number(d.ax || 0), ayMs = Number(d.ay || 0), azMs = Number(d.az || 0);
    const axG = Number(d.ax_g != null ? d.ax_g : axMs / 9.80665);
    const ayG = Number(d.ay_g != null ? d.ay_g : ayMs / 9.80665);
    const azG = Number(d.az_g != null ? d.az_g : azMs / 9.80665);

    if (d.adxl_bus) $('adxlMeta').textContent = 'Alamat ' + (d.adxl_addr || '0x53') + ' · ' + d.adxl_bus;

    const ab = $('adxlBadge');
    if (!adxlOk){
      ab.className = 'badge badge-err'; ab.textContent = 'OFFLINE';
      $('vibG').textContent = '--'; $('vibMs2').textContent = '(-- m/s\u00B2)';
      $('vibPeak').textContent = '--'; $('accelMag').textContent = '--';
      $('adxlPitch').textContent = '--'; $('adxlRoll').textContent = '--';
    } else {
      const addrStr = d.adxl_addr || '0x53';
      if (vibG >= 0.25){ ab.className = 'badge badge-err'; ab.textContent = 'GETARAN KUAT (' + addrStr + ')'; }
      else if (vibG >= 0.07){ ab.className = 'badge badge-warn'; ab.textContent = 'GETARAN RINGAN (' + addrStr + ')'; }
      else { ab.className = 'badge badge-ok'; ab.textContent = 'STABIL (' + addrStr + ')'; }

      $('vibG').textContent = vibG.toFixed(3);
      $('vibMs2').textContent = '(' + vibMs2.toFixed(2) + ' m/s\u00B2)';
      $('vibPeak').textContent = Number(d.peak_g || 0).toFixed(3);
      $('accelMag').textContent = Number(d.accel_magnitude || 0).toFixed(2);
      $('adxlPitch').textContent = Number(d.pitch || 0).toFixed(1);
      $('adxlRoll').textContent = Number(d.roll || 0).toFixed(1);

      $('axGVal').textContent = axG.toFixed(3); $('ayGVal').textContent = ayG.toFixed(3); $('azGVal').textContent = azG.toFixed(3);
      $('axMsVal').textContent = axMs.toFixed(2); $('ayMsVal').textContent = ayMs.toFixed(2); $('azMsVal').textContent = azMs.toFixed(2);
      setSignedBar($('axBar'), axG); setSignedBar($('ayBar'), ayG); setSignedBar($('azBar'), azG);

      pushHist(axHist, axG); pushHist(ayHist, ayG); pushHist(azHist, azG); pushHist(vibHist, vibG);
    }

    // 3. Sensor Magnet Analog
    const magDet = Boolean(d.hall_detected || d.d34_detected);
    const adc = Number(d.hall_analog_raw || 0);
    const mv = Number(d.d34_mv != null ? d.d34_mv : Math.round(adc * 3300 / 4095));
    const baseAdc = Number(d.hall_base != null ? d.hall_base : 2048);
    const deltaAdc = Number(d.hall_delta != null ? d.hall_delta : (adc - baseAdc));

    $('hallBase').textContent = baseAdc;
    $('hallDelta').textContent = (deltaAdc >= 0 ? '+' : '') + deltaAdc;
    if (d.hall_thresh) $('hallThresh').textContent = d.hall_thresh;
    $('d34Trig').textContent = d.d34_trig || 0;
    $('d34Strip').className = 'mag-strip' + (magDet ? ' active' : '');
    $('d34State').className = 'badge ' + (magDet ? 'badge-err' : '');
    $('d34State').textContent = magDet ? 'MAGNET AKTIF' : 'TIDAK ADA';

    $('d34Adc').textContent = adc;
    $('d34Mv').textContent = mv;
    $('d34Gauge').style.transform = 'scaleX(' + Math.min(1, adc / 4095).toFixed(3) + ')';
    pushHist(adcHist, adc);

    $('totalTrig').textContent = (Number(d.d34_trig || 0) + Number(d.d2_trig || 0)) + ' kejadian';
    const mb = $('magBadge');
    if (magDet){
      mb.className = 'badge badge-err'; mb.textContent = 'MAGNET TERDETEKSI';
      $('lastTrigTime').textContent = nowTimeStr();
    } else {
      mb.className = 'badge badge-ok'; mb.textContent = 'STANDBY';
    }

    const strongVib = adxlOk && vibG >= 0.25;
    const nearObj = tofReady && tofValid && dist >= 0 && dist < 200;
    if (magDet && !prevMag) addEvent('Medan magnet terdeteksi (ADC ' + adc + ', Delta ' + deltaAdc + ')', 'badge-err', 'MAGNET');
    if (strongVib && !prevStrongVib) addEvent('Getaran kuat: ' + vibG.toFixed(3) + ' g', 'badge-warn', 'GETARAN');
    if (nearObj && !prevNearObj) addEvent('Objek dekat pada ToF: ' + dist + ' mm', 'badge-warn', 'JARAK');
    prevMag = magDet; prevStrongVib = strongVib; prevNearObj = nearObj;

    // 4. Aspek Sinyal Perlintasan
    const lamp = $('sigLamp'), cb = $('crossingBadge');
    if (magDet){
      lamp.className = 'signal-lamp danger';
      $('crossingText').textContent = 'KERETA / MAGNET AKTIF';
      cb.className = 'badge badge-err'; cb.textContent = 'ASPEK MERAH';
    } else if (strongVib || nearObj){
      lamp.className = 'signal-lamp warn';
      $('crossingText').textContent = strongVib ? 'WASPADA GETARAN REL' : 'OBJEK DEKAT (<20cm)';
      cb.className = 'badge badge-warn'; cb.textContent = 'ASPEK KUNING';
    } else {
      lamp.className = 'signal-lamp';
      $('crossingText').textContent = 'JALUR AMAN';
      cb.className = 'badge badge-ok'; cb.textContent = 'ASPEK HIJAU';
    }

    if (d.i2c_norm) renderAddrList($('normAddrs'), d.i2c_norm, ['0x53', '0x1D']);
    if (d.i2c_swap) renderAddrList($('swapAddrs'), d.i2c_swap, ['0x29']);

    csvBuffer.push([d.uptime_ms || 0, tofValid ? dist : '', adxlOk ? axMs.toFixed(3) : '', adxlOk ? ayMs.toFixed(3) : '', adxlOk ? azMs.toFixed(3) : '', adxlOk ? vibG.toFixed(4) : '', magDet ? 1 : 0, adc, deltaAdc]);
    if (csvBuffer.length > MAX_CSV_ROWS) csvBuffer.shift();

    drawCharts();
  }

  function connectWebSocket(){
    if (uploadingOta) return;
    const host = location.hostname || '192.168.4.1';
    try { socket = new WebSocket('ws://' + host + ':81/'); }
    catch (e){ wsConnected = false; retryTimer = setTimeout(connectWebSocket, 2500); return; }

    socket.onopen = function(){
      wsConnected = true;
      $('errBanner').classList.remove('show');
      if (!paused) setConn('live', 'Live (WS)');
    };
    socket.onmessage = function(ev){
      try { renderTelemetry(JSON.parse(ev.data)); } catch (e){}
    };
    socket.onerror = function(){ wsConnected = false; };
    socket.onclose = function(){
      wsConnected = false;
      if (uploadingOta) return;
      if (!paused) setConn('http', 'Fallback HTTP');
      clearTimeout(retryTimer);
      retryTimer = setTimeout(connectWebSocket, 2500);
    };
  }

  async function pollHttpFallback(){
    if (wsConnected || paused || uploadingOta) return;
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 1400);
    try {
      const res = await fetch('/api/sensors', {cache:'no-store', signal:ctrl.signal});
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      $('errBanner').classList.remove('show');
      setConn('http', 'Live (HTTP)');
      renderTelemetry(data);
    } catch (e){
      $('errBanner').classList.add('show');
      setConn('err', 'Terputus');
    } finally {
      clearTimeout(tid);
    }
  }

  $('btnPause').addEventListener('click', function(){
    paused = !paused;
    $('pauseLabel').textContent = paused ? 'Lanjutkan' : 'Jeda';
    setConn(paused ? 'paused' : (wsConnected ? 'live' : 'http'), paused ? 'Dijeda' : (wsConnected ? 'Live (WS)' : 'Live (HTTP)'));
  });

  $('btnScan').addEventListener('click', async function(){
    if (scanning) return;
    scanning = true; this.disabled = true;
    try {
      const res = await fetch('/api/scan', {method:'POST'});
      const data = await res.json();
      if (data.i2c_norm) renderAddrList($('normAddrs'), data.i2c_norm, ['0x53', '0x1D']);
      if (data.i2c_swap) renderAddrList($('swapAddrs'), data.i2c_swap, ['0x29']);
      addEvent('Pemindaian ulang bus I2C selesai', 'badge-info', 'I2C');
    } catch (e){}
    finally { this.disabled = false; scanning = false; }
  });

  $('btnCal').addEventListener('click', async function(){
    this.disabled = true;
    try {
      await fetch('/api/calibrate', {method:'POST'});
      tofHist.length = 0; vibHist.length = 0; axHist.length = 0; ayHist.length = 0; azHist.length = 0; adcHist.length = 0;
      drawCharts();
      addEvent('Kalibrasi nol ADXL345 & baseline magnet analog selesai', 'badge-ok', 'KALIBRASI');
    } finally { this.disabled = false; }
  });

  $('btnCsv').addEventListener('click', function(){
    if (csvBuffer.length === 0) return;
    let csv = 'uptime_ms,distance_mm,ax_ms2,ay_ms2,az_ms2,vib_g,magnet_detected,hall_adc,hall_delta\n';
    csvBuffer.forEach(r => { csv += r.join(',') + '\n'; });
    const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'smart-railway-telemetry.csv';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  $('btnClearLog').addEventListener('click', function(){
    $('eventLog').innerHTML = '<li class="log-empty">Log dibersihkan.</li>';
  });

  $('btnCopyJson').addEventListener('click', async function(){
    if (!lastJsonStr) return;
    const btn = this;
    try {
      await navigator.clipboard.writeText(lastJsonStr);
      btn.textContent = 'Tersalin!';
      setTimeout(() => { btn.textContent = 'Salin JSON'; }, 1400);
    } catch (e){}
  });

  // Scan daftar WiFi sekitar
  $('btnWifiScan').addEventListener('click', async function(){
    const btn = this;
    const sel = $('wifiList');
    btn.disabled = true;
    btn.textContent = 'Memindai WiFi...';
    try {
      const res = await fetch('/api/wifi-scan', {cache:'no-store'});
      const list = await res.json();
      sel.innerHTML = '<option value="">-- Pilih jaringan WiFi (' + list.length + ' ditemukan) --</option>';
      list.forEach(item => {
        const opt = document.createElement('option');
        opt.value = item.ssid;
        opt.textContent = item.ssid + ' (' + item.rssi + ' dBm' + (item.open ? ', Terbuka' : '') + ')';
        sel.appendChild(opt);
      });
      sel.style.display = 'block';
    } catch (e){
      $('netMsg').textContent = 'Gagal memindai WiFi. Coba lagi.';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Cari WiFi Sekitar';
    }
  });

  $('wifiList').addEventListener('change', function(){
    if (this.value) $('inSsid').value = this.value;
  });

  $('netForm').addEventListener('submit', async function(e){
    e.preventDefault();
    const btn = $('btnSaveNet');
    const msg = $('netMsg');
    btn.disabled = true;
    msg.style.color = 'var(--sig-info-ink)';
    msg.textContent = 'Menyimpan & menyambungkan ke WiFi...';
    try {
      const params = new URLSearchParams();
      params.append('ssid', $('inSsid').value.trim());
      params.append('pass', $('inPass').value);
      params.append('broker', $('inBroker').value.trim());
      params.append('topic', $('inTopic').value.trim());
      const res = await fetch('/api/wifi-config', {
        method:'POST',
        headers:{'Content-Type':'application/x-www-form-urlencoded'},
        body:params.toString()
      });
      if (res.ok){
        msg.style.color = 'var(--sig-ok-ink)';
        msg.textContent = 'Tersimpan! ESP32 sedang menyambungkan ke WiFi & MQTT Broker...';
        $('inPass').value = '';
        addEvent('Konfigurasi WiFi & MQTT diperbarui', 'badge-info', 'WIFI');
      } else {
        throw new Error('HTTP ' + res.status);
      }
    } catch (err){
      msg.style.color = 'var(--sig-err-ink)';
      msg.textContent = 'Gagal menyimpan pengaturan.';
    } finally {
      btn.disabled = false;
    }
  });

  // Web OTA Upload
  $('otaForm').addEventListener('submit', function(e){
    e.preventDefault();
    const fileInput = $('otaFile');
    if (!fileInput.files || fileInput.files.length === 0) return;
    const file = fileInput.files[0];
    if (!file.name.toLowerCase().endsWith('.bin')){
      $('otaBadge').className = 'badge badge-err';
      $('otaBadge').textContent = 'Harus .bin';
      return;
    }

    uploadingOta = true;
    if (socket){ try { socket.close(); } catch (err){} }

    const btn = $('otaBtn'), wrap = $('otaProgWrap'), bar = $('otaBar'), statusEl = $('otaStatus'), badge = $('otaBadge');
    btn.disabled = true;
    wrap.style.display = 'flex';
    bar.style.transform = 'scaleX(0)';
    badge.className = 'badge badge-info';
    badge.textContent = 'Mengunggah...';

    const formData = new FormData();
    formData.append('update', file, file.name);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/update', true);
    xhr.upload.onprogress = function(ev){
      if (ev.lengthComputable){
        const ratio = Math.min(1, ev.loaded / ev.total);
        bar.style.transform = 'scaleX(' + ratio.toFixed(3) + ')';
        statusEl.textContent = ratio < 1
          ? ('Mengunggah firmware: ' + Math.round(ratio * 100) + '%')
          : 'Menulis ke Flash ESP32, mohon tunggu...';
      }
    };
    xhr.onload = function(){
      if (xhr.status === 200){
        bar.style.transform = 'scaleX(1)';
        bar.style.backgroundColor = 'var(--sig-ok)';
        badge.className = 'badge badge-ok'; badge.textContent = 'Berhasil';
        statusEl.style.color = 'var(--sig-ok-ink)';
        statusEl.textContent = 'Update berhasil! ESP32 restart, memuat ulang dalam 6 detik...';
        setTimeout(() => { location.href = '/'; }, 6000);
      } else {
        uploadingOta = false; btn.disabled = false;
        badge.className = 'badge badge-err'; badge.textContent = 'Gagal';
        statusEl.style.color = 'var(--sig-err-ink)';
        statusEl.textContent = 'Update gagal: ' + (xhr.responseText || ('HTTP ' + xhr.status));
        connectWebSocket();
      }
    };
    xhr.onerror = function(){
      uploadingOta = false; btn.disabled = false;
      badge.className = 'badge badge-err'; badge.textContent = 'Error';
      statusEl.style.color = 'var(--sig-err-ink)';
      statusEl.textContent = 'Koneksi terputus saat upload OTA.';
      connectWebSocket();
    };
    xhr.send(formData);
  });

  window.addEventListener('resize', drawCharts);
  drawCharts();
  connectWebSocket();
  setInterval(pollHttpFallback, 450);
})();
</script>
</body>
</html>
)rawliteral";
