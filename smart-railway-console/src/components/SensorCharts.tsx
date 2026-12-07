import { useEffect, useRef } from 'react';
import {
  CategoryScale,
  Chart,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import type { ChartSample } from '../lib/store';

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip
);

interface FixedLineChartProps {
  title: string;
  yLabel: string;
  labels: string[];
  values: (number | null)[];
  color: string;
  yMin: number;
  yMax: number;
}

function FixedLineChart({
  title,
  yLabel,
  labels,
  values,
  color,
  yMin,
  yMax,
}: FixedLineChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<'line', (number | null)[], string> | null>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    chartRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            data: [],
            borderColor: color,
            borderWidth: 2,
            pointRadius: 1.5,
            tension: 0.2,
            fill: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { display: false } },
        scales: {
          x: {
            ticks: {
              color: '#88908B',
              font: { size: 10, family: 'IBM Plex Mono, monospace' },
              maxTicksLimit: 6,
            },
            grid: { color: 'rgba(136, 144, 139, 0.16)' },
          },
          y: {
            min: yMin,
            max: yMax,
            title: {
              display: true,
              text: yLabel,
              color: '#88908B',
              font: { size: 10, family: 'IBM Plex Mono, monospace' },
            },
            ticks: {
              color: '#88908B',
              font: { size: 10, family: 'IBM Plex Mono, monospace' },
              maxTicksLimit: 5,
            },
            grid: { color: 'rgba(136, 144, 139, 0.2)' },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [color, yLabel, yMin, yMax]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.data.labels = labels;
    chart.data.datasets[0].data = values;
    chart.update('none');
  }, [labels, values]);

  return (
    <div className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-3.5">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h3 className="text-xs font-semibold text-[var(--ink)]">{title}</h3>
        <span className="font-mono text-[11px] text-[var(--muted)]">60 sampel</span>
      </div>
      <div className="h-40 w-full rounded-[4px] border border-[var(--border)] bg-[var(--bg)] p-1.5">
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}

export default function SensorCharts({ history }: { history: ChartSample[] }) {
  const labels = history.map((h) => h.timeLabel);

  return (
    <section
      aria-label="Grafik Garis 60 Sampel Terakhir"
      className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4"
    >
      <FixedLineChart
        title="Jarak ToF TX (VL53L0X)"
        yLabel="mm"
        labels={labels}
        values={history.map((h) => h.distanceMm)}
        color="#2F6B4F"
        yMin={0}
        yMax={2000}
      />
      <FixedLineChart
        title="Jarak ToF RX (D21/D22)"
        yLabel="mm"
        labels={labels}
        values={history.map((h) => h.rxDistanceMm)}
        color="#C0392B"
        yMin={0}
        yMax={2000}
      />
      <FixedLineChart
        title="Getaran Rel ADXL345"
        yLabel="g"
        labels={labels}
        values={history.map((h) => h.vibG)}
        color="#B7791F"
        yMin={0}
        yMax={1.0}
      />
      <FixedLineChart
        title="ADC Magnet Hall"
        yLabel="ADC"
        labels={labels}
        values={history.map((h) => h.hallAdc)}
        color="#6E8CA0"
        yMin={0}
        yMax={4095}
      />
    </section>
  );
}
