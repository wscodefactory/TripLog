import type { Place } from '../../data/places'

export type Review = {
  id: string
  placeId: string
  authorId: string
  author: string
  text: string
  rating?: number
  createdAt: string
  likedBy: string[]
}

export type ReviewInput = Pick<Review, 'text' | 'rating'>

export const likeCount = (review: Review) => review.likedBy.length

export function sortedReviews(reviews: Review[], placeId: string) {
  return reviews.filter((review) => review.placeId === placeId)
    .sort((a, b) => likeCount(b) - likeCount(a) || b.createdAt.localeCompare(a.createdAt))
}

export function reviewSummary(reviews: Review[], place: Place) {
  const entries = reviews.filter((review) => review.placeId === place.id)
  const ratings = entries.flatMap((review) => typeof review.rating === 'number' ? [review.rating] : [])
  return {
    count: entries.length,
    average: place.category === 'restaurant' && ratings.length
      ? (ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1)
      : null,
  }
}

export function validRating(rating: number) {
  return rating >= 1 && rating <= 5 && Number.isInteger(rating * 2)
}
