import { useSyncExternalStore } from 'react'
import type { Place } from '../data/places'
import { validRating } from '../features/reviews/reviewStore'
import type { Review, ReviewInput } from '../features/reviews/reviewStore'
import type { Visit } from '../features/journal/journalTypes'
import type { User } from '../features/account/accountStore'
import { readLocal, writeLocal } from './storage'

type TripData = {
  places: Place[]
  reviews: Review[]
  saved: Record<string, string[]>
  visits: Record<string, Visit[]>
}

const key = 'triplog.data.v1'
const initialData: TripData = { places: [], reviews: [], saved: {}, visits: {} }
const changed = 'triplog:data'
let previousRaw: string | null = null
let snapshot = initialData

function removeStoredSamples() {
  const data = readLocal<TripData | null>(key, null)
  if (!data || !Array.isArray(data.places) || !Array.isArray(data.reviews)) return

  // 이전 버전이 브라우저에 저장한 기본 장소와 기본 리뷰의 ID만 골라냅니다.
  const placeIds = new Set(['gyeongbokgung', 'bukchon', 'gwangjang', 'seoul-tower', 'onion', 'namsan'])
  const reviewIds = new Set(['sample-1', 'sample-2', 'sample-3', 'sample-4'])
  const places = data.places.filter((place) => !placeIds.has(place.id))
  const reviews = data.reviews.filter((review) => !reviewIds.has(review.id))

  if (places.length !== data.places.length || reviews.length !== data.reviews.length) {
    writeLocal(key, { ...data, places, reviews })
  }
}

removeStoredSamples()

function getSnapshot() {
  let raw: string | null
  try {
    raw = localStorage.getItem(key)
  } catch {
    return snapshot
  }
  if (raw === previousRaw) return snapshot
  previousRaw = raw
  try {
    snapshot = raw ? JSON.parse(raw) as TripData : initialData
  } catch {
    snapshot = initialData
  }
  return snapshot
}

function subscribe(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) callback()
  }
  window.addEventListener(changed, callback)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(changed, callback)
    window.removeEventListener('storage', onStorage)
  }
}

export function useTripData() {
  return useSyncExternalStore(subscribe, getSnapshot)
}

function update(produce: (data: TripData) => TripData) {
  const previous = getSnapshot()
  const next = produce(previous)
  if (previous === next) return
  try {
    localStorage.setItem(key, JSON.stringify(next))
  } catch {
    throw new Error('브라우저 저장 공간이 부족하거나 사용할 수 없어요. 사진 크기를 줄이거나 기존 기록을 정리해 주세요.')
  }
  window.dispatchEvent(new Event(changed))
}

function member(user: User | null): User {
  if (user?.role !== 'member') throw new Error('여행자 계정으로 로그인해 주세요.')
  return user
}

export function toggleSaved(user: User | null, placeId: string) {
  const { id } = member(user)
  update((data) => {
    if (!data.places.some((place) => place.id === placeId)) return data
    const previous = data.saved[id] ?? []
    const saved = previous.includes(placeId) ? previous.filter((entry) => entry !== placeId) : [...previous, placeId]
    return { ...data, saved: { ...data.saved, [id]: saved } }
  })
}

export function saveReview(user: User | null, placeId: string, { text, rating }: ReviewInput, reviewId?: string) {
  const author = member(user)
  const content = text.trim()
  if (!content || content.length > 1000) throw new Error('리뷰를 1~1,000자로 입력해 주세요.')

  update((data) => {
    const place = data.places.find((entry) => entry.id === placeId)
    if (!place) throw new Error('장소를 찾을 수 없어요.')
    if (place.category === 'restaurant' && (rating === undefined || !validRating(rating))) {
      throw new Error('별점은 1~5점 사이에서 0.5점 단위로 입력해 주세요.')
    }
    const input = { text: content, rating: place.category === 'restaurant' ? rating : undefined }
    if (reviewId) {
      const review = data.reviews.find((item) => item.id === reviewId && item.placeId === placeId)
      if (review?.authorId !== author.id) throw new Error('내가 쓴 리뷰만 수정할 수 있어요.')
      return { ...data, reviews: data.reviews.map((item) => item.id === reviewId ? { ...item, ...input } : item) }
    }
    const review: Review = {
      ...input, id: crypto.randomUUID(), placeId, authorId: author.id, author: author.nickname,
      createdAt: new Date().toISOString(), likedBy: [],
    }
    return { ...data, reviews: [...data.reviews, review] }
  })
}

export function deleteReview(user: User | null, reviewId: string) {
  const { id } = member(user)
  update((data) => {
    const review = data.reviews.find((item) => item.id === reviewId)
    if (review?.authorId !== id) throw new Error('내가 쓴 리뷰만 삭제할 수 있어요.')
    return { ...data, reviews: data.reviews.filter((item) => item.id !== reviewId) }
  })
}

export function toggleReviewLike(user: User | null, reviewId: string) {
  const { id } = member(user)
  update((data) => {
    const review = data.reviews.find((item) => item.id === reviewId)
    if (!review || review.authorId === id) return data
    const likedBy = review.likedBy.includes(id) ? review.likedBy.filter((entry) => entry !== id) : [...review.likedBy, id]
    return { ...data, reviews: data.reviews.map((item) => item.id === reviewId ? { ...item, likedBy } : item) }
  })
}

export function addVisit(user: User | null, visit: Visit) {
  const { id } = member(user)
  update((data) => ({ ...data, visits: { ...data.visits, [id]: [...(data.visits[id] ?? []), visit] } }))
}

export function removeVisit(user: User | null, visitId: string) {
  const { id } = member(user)
  update((data) => ({ ...data, visits: { ...data.visits, [id]: (data.visits[id] ?? []).filter((entry) => entry.id !== visitId) } }))
}

export function moveVisit(user: User | null, visitId: string, direction: -1 | 1) {
  const { id } = member(user)
  update((data) => {
    const visits = [...(data.visits[id] ?? [])]
    const position = visits.findIndex((entry) => entry.id === visitId)
    const next = position + direction
    if (position < 0 || next < 0 || next >= visits.length) return data
    const [visit] = visits.splice(position, 1)
    visits.splice(next, 0, visit)
    return { ...data, visits: { ...data.visits, [id]: visits } }
  })
}

export function savePlace(user: User | null, place: Place, editing: boolean) {
  if (user?.role !== 'admin') throw new Error('관리자 계정이 필요해요.')
  update((data) => {
    if (editing && !data.places.some((entry) => entry.id === place.id)) throw new Error('수정할 장소를 찾을 수 없어요.')
    return { ...data, places: editing ? data.places.map((entry) => entry.id === place.id ? place : entry) : [...data.places, place] }
  })
}

export function deletePlace(user: User | null, placeId: string) {
  if (user?.role !== 'admin') throw new Error('관리자 계정이 필요해요.')
  update((data) => ({
    ...data, places: data.places.filter((entry) => entry.id !== placeId),
    reviews: data.reviews.filter((entry) => entry.placeId !== placeId),
    saved: Object.fromEntries(Object.entries(data.saved).map(([id, entries]) => [id, entries.filter((entry) => entry !== placeId)])),
  }))
}
