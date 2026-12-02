import type { Point, RouteResult } from './routeGraph'

export type Arrival = { line: string; direction: string; message: string }
type LiveTransit = { arrivals: Arrival[]; route?: RouteResult }
const endpoint = import.meta.env.VITE_SEOUL_TRANSIT_ENDPOINT
export const transitConnected = Boolean(endpoint)

export async function fetchTransit(from: Point, to: Point, station: string, signal: AbortSignal): Promise<LiveTransit> {
  const url = new URL(endpoint, window.location.origin)
  Object.entries({
    station, from: from.name, to: to.name, fromLat: from.coordinates.lat, fromLng: from.coordinates.lng,
    toLat: to.coordinates.lat, toLng: to.coordinates.lng,
  }).forEach(([key, value]) => url.searchParams.set(key, String(value)))
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error('실시간 교통정보를 불러오지 못했어요.')
  const data: LiveTransit = await response.json()
  if (!Array.isArray(data.arrivals)) throw new Error('도착정보 응답을 확인할 수 없어요.')
  return data
}
