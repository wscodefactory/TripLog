import { Heart, MapPin, Star } from 'lucide-react'
import { Link } from '../../components/Link'
import { categoryLabels } from '../../data/places'
import type { Place } from '../../data/places'
import { reviewSummary } from '../reviews/reviewStore'
import type { Review } from '../reviews/reviewStore'

export type PlaceActions = { saved: string[]; onSave: (id: string) => void; reviews: Review[] }

export function SaveButton({ place, saved, onSave }: { place: Place } & Pick<PlaceActions, 'saved' | 'onSave'>) {
  const selected = saved.includes(place.id)
  return <button type="button" className={'save-button icon-button' + (selected ? ' saved' : '')}
    onClick={() => onSave(place.id)} aria-pressed={selected} aria-label={place.name + (selected ? ' 저장 취소' : ' 저장')}>
    <Heart size={19} fill={selected ? 'currentColor' : 'none'} />
  </button>
}

export function PlaceCard({ place, saved, onSave, reviews }: { place: Place } & PlaceActions) {
  const { count, average } = reviewSummary(reviews, place)
  return <article className="place-card">
    <Link href={'/place/' + place.id} className="place-card-link">
      <div className="place-photo">
        <img src={place.image} alt="" loading="lazy" onError={(event) => {
          if (!event.currentTarget.src.endsWith('/images/palace.jpg')) event.currentTarget.src = '/images/palace.jpg'
        }} />
        <span className={'place-category ' + place.category}>{categoryLabels[place.category]}</span>
      </div>
      <div className="place-card-body">
        <h3>{place.name}</h3>
        <p className="place-district"><MapPin size={14} aria-hidden="true" /> 서울 {place.district}</p>
        <p className="place-description">{place.description}</p>
        <div className="place-meta">
          {average && <span aria-label={'평균 별점 ' + average}><Star size={14} fill="currentColor" />{average}</span>}
          <small>리뷰 {count}</small>
        </div>
      </div>
    </Link>
    <SaveButton place={place} saved={saved} onSave={onSave} />
  </article>
}

export function PlaceGrid({ places, ...actions }: { places: Place[] } & PlaceActions) {
  return <div className="place-grid">{places.map((place) => <PlaceCard key={place.id} place={place} {...actions} />)}</div>
}
