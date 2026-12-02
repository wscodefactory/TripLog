import { useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { seoul } from '../../data/places'
import type { Coordinates } from '../../data/places'
import { fromWorld, worldPoint } from './geo'
import { MapSketch } from './MapSketch'
import './Map.css'

export type MapMarker = { id: string; name: string; coordinates: Coordinates; label?: number | string; kind?: 'selected' | 'visit' }

type Props = {
  markers: MapMarker[]
  line?: Coordinates[]
  center?: Coordinates
  initialZoom?: number
  onMarker?: (id: string) => void
  onPick?: (coordinates: Coordinates) => void
}

const width = 736
const height = 475
const tileSize = 256

export function SeoulMap({ markers, line = [], center = seoul.center, initialZoom = 13, onMarker, onPick }: Props) {
  const [zoom, setZoom] = useState(initialZoom)
  const [tileStatus, setTileStatus] = useState<Record<string, 'loaded' | 'failed'>>({})
  const canvas = useRef<SVGSVGElement>(null)
  const midpoint = worldPoint(center, zoom)
  const left = midpoint.x - width / 2
  const top = midpoint.y - height / 2
  const tiles = []
  for (let x = Math.floor(left / tileSize); x < Math.ceil((left + width) / tileSize); x += 1) {
    for (let y = Math.floor(top / tileSize); y < Math.ceil((top + height) / tileSize); y += 1) {
      tiles.push({ id: `${zoom}/${x}/${y}`, left: x * tileSize - left, top: y * tileSize - top })
    }
  }
  const project = (coordinates: Coordinates) => {
    const { x, y } = worldPoint(coordinates, zoom)
    return { x: x - left, y: y - top }
  }
  const projectedLine = line.map(project).map(({ x, y }) => `${x},${y}`).join(' ')
  const hasMap = tiles.some((tile) => tileStatus[tile.id] === 'loaded')
  const unavailable = tiles.every((tile) => tileStatus[tile.id] === 'failed')
  return <div className="seoul-map">
    <svg ref={canvas} viewBox={`0 0 ${width} ${height}`} className={onPick ? 'map-viewport map-pick' : 'map-viewport'}
      role={onMarker ? 'group' : 'img'} aria-label="서울 지도" onClick={(event) => {
        if (!onPick || !canvas.current) return
        const matrix = canvas.current.getScreenCTM()
        if (!matrix) return
        const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
        onPick(fromWorld(left + point.x, top + point.y, zoom))
      }}>
      <MapSketch project={project} zoom={zoom} width={width} height={height} />
      {tiles.map((tile) => <image key={tile.id} x={tile.left} y={tile.top}
        width={tileSize} height={tileSize} opacity={tileStatus[tile.id] === 'loaded' ? 1 : 0}
        href={`https://tile.openstreetmap.org/${tile.id}.png`}
        onLoad={() => setTileStatus((previous) => ({ ...previous, [tile.id]: 'loaded' }))}
        onError={() => setTileStatus((previous) => ({ ...previous, [tile.id]: 'failed' }))} />)}
      {line.length > 1 && <>
        <polyline points={projectedLine} fill="none" stroke="white" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={projectedLine} fill="none" stroke="#24775f" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
      </>}
      {markers.map(({ id, name, coordinates, label, kind }) => {
        const { x, y } = project(coordinates)
        if (x < 0 || y < 0 || x > width || y > height) return null
        return <g key={id} transform={`translate(${x},${y})`} className={`map-marker ${kind ?? ''}`}
          role={onMarker ? 'button' : undefined} tabIndex={onMarker ? 0 : undefined} aria-label={name}
          onClick={onMarker ? (event) => { event.stopPropagation(); onMarker(id) } : undefined}
          onKeyDown={onMarker ? (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            onMarker(id)
          } : undefined}>
          <title>{name}</title>
          <circle r={label ? 14 : 10} strokeWidth={2.5} />
          {label ? <text y="4" textAnchor="middle">{label}</text> : <circle r={3} className="marker-dot" />}
        </g>
      })}
    </svg>
    <div className="map-zoom">
      <button className="icon-button" type="button" aria-label="지도 확대" disabled={zoom === 16} onClick={() => setZoom(zoom + 1)}><Plus size={18} /></button>
      <button className="icon-button" type="button" aria-label="지도 축소" disabled={zoom === 10} onClick={() => setZoom(zoom - 1)}><Minus size={18} /></button>
    </div>
    {!hasMap && <span className="map-loading">{unavailable ? '배경 지도 연결이 끊겨 간이 지도를 표시해요.' : '지도 배경을 불러오는 중이에요.'}</span>}
    <a className="map-attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
  </div>
}
