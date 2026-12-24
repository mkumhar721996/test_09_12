import { useEffect, useRef } from 'react'
import { Chart, LineController, LineElement, PointElement, LinearScale, CategoryScale } from 'chart.js'
import type { SipPlan } from '../marketData'

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale)

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

export default function SipChart({ plan }: { plan: SipPlan }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvas.current) return
    const chart = new Chart(canvas.current, {
      type: 'line',
      data: {
        labels: plan.invested.map((_, i) => `M${i + 1}`),
        datasets: [
          {
            label: 'Value',
            data: plan.value,
            borderColor: css('--color-viz-1'),
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.3,
          },
          {
            label: 'Invested',
            data: plan.invested,
            borderColor: css('--color-viz-3'),
            borderWidth: 2,
            borderDash: [6, 4],
            pointRadius: 0,
            tension: 0,
          },
        ],
      },
      options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: css('--color-fg-muted') } } },
        scales: {
          x: { ticks: { color: css('--color-fg-muted') }, grid: { display: false } },
          y: { ticks: { color: css('--color-fg-muted') }, grid: { color: css('--color-border') } },
        },
      },
    })
    return () => chart.destroy()
  }, [plan])

  return (
    <div className="chart-box">
      <canvas ref={canvas} role="img" aria-label="Line chart of SIP value against amount invested" />
    </div>
  )
}
