export type Category = 'attraction' | 'restaurant'
export type Coordinates = { lat: number; lng: number }

export type Place = {
  id: string
  region: string
  category: Category
  name: string
  district: string
  address: string
  description: string
  image: string
  detailImage?: string
  tags: string[]
  hours: string
  price: string
  menu?: string
  booking?: string
  coordinates: Coordinates
}

export const seoul = {
  id: 'seoul',
  name: '서울',
  center: { lat: 37.565, lng: 126.985 },
  bounds: { south: 37.413, north: 37.716, west: 126.734, east: 127.27 },
}

export const categoryLabels: Record<Category, string> = { attraction: '관광지', restaurant: '맛집' }
export const heroImage = '/images/palace.jpg'
export const detailHeroImage = '/images/palaceDetail.jpg'

export function matchesPlace(place: Place, query: string) {
  const text = [place.name, place.district, place.address, categoryLabels[place.category], ...place.tags].join(' ').toLowerCase()
  return query.trim().toLowerCase().split(/\s+/).every((term) => text.includes(term))
}
