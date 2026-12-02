import type { Coordinates, Place } from '../../data/places'
import { distanceMeters } from '../map/geo'

export type Point = { id: string; name: string; coordinates: Coordinates }
type Edge = { from: string; to: string; meters: number; label: string }
export type RouteResult = { points: Point[]; edges: Edge[]; distance: number }
type Stop = Point & { station: string }

export const stops: Stop[] = [
  { id: 'city-hall', name: '시청역', station: '시청', coordinates: { lat: 37.5657, lng: 126.9771 } },
  { id: 'gwanghwamun', name: '광화문역', station: '광화문', coordinates: { lat: 37.5716, lng: 126.9764 } },
  { id: 'palace-station', name: '경복궁역', station: '경복궁', coordinates: { lat: 37.5759, lng: 126.9735 } },
  { id: 'anguk', name: '안국역', station: '안국', coordinates: { lat: 37.5765, lng: 126.9854 } },
  { id: 'jongno3', name: '종로3가역', station: '종로3가', coordinates: { lat: 37.5716, lng: 126.9918 } },
  { id: 'jongno5', name: '종로5가역', station: '종로5가', coordinates: { lat: 37.5712, lng: 127.0019 } },
  { id: 'myeongdong', name: '명동역', station: '명동', coordinates: { lat: 37.5609, lng: 126.9863 } },
  { id: 'chungmuro', name: '충무로역', station: '충무로', coordinates: { lat: 37.5614, lng: 126.9941 } },
]

const links: [string, string, number, string][] = [
  ['city-hall', 'gwanghwamun', 780, '도보'],
  ['gwanghwamun', 'palace-station', 650, '도보'],
  ['gwanghwamun', 'jongno3', 1450, '지하철 5호선'],
  ['palace-station', 'anguk', 1060, '지하철 3호선'],
  ['anguk', 'jongno3', 880, '지하철 3호선'],
  ['city-hall', 'jongno3', 1790, '지하철 1호선 · 종각 경유'],
  ['jongno3', 'jongno5', 940, '지하철 1호선'],
  ['city-hall', 'myeongdong', 1210, '도보'],
  ['myeongdong', 'chungmuro', 750, '지하철 4호선'],
  ['jongno3', 'chungmuro', 1180, '지하철 3호선'],
]

export function nearestStop(point: Point) {
  return stops.find((stop) => stop.id === point.id) ?? stops.reduce((closest, candidate) => distanceMeters(point.coordinates, candidate.coordinates) <
    distanceMeters(point.coordinates, closest.coordinates) ? candidate : closest)
}

export function shortestRoute(from: string, to: string, places: Place[]): RouteResult | null {
  const points: Point[] = [...stops, ...places]
  const nodes = new Map(points.map((point) => [point.id, point]))
  if (!nodes.has(from) || !nodes.has(to) || from === to) return null

  const edges: Edge[] = links.map(([from, to, meters, label]) => ({ from, to, meters, label }))
  for (const place of places) {
    const stop = nearestStop(place)
    const meters = Math.max(10, Math.round(distanceMeters(place.coordinates, stop.coordinates) * 1.25 / 10) * 10)
    edges.push({ from: place.id, to: stop.id, meters, label: '도보 연결(예시)' })
  }
  const adjacency = new Map(points.map((point) => [point.id, [] as Edge[]]))
  for (const edge of edges) {
    adjacency.get(edge.from)?.push(edge)
    adjacency.get(edge.to)?.push({ ...edge, from: edge.to, to: edge.from })
  }

  const distance = new Map<string, number>([[from, 0]])
  const previous = new Map<string, Edge>()
  const pending = new Set(nodes.keys())
  while (pending.size) {
    let current = ''
    let minimum = Infinity
    for (const candidate of pending) {
      const cost = distance.get(candidate) ?? Infinity
      if (cost < minimum) {
        current = candidate
        minimum = cost
      }
    }
    if (!current || current === to) break
    pending.delete(current)
    for (const edge of adjacency.get(current) ?? []) {
      const cost = minimum + edge.meters
      if (cost < (distance.get(edge.to) ?? Infinity)) {
        distance.set(edge.to, cost)
        previous.set(edge.to, edge)
      }
    }
  }
  const total = distance.get(to)
  if (total === undefined) return null

  const steps: Edge[] = []
  for (let id = to; id !== from;) {
    const step = previous.get(id)
    if (!step) return null
    steps.unshift(step)
    id = step.from
  }
  const routePoints = [nodes.get(from)!, ...steps.map((step) => nodes.get(step.to)!)]
  return { points: routePoints, edges: steps, distance: total }
}
