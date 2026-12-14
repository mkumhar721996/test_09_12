import { useEffect, useRef } from 'react'
import { Chart, LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler } from 'chart.js'
import { series, type Stock } from '../marketData'

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler)

type Props = { stock: Stock; range: string; points: number }

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

export default function PriceChart({ stock, range, points }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvas.current) return
    const vals = series(stock, points)
    const chart = new Chart(canvas.current, {
      type: 'line',
      data: {
        labels: vals.map((_, i) => i + 1),
        datasets: [
          {
            label: `${stock.sym} price`,
            data: vals,
            borderColor: css('--color-viz-1'),
            backgroundColor: css('--color-viz-1'),
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.25,
          },
        ],
      },
      options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { display: false },
          y: { ticks: { color: css('--color-fg-muted') }, grid: { color: css('--color-border') } },
        },
      },
    })
    return () => chart.destroy()
  }, [stock, points])

  return (
    <div className="chart-box">
      <canvas
        ref={canvas}
        role="img"
        aria-label={`${stock.sym} price, ${range} range, ${points} data points`}
      />
    </div>
  )
}
