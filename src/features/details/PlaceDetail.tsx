import { ArrowLeft, Clock, MapPin, Route, Ticket, Utensils } from 'lucide-react'
import { Link } from '../../components/Link'
import { categoryLabels } from '../../data/places'
import type { Place } from '../../data/places'
import type { User } from '../account/accountStore'
import { SaveButton } from '../explore/PlaceCard'
import type { PlaceActions } from '../explore/PlaceCard'
import { ReviewSection } from '../reviews/ReviewSection'
import './Details.css'

export function PlaceDetail({ place, user, saved, onSave, reviews }: { place: Place; user: User | null } & PlaceActions) {
  const data = [
    { icon: MapPin, label: '위치', value: place.address },
    { icon: Clock, label: '운영 시간', value: place.hours },
    { icon: Ticket, label: place.category === 'restaurant' ? '가격 안내' : '입장 안내', value: place.price },
    ...(place.category === 'restaurant' ? [
      { icon: Utensils, label: '대표 메뉴', value: place.menu },
      { icon: Ticket, label: '예약 방법', value: place.booking },
    ] : []),
  ]
  return <div className="wrap detail-page">
    <Link className="detail-back" href={'/explore?category=' + place.category}><ArrowLeft size={17} /> {categoryLabels[place.category]} 목록</Link>
    <div className="detail-hero">
      <img src={place.detailImage ?? place.image} alt="" onError={(event) => {
        if (!event.currentTarget.src.endsWith('/images/palace.jpg')) event.currentTarget.src = '/images/palace.jpg'
      }} />
      <div className="detail-title">
        <span className={'place-category ' + place.category}>{categoryLabels[place.category]}</span>
        <h1>{place.name}</h1>
        <p><MapPin size={16} /> 서울 {place.district}</p>
      </div>
      <SaveButton place={place} saved={saved} onSave={onSave} />
    </div>
    <div className="detail-columns">
      <section className="panel detail-info">
        <h2>장소 정보</h2><p>{place.description}</p>
        <dl>{data.map(({ icon: Icon, label, value }) => value && <div key={label}>
          <Icon size={17} /><div><dt>{label}</dt><dd>{value}</dd></div>
        </div>)}</dl>
        <div className="button-row">
          <Link className="button primary" href={'/directions?to=' + place.id}><Route size={16} /> 길찾기</Link>
          {user?.role === 'member' && <Link className="button" href={'/journal?place=' + place.id}>방문 기록 남기기</Link>}
        </div>
      </section>
      <ReviewSection key={place.id + (user?.id ?? '')} place={place} reviews={reviews} user={user} />
    </div>
    <p className="note detail-note">사진과 일부 장소 정보는 프로토타입 예시입니다.</p>
  </div>
}
