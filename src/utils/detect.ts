import type { MultiTuple, SingleTuple } from "../types/types"

export function isMultiSeries(
  data: (SingleTuple | MultiTuple)[]
): data is MultiTuple[] {
  return data.some(d => Array.isArray(d[1]))
}

export function getSeriesCount(data: (SingleTuple | MultiTuple)[]): number {
  if (!isMultiSeries(data)) return 1
  return data.reduce((m, d) => {
    const arr = d[1] as (number | null)[]
    return Math.max(m, arr.length)
  }, 0)
}
