// src/components/LineChart.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import type { MultiTuple, SingleTuple } from '../../types/types'
import { getSeriesCount, isMultiSeries } from '../../utils/detect'


type Props = {
  data: (SingleTuple | MultiTuple)[]
  multi: boolean
}

function numericValues(data: (SingleTuple | MultiTuple)[], seriesIdx?: number) {
  if (!isMultiSeries(data))
    return (data as SingleTuple[]).map(([, v]) => v).filter(v => v != null) as number[]
  const arr = data as MultiTuple[]
  if (seriesIdx == null)
    return arr.flatMap(([, vs]) => (vs ?? []).filter(v => v != null)) as number[]
  return arr.map(([, vs]) => (vs?.[seriesIdx] ?? null)).filter(v => v != null) as number[]
}

export const LineChart: React.FC<Props> = ({ data, multi }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 640, h: 360 })

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(entries => {
      for (const e of entries) {
        const cr = e.contentRect
        setSize({ w: cr.width, h: Math.max(260, cr.width * 0.56) })
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const seriesCount = useMemo(() => getSeriesCount(data), [data])

  const xVals = useMemo(() => data.map(d => d[0]), [data])
  const xDomain = d3.extent(xVals) as [number, number]

  const yDomain = useMemo(() => {
    const vals = numericValues(data)
    let min = d3.min(vals) ?? 0
    let max = d3.max(vals) ?? 1

    if (min === max) {
      min -= min * 0.05
      max += max * 0.05
    }

    const pad = (max - min) * 0.1 || 1
    return [min - pad, max + pad] as [number, number]
  }, [data])


  const color = useMemo(
    () => d3.scaleOrdinal(d3.schemeTableau10).domain(d3.range(seriesCount).map(String)),
    [seriesCount]
  )

  const [tooltip, setTooltip] = useState<{ x: number; y: number; label: string } | null>(null)

  useEffect(() => {
    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    const margin = { top: 24, right: 24, bottom: 36, left: 48 }
    const innerW = size.w - margin.left - margin.right
    const innerH = size.h - margin.top - margin.bottom

    const g = svg
      .attr('viewBox', `0 0 ${size.w} ${size.h}`)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)

    const x = d3.scaleLinear().domain(xDomain).range([0, innerW])
    const y = d3.scaleLinear().domain(yDomain).nice().range([innerH, 0])

    g.append('g')
      .attr('transform', `translate(0,${innerH})`)
      .call(d3.axisBottom(x).ticks(6).tickSizeOuter(0))

    g.append('g').call(d3.axisLeft(y).ticks(6).tickSizeOuter(0))

    const line = d3
      .line<[number, number]>()
      .defined(d => d[1] != null)
      .x(d => x(d[0]))
      .y(d => y(d[1]!))

    if (!multi) {
      const series = (data as SingleTuple[]).map(d => [d[0], d[1]] as [number, number | null])
      g.append('path')
        .datum(series)
        .attr('fill', 'none')
        .attr('stroke', '#1f77b4')
        .attr('stroke-width', 2)
        .attr('d', line as any)
    } else {
      const count = seriesCount
      for (let s = 0; s < count; s++) {
        const series = (data as MultiTuple[]).map(d => [d[0], d[1][s] ?? null] as [number, number | null])
        g.append('path')
          .datum(series)
          .attr('fill', 'none')
          .attr('stroke', color(String(s)) as string)
          .attr('stroke-width', 2)
          .attr('d', line as any)
      }

      const legend = g.append('g').attr('transform', `translate(0,-8)`)
      const items = legend
        .selectAll('g.legend-item')
        .data(d3.range(seriesCount))
        .enter()
        .append('g')
        .attr('class', 'legend-item')
        .attr('transform', (_, i) => `translate(${i * 100},0)`)

      items
        .append('rect')
        .attr('width', 12)
        .attr('height', 12)
        .attr('rx', 2)
        .attr('ry', 2)
        .attr('fill', d => color(String(d)) as string)

      items
        .append('text')
        .attr('x', 16)
        .attr('y', 10)
        .attr('font-size', 12)
        .attr('fill', '#fffffdff') // text color
        .attr('font-weight', 'bold') // make it bold
        .attr('font-family', 'sans-serif') // optional
        .text(d => `Series ${d + 1}`)
    }

    const overlay = g
      .append('rect')
      .attr('width', innerW)
      .attr('height', innerH)
      .attr('fill', 'transparent')

    const guide = g
      .append('line')
      .attr('class', 'hover-line')
      .attr('y1', 0)
      .attr('y2', innerH)
      .attr('stroke', '#888')
      .attr('stroke-dasharray', '4 4')
      .style('opacity', 0)

    overlay
      .on('mousemove', function (event) {
        const [px] = d3.pointer(event, this as Element)
        const xVal = x.invert(px)
        const i = d3.bisector((d: [number, any]) => d[0]).center(data as any, xVal)
        const d = data[i]
        if (!d) return
        guide.attr('x1', x(d[0])).attr('x2', x(d[0])).style('opacity', 1)

        const label = !multi
          ? `x=${d[0]}, y=${(d as SingleTuple)[1] ?? '—'}`
          : Array.from({ length: seriesCount }, (_, s) => (d as MultiTuple)[1][s] ?? '—')
            .map((v, s) => `S${s + 1}:${v}`)
            .join('  ')

        setTooltip({ x: margin.left + x(d[0]), y: margin.top + 12, label })
      })
      .on('mouseleave', () => {
        guide.style('opacity', 0)
        setTooltip(null)
      })
  }, [data, multi, seriesCount, size, xDomain, yDomain, color])

  return (
    <div ref={containerRef} className="chart">
      <svg ref={svgRef} />
      {tooltip && (
        <div
          className="tooltip"
          style={{ left: tooltip.x + 8, top: tooltip.y }}
        >
          {tooltip.label}
        </div>
      )}
    </div>
  )
}
