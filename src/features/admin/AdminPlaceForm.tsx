import { useId, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link } from '../../components/Link'
import { PageHeading } from '../../components/Page'
import { categoryLabels, heroImage, seoul } from '../../data/places'
import type { Category, Place } from '../../data/places'
import { navigate } from '../../lib/router'
import { savePlace } from '../../lib/tripStore'
import type { User } from '../account/accountStore'
import './Admin.css'

function PlaceFields({ place }: { place?: Place }) {
  const descriptionId = useId()
  return <>
    <label className="field">장소 이름<input className="control" name="name" defaultValue={place?.name} required maxLength={60} /></label>
    <label className="field">자치구<input className="control" name="district" defaultValue={place?.district} required maxLength={18} placeholder="예시 · 종로구" /></label>
    <label className="field full-row">주소<input className="control" name="address" defaultValue={place?.address} required maxLength={120} placeholder="서울 종로구 …" /></label>
    <label className="field">위도<input className="control" name="latitude" type="number" step="any" required
      min={seoul.bounds.south} max={seoul.bounds.north} defaultValue={place?.coordinates.lat} placeholder="37.5796" /></label>
    <label className="field">경도<input className="control" name="longitude" type="number" step="any" required
      min={seoul.bounds.west} max={seoul.bounds.east} defaultValue={place?.coordinates.lng} placeholder="126.9770" /></label>
    <div className="field full-row"><label htmlFor={descriptionId}>장소 소개</label>
      <textarea className="control" id={descriptionId} name="description" defaultValue={place?.description} required maxLength={400} />
    </div>
    <label className="field">운영 시간<input className="control" name="hours" defaultValue={place?.hours} required maxLength={100} /></label>
    <label className="field">가격 / 입장 안내<input className="control" name="price" defaultValue={place?.price} required maxLength={100} /></label>
    <label className="field full-row">대표 이미지 주소 <span className="note">(선택)</span>
      <input className="control" name="image" defaultValue={place?.image} placeholder="https://… 또는 /images/…"
        maxLength={900} />
    </label>
    <label className="field full-row">검색 태그 <span className="note">(선택, 쉼표로 구분)</span>
      <input className="control" name="tags" defaultValue={place?.tags.join(', ')} maxLength={100} placeholder="한옥, 사진 명소" />
    </label>
  </>
}

function placeFromForm(data: FormData, category: Category, place?: Place): Place {
  const field = (name: string) => String(data.get(name) ?? '').trim()
  const { south, north, west, east } = seoul.bounds
  const lat = Number(field('latitude'))
  const lng = Number(field('longitude'))
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < south || lat > north || lng < west || lng > east) {
    throw new Error('서울 범위 안의 위도와 경도를 입력해 주세요.')
  }
  if (!['name', 'district', 'address', 'description', 'hours', 'price'].every((name) => field(name))) {
    throw new Error('장소 정보의 필수 항목을 채워 주세요.')
  }
  if (category === 'restaurant' && (!field('menu') || !field('booking'))) throw new Error('대표 메뉴와 예약 방법을 입력해 주세요.')
  const image = field('image') || heroImage
  if (!/^https:\/\/[^\s]+$/i.test(image) && !/^\/images\/[a-z0-9_.-]+$/i.test(image)) {
    throw new Error('이미지 주소는 https:// 또는 /images/로 시작해야 해요.')
  }
  return {
    id: place?.id ?? crypto.randomUUID(), region: seoul.id, category, name: field('name'),
    district: field('district'), address: field('address'), description: field('description'),
    coordinates: { lat, lng }, image, detailImage: place?.image === image ? place.detailImage : undefined,
    hours: field('hours'), price: field('price'),
    tags: field('tags').split(',').map((tag) => tag.trim()).filter(Boolean),
    menu: category === 'restaurant' ? field('menu') : undefined,
    booking: category === 'restaurant' ? field('booking') : undefined,
  }
}

export function AdminPlaceForm({ user, place }: { user: User; place?: Place }) {
  const categoryField = useId()
  const [category, setCategory] = useState<Category>(place?.category ?? 'attraction')
  const [error, setError] = useState('')
  return <div className="wrap admin-page">
    <Link className="detail-back" href="/admin"><ArrowLeft size={17} /> 장소 관리</Link>
    <PageHeading title={place ? '장소 수정' : '장소 추가'} description="여행자 화면에 표시할 서울 장소 정보를 입력하세요." />
    <form className="panel admin-form" onSubmit={(event) => {
      event.preventDefault()
      try {
        const entry = placeFromForm(new FormData(event.currentTarget), category, place)
        savePlace(user, entry, Boolean(place))
        navigate(place ? '/admin?updated=1' : '/admin?added=1')
      } catch (failure) {
        setError((failure as Error).message)
      }
    }}>
      <div className="form-grid">
        <div className="field full-row"><label htmlFor={categoryField}>분류</label><select id={categoryField} className="control" value={category}
          onChange={(event) => setCategory(event.target.value as Category)}>
          {Object.entries(categoryLabels).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
        </select></div>
        <PlaceFields place={place} />
        {category === 'restaurant' && <>
          <label className="field">대표 메뉴<input className="control" name="menu" defaultValue={place?.menu} required maxLength={150} /></label>
          <label className="field">예약 방법<input className="control" name="booking" defaultValue={place?.booking} required maxLength={150} /></label>
        </>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="button-row">
        <button className="button primary" type="submit">장소 저장</button>
        <Link href="/admin" className="button">취소</Link>
      </div>
    </form>
  </div>
}
