import React, { useEffect, useRef } from 'react'
import * as d3 from 'd3'
import type { DiagramPoint } from '../api'

interface ForceChartProps {
  points: DiagramPoint[]
  type: 'shear' | 'moment' | 'deflection'
  height?: number
}

const chartConfig = {
  shear: {
    key: 'shear' as const,
    label: '剪力图',
    unit: 'kN',
    color: '#2563eb',
    fill: 'rgba(37,99,235,0.12)',
  },
  moment: {
    key: 'moment' as const,
    label: '弯矩图',
    unit: 'kN·m',
    color: '#0f766e',
    fill: 'rgba(15,118,110,0.12)',
  },
  deflection: {
    key: 'deflection' as const,
    label: '变形图',
    unit: 'mm',
    color: '#d97706',
    fill: 'rgba(217,119,6,0.12)',
  },
}

const ForceChart: React.FC<ForceChartProps> = ({ points, type, height = 160 }) => {
  const svgRef = useRef<SVGSVGElement>(null)
  const config = chartConfig[type]

  useEffect(() => {
    const svgEl = svgRef.current
    if (!svgEl || points.length === 0) return

    const containerWidth = svgEl.parentElement?.clientWidth ?? 420
    const width = Math.max(containerWidth - 8, 320)
    const margin = { top: 18, right: 14, bottom: 26, left: 50 }
    const innerWidth = width - margin.left - margin.right
    const innerHeight = height - margin.top - margin.bottom

    const svg = d3.select(svgEl)
    svg.selectAll('*').remove()
    svg.attr('width', width).attr('height', height)

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`)

    const xExtent = d3.extent(points, (point) => point.x) as [number, number]
    const xScale = d3.scaleLinear().domain(xExtent).range([0, innerWidth])

    const values = points.map((point) => point[config.key] as number)
    const minValue = Math.min(0, d3.min(values) ?? 0)
    const maxValue = Math.max(0, d3.max(values) ?? 0)
    const padding = (maxValue - minValue || 1) * 0.15

    const yScale = d3
      .scaleLinear()
      .domain([minValue - padding, maxValue + padding])
      .range([innerHeight, 0])

    g.append('g')
      .call(
        d3
          .axisLeft(yScale)
          .ticks(4)
          .tickSize(-innerWidth)
          .tickFormat(() => '')
      )
      .call((selection) => {
        selection.select('.domain').remove()
        selection.selectAll('line').attr('stroke', 'rgba(100,116,139,0.18)').attr('stroke-dasharray', '4,4')
      })

    g.append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', yScale(0))
      .attr('y2', yScale(0))
      .attr('stroke', 'rgba(100,116,139,0.42)')
      .attr('stroke-width', 1)

    const area = d3
      .area<DiagramPoint>()
      .x((point) => xScale(point.x))
      .y0(yScale(0))
      .y1((point) => yScale(point[config.key] as number))
      .curve(d3.curveMonotoneX)

    const line = d3
      .line<DiagramPoint>()
      .x((point) => xScale(point.x))
      .y((point) => yScale(point[config.key] as number))
      .curve(d3.curveMonotoneX)

    g.append('path').datum(points).attr('fill', config.fill).attr('d', area)

    const path = g
      .append('path')
      .datum(points)
      .attr('fill', 'none')
      .attr('stroke', config.color)
      .attr('stroke-width', 2.5)
      .attr('d', line)

    const totalLength = (path.node() as SVGPathElement).getTotalLength()
    path
      .attr('stroke-dasharray', `${totalLength} ${totalLength}`)
      .attr('stroke-dashoffset', totalLength)
      .transition()
      .duration(750)
      .ease(d3.easeCubicOut)
      .attr('stroke-dashoffset', 0)

    g.append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale).ticks(6).tickFormat((value) => `${value}m`))
      .call((selection) => {
        selection.select('.domain').attr('stroke', 'rgba(100,116,139,0.38)')
        selection.selectAll('text').attr('fill', '#64748b').attr('font-size', 10)
        selection.selectAll('line').attr('stroke', 'rgba(100,116,139,0.16)')
      })

    g.append('g')
      .call(d3.axisLeft(yScale).ticks(4).tickFormat((value) => `${value}`))
      .call((selection) => {
        selection.select('.domain').attr('stroke', 'rgba(100,116,139,0.38)')
        selection.selectAll('text').attr('fill', '#64748b').attr('font-size', 10)
        selection.selectAll('line').attr('stroke', 'rgba(100,116,139,0.16)')
      })

    const overlay = svg.append('g').style('display', 'none')
    const pointerLine = overlay
      .append('line')
      .attr('y1', margin.top)
      .attr('y2', margin.top + innerHeight)
      .attr('stroke', 'rgba(15,23,42,0.35)')
      .attr('stroke-dasharray', '4 3')

    const pointCircle = overlay
      .append('circle')
      .attr('r', 4)
      .attr('fill', config.color)
      .attr('stroke', '#fff')
      .attr('stroke-width', 1.5)

    const tooltipWidth = 108
    const tooltipHeight = 38
    const tooltip = overlay
      .append('g')
      .attr('transform', 'translate(0,0)')

    tooltip
      .append('rect')
      .attr('width', tooltipWidth)
      .attr('height', tooltipHeight)
      .attr('rx', 8)
      .attr('fill', '#ffffff')
      .attr('stroke', 'rgba(148,163,184,0.35)')

    const tooltipTitle = tooltip
      .append('text')
      .attr('x', 8)
      .attr('y', 14)
      .attr('font-size', 10)
      .attr('fill', '#64748b')

    const tooltipValue = tooltip
      .append('text')
      .attr('x', 8)
      .attr('y', 29)
      .attr('font-size', 12)
      .attr('font-weight', 600)
      .attr('fill', '#0f172a')

    svg
      .append('rect')
      .attr('width', width)
      .attr('height', height)
      .attr('fill', 'transparent')
      .on('mousemove', (event) => {
        const [pointerX] = d3.pointer(event)
        const chartX = pointerX - margin.left
        if (chartX < 0 || chartX > innerWidth) return

        const xValue = xScale.invert(chartX)
        const index = d3.bisector((point: DiagramPoint) => point.x).left(points, xValue)
        const point = points[Math.min(Math.max(index, 0), points.length - 1)]
        if (!point) return

        const value = Number(point[config.key]).toFixed(3)
        const cx = xScale(point.x)
        const cy = yScale(point[config.key] as number)

        overlay.style('display', null)
        pointerLine.attr('x1', cx).attr('x2', cx)
        pointCircle.attr('cx', cx).attr('cy', cy)

        const tooltipX = cx + 12 > innerWidth - tooltipWidth ? cx - tooltipWidth - 12 : cx + 12
        const tooltipY = cy - tooltipHeight - 8 < 0 ? cy + 12 : cy - tooltipHeight - 8
        tooltip.attr('transform', `translate(${tooltipX},${tooltipY})`)
        tooltipTitle.text(`${config.label} · x = ${point.x.toFixed(2)} m`)
        tooltipValue.text(`${value} ${config.unit}`)
      })
      .on('mouseleave', () => {
        overlay.style('display', 'none')
      })
  }, [points, type, height, config.key, config.color, config.fill, config.label, config.unit])

  return (
    <div className="chart-wrapper">
      <svg ref={svgRef} />
    </div>
  )
}

export default ForceChart
