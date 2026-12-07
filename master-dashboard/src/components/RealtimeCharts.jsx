import { useEffect, useRef } from 'react';
import {
  CategoryScale,
  Chart,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip
);

function SingleMetricChart({ title, subtitle, labels, values, borderColor, fillColor, suggestedMax, min = 0 }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return undefined;

    chartRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            data: [],
            borderColor,
            backgroundColor: fillColor,
            borderWidth: 2,
            pointRadius: 2,
            pointHoverRadius: 4,
            tension: 0.25,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#161e2a',
            titleColor: '#edf2f7',
            bodyColor: '#98aab9',
            borderColor: '#314156',
            borderWidth: 1,
          },
        },
        scales: {
          x: {
            ticks: {
              color: '#7d90a3',
              font: { size: 10, family: 'ui-monospace, monospace' },
              maxTicksLimit: 6,
            },
            grid: { color: 'rgba(33, 44, 59, 0.55)' },
          },
          y: {
            min,
            suggestedMax,
            ticks: {
              color: '#8da0b3',
              font: { size: 10, family: 'ui-monospace, monospace' },
              maxTicksLimit: 5,
            },
            grid: { color: 'rgba(33, 44, 59, 0.75)' },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [borderColor, fillColor, min, suggestedMax]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.data.labels = labels;
    chart.data.datasets[0].data = values;
    chart.update('none');
  }, [labels, values]);

  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-[#212c3b] bg-[#111720] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.34)]">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-bold text-[#edf2f7]">{title}</h3>
        <span className="text-[11px] text-[#98aab9]">{subtitle}</span>
      </div>
      <div className="h-44 w-full rounded-md border border-[#212c3b] bg-[#0c1118] p-2">
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}

export default function RealtimeCharts({ history }) {
  const labels = history.map((item) => item.timeLabel);
  const tofValues = history.map((item) => item.distanceMm);
  const vibValues = history.map((item) => item.vibG);
  const adcValues = history.map((item) => item.hallAdc);

  return (
    <section
      aria-label="Grafik Garis Real-time 30 Sampel Terakhir"
      className="grid grid-cols-1 gap-4 lg:grid-cols-3"
    >
      <SingleMetricChart
        title="Grafik Jarak ToF (mm)"
        subtitle="30 sampel terakhir"
        labels={labels}
        values={tofValues}
        borderColor="#22c55e"
        fillColor="rgba(34, 197, 94, 0.12)"
        min={0}
        suggestedMax={1000}
      />

      <SingleMetricChart
        title="Grafik Getaran ADXL345 (g)"
        subtitle="Ambang tutup >= 0.25 g"
        labels={labels}
        values={vibValues}
        borderColor="#f59e0b"
        fillColor="rgba(245, 158, 11, 0.14)"
        min={0}
        suggestedMax={0.6}
      />

      <SingleMetricChart
        title="Grafik ADC Magnet Hall"
        subtitle="Rentang 12-bit (0–4095)"
        labels={labels}
        values={adcValues}
        borderColor="#38bdf8"
        fillColor="rgba(56, 189, 248, 0.12)"
        min={0}
        suggestedMax={4095}
      />
    </section>
  );
}
