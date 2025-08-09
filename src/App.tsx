import charts from '../data.json'
import type { ChartData } from './types/types'
import { ChartCard } from './components/chart/ChartCard'
import { isMultiSeries } from './utils/detect'

export default function App() {
  const items = charts as ChartData[]

  return (
    <div className="page">
      <h1>D3 Auto‑Detect Charts (Pouya Momeni)</h1>
      <div className="grid">
        {items.map((c, idx) => (
          <ChartCard
            key={idx}
            title={c.title}
            data={c.data}
            multi={isMultiSeries(c.data)}
          />
        ))}
      </div>
    </div>
  )
}
