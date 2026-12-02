import { useId } from 'react'
import type { Coordinates } from '../../data/places'

type Project = (coordinate: Coordinates) => { x: number; y: number }

const river: Coordinates[] = [
  { lat: 37.525, lng: 126.87 }, { lat: 37.537, lng: 126.91 }, { lat: 37.525, lng: 126.944 },
  { lat: 37.518, lng: 126.981 }, { lat: 37.537, lng: 127.015 }, { lat: 37.532, lng: 127.058 },
  { lat: 37.519, lng: 127.081 }, { lat: 37.544, lng: 127.118 }, { lat: 37.566, lng: 127.161 },
]

const areas = [
  { name: '서울 도심', lat: 37.555, lng: 126.971 },
  { name: '종로', lat: 37.577, lng: 127.007 },
  { name: '남산', lat: 37.543, lng: 126.994 },
]

export function MapSketch({ project, zoom, width, height }: { project: Project; zoom: number; width: number; height: number }) {
  const grid = useId()
  const riverPath = river.map(project).map(({ x, y }) => `${x},${y}`).join(' ')
  const namsan = project({ lat: 37.5504, lng: 126.992 })
  const parks = Math.max(10, 55 * 2 ** (zoom - 13))
  return <g aria-hidden="true">
    <defs><pattern id={grid} width="73" height="63" patternUnits="userSpaceOnUse" patternTransform="rotate(-13)">
      <rect width="73" height="63" fill="#edf1e9" />
      <rect x="5" y="5" width="63" height="53" rx="8" fill="#e6ebe1" />
      <path d="M0 0H73V63" fill="none" stroke="#f8faf5" strokeWidth="5" />
    </pattern></defs>
    <rect width={width} height={height} fill={'url(#' + grid + ')'} />
    <ellipse cx={namsan.x} cy={namsan.y} rx={parks} ry={parks * .55} fill="#cddfc9" />
    <polyline points={riverPath} fill="none" stroke="#b9d7dc" strokeWidth={Math.max(5, 19 * 2 ** (zoom - 13))} strokeLinejoin="round" />
    {areas.map(({ name, ...coordinate }) => {
      const { x, y } = project(coordinate)
      return <text key={name} x={x} y={y} textAnchor="middle" fill="#4d6357" fontSize="12" fontWeight="650">{name}</text>
    })}
  </g>
}
