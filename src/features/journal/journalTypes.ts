import type { Coordinates } from '../../data/places'

export type Visit = {
  id: string
  placeId: string
  name: string
  coordinates: Coordinates
  note: string
  photo?: string
}
