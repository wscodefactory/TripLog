export type Attraction = {
    id: number
    name: string
    address: string | null
    latitude: number | null;
    longitude: number | null;
    region: string | null
    category: string | null
    description: string | null
    phone: string | null
    opening_hours?: string | null
    closed_days?: string | null
    image_url: string | null
    image_urls: string[]
}
