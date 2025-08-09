import type { MultiTuple, SingleTuple } from '../../types/types'
import { LineChart } from './LineChart'

export function ChartCard({
  title,
  data,
  multi
}: {
  title: string
  data: (SingleTuple | MultiTuple)[]
  multi: boolean
}) {
  return (
    <div className="card">
      <div className="card-header">
        <h2>{title}</h2>
        <span className="badge">{multi ? 'Multi-series' : 'Single-series'}</span>
      </div>
      <LineChart data={data} multi={multi} />
    </div>
  )
}
