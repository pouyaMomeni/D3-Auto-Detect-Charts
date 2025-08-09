export type SingleTuple = [number, number | null]
export type MultiTuple = [number, (number | null)[]]

export type ChartData =
  | { title: string; data: SingleTuple[] }
  | { title: string; data: MultiTuple[] }
