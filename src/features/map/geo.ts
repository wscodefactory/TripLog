import type { Coordinates } from '../../data/places'

export function worldPoint({ lat, lng }: Coordinates, zoom: number) {
  const sin = Math.sin(lat * Math.PI / 180)
  const size = 256 * 2 ** zoom
  return { x: (lng + 180) / 360 * size, y: (.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size }
}

export function fromWorld(x: number, y: number, zoom: number): Coordinates {
  const size = 256 * 2 ** zoom
  return { lng: x / size * 360 - 180, lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * y / size))) * 180 / Math.PI }
}

export function distanceMeters(a: Coordinates, b: Coordinates) {
  const rad = (degrees: number) => degrees * Math.PI / 180
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 12_742_000 * Math.asin(Math.sqrt(Math.min(1, h)))
}
