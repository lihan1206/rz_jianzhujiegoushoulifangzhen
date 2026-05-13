import React, { useEffect, useRef } from 'react'
import type { Load, StructureData } from '../api'

interface StructureCanvasProps {
  structureData: StructureData
  loads: Load[]
}

const SVG_HEIGHT = 190
const MARGIN = { left: 56, right: 56, top: 30, bottom: 30 }

const StructureCanvas: React.FC<StructureCanvasProps> = ({ structureData, loads }) => {
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return

    const parentWidth = svg.parentElement?.clientWidth ?? 480
    const width = Math.max(parentWidth - 8, 320)
    const length = structureData.length || 1
    const innerWidth = width - MARGIN.left - MARGIN.right
    const beamY = 84
    const isCantilever = structureData.support_type === 'cantilever'

    svg.setAttribute('width', String(width))
    svg.setAttribute('height', String(SVG_HEIGHT))
    svg.setAttribute('viewBox', `0 0 ${width} ${SVG_HEIGHT}`)
    svg.innerHTML = ''

    const ns = 'http://www.w3.org/2000/svg'
    const create = (tag: string, attrs: Record<string, string | number> = {}) => {
      const element = document.createElementNS(ns, tag)
      Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, String(value)))
      return element
    }

    const toX = (position: number) => MARGIN.left + (position / length) * innerWidth

    svg.appendChild(
      create('rect', {
        x: MARGIN.left,
        y: beamY - 7,
        width: innerWidth,
        height: 14,
        rx: 4,
        fill: '#15324d',
        stroke: '#2e6d99',
        'stroke-width': 1.5,
      })
    )

    const drawSupport = (x: number, fixed: boolean) => {
      if (fixed) {
        svg.appendChild(
          create('rect', {
            x: x - 12,
            y: beamY - 24,
            width: 12,
            height: 48,
            fill: '#15324d',
            stroke: '#168aad',
            'stroke-width': 1.5,
            rx: 2,
          })
        )
        for (let offset = -18; offset <= 18; offset += 8) {
          svg.appendChild(
            create('line', {
              x1: x - 22,
              y1: beamY + offset,
              x2: x - 12,
              y2: beamY + offset - 8,
              stroke: '#168aad',
              'stroke-width': 1,
            })
          )
        }
        return
      }

      svg.appendChild(
        create('polygon', {
          points: `${x},${beamY + 6} ${x - 14},${beamY + 28} ${x + 14},${beamY + 28}`,
          fill: '#15324d',
          stroke: '#2e6d99',
          'stroke-width': 1.5,
        })
      )
      svg.appendChild(
        create('line', {
          x1: x - 18,
          x2: x + 18,
          y1: beamY + 30,
          y2: beamY + 30,
          stroke: '#2e6d99',
          'stroke-width': 2,
        })
      )
    }

    if (isCantilever) {
      drawSupport(MARGIN.left, true)
    } else {
      drawSupport(MARGIN.left, false)
      drawSupport(MARGIN.left + innerWidth, false)
    }

    loads.forEach((load) => {
      if (load.type === 'concentrated') {
        const x = toX(load.position ?? 0)
        const arrowTop = beamY - 46
        svg.appendChild(
          create('line', {
            x1: x,
            x2: x,
            y1: arrowTop,
            y2: beamY - 7,
            stroke: '#d97706',
            'stroke-width': 2.5,
          })
        )
        svg.appendChild(
          create('polygon', {
            points: `${x},${beamY - 7} ${x - 6},${beamY - 18} ${x + 6},${beamY - 18}`,
            fill: '#d97706',
          })
        )
        const label = create('text', {
          x: x + 8,
          y: arrowTop - 2,
          fill: '#d97706',
          'font-size': 11,
          'font-weight': 600,
        })
        label.textContent = load.label || `${load.magnitude} kN`
        svg.appendChild(label)
        return
      }

      const startX = toX(load.start ?? 0)
      const endX = toX(load.end ?? length)
      const topY = beamY - 38
      svg.appendChild(
        create('line', {
          x1: startX,
          x2: endX,
          y1: topY,
          y2: topY,
          stroke: '#0f766e',
          'stroke-width': 2,
        })
      )

      const count = Math.max(3, Math.round((endX - startX) / 24))
      for (let index = 0; index <= count; index += 1) {
        const x = startX + ((endX - startX) * index) / count
        svg.appendChild(
          create('line', {
            x1: x,
            x2: x,
            y1: topY,
            y2: beamY - 7,
            stroke: '#0f766e',
            'stroke-width': 1.5,
          })
        )
        svg.appendChild(
          create('polygon', {
            points: `${x},${beamY - 7} ${x - 4},${beamY - 15} ${x + 4},${beamY - 15}`,
            fill: '#0f766e',
          })
        )
      }
      const label = create('text', {
        x: (startX + endX) / 2,
        y: topY - 5,
        fill: '#0f766e',
        'font-size': 11,
        'font-weight': 600,
        'text-anchor': 'middle',
      })
      label.textContent = load.label || `${load.intensity} kN/m`
      svg.appendChild(label)
    })

    const dimensionLineY = beamY + 40
    svg.appendChild(
      create('line', {
        x1: MARGIN.left,
        x2: MARGIN.left + innerWidth,
        y1: dimensionLineY,
        y2: dimensionLineY,
        stroke: '#94a3b8',
        'stroke-width': 1,
        'stroke-dasharray': '4 4',
      })
    )
    svg.appendChild(
      create('line', {
        x1: MARGIN.left,
        x2: MARGIN.left,
        y1: beamY + 7,
        y2: dimensionLineY,
        stroke: '#94a3b8',
        'stroke-width': 1,
      })
    )
    svg.appendChild(
      create('line', {
        x1: MARGIN.left + innerWidth,
        x2: MARGIN.left + innerWidth,
        y1: beamY + 7,
        y2: dimensionLineY,
        stroke: '#94a3b8',
        'stroke-width': 1,
      })
    )
    const dimensionLabel = create('text', {
      x: MARGIN.left + innerWidth / 2,
      y: dimensionLineY + 16,
      fill: '#64748b',
      'font-size': 11,
      'text-anchor': 'middle',
    })
    dimensionLabel.textContent = `L = ${length} m`
    svg.appendChild(dimensionLabel)

    const leftLabel = create('text', {
      x: MARGIN.left,
      y: beamY - 16,
      fill: '#64748b',
      'font-size': 10,
      'text-anchor': 'middle',
    })
    leftLabel.textContent = isCantilever ? '固定端' : 'A'
    svg.appendChild(leftLabel)

    const rightLabel = create('text', {
      x: MARGIN.left + innerWidth,
      y: beamY - 16,
      fill: '#64748b',
      'font-size': 10,
      'text-anchor': 'middle',
    })
    rightLabel.textContent = isCantilever ? '自由端' : 'B'
    svg.appendChild(rightLabel)
  }, [structureData, loads])

  return (
    <div className="structure-canvas-wrapper">
      <svg ref={svgRef} />
    </div>
  )
}

export default StructureCanvas
