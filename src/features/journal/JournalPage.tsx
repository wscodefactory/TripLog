import { useState } from 'react'
import { PageHeading, SignInPrompt } from '../../components/Page'
import { seoul } from '../../data/places'
import type { Coordinates, Place } from '../../data/places'
import { addVisit, moveVisit, removeVisit } from '../../lib/tripStore'
import type { User } from '../account/accountStore'
import { SeoulMap } from '../map/SeoulMap'
import { VisitForm } from './VisitForm'
import { VisitList } from './VisitList'
import type { Visit } from './journalTypes'
import './Journal.css'

export function JournalPage({ user, places, visits, initialPlace }: {
  user: User | null; places: Place[]; visits: Visit[]; initialPlace: string | null
}) {
  const [placeId, setPlaceId] = useState(initialPlace ?? '')
  const selected = places.find((place) => place.id === placeId)
  const [pin, setPin] = useState<Coordinates | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const coordinates = pin ?? selected?.coordinates ?? null

  function selectPlace(id: string) {
    setPlaceId(id)
    setPin(null)
    setMessage('')
    setError('')
  }

  function pick(coordinates: Coordinates) {
    if (!selected) { setError('먼저 다녀온 장소를 선택해 주세요.'); return }
    const { south, north, west, east } = seoul.bounds
    if (coordinates.lat < south || coordinates.lat > north || coordinates.lng < west || coordinates.lng > east) {
      setError('서울 범위 안에서 위치를 찍어 주세요.')
      return
    }
    setError('')
    setPin(coordinates)
  }

  function changeVisit(action: () => void, success: string) {
    try {
      action()
      setError('')
      setMessage(success)
    } catch (failure) {
      setError((failure as Error).message)
    }
  }

  return <div className="wrap">
    <PageHeading title="나의 여행기록" description="다녀온 장소를 지도에 찍고, 그날의 사진을 남겨보세요." />
    {user?.role !== 'member' ? <SignInPrompt title="나의 여행기록 시작하기" /> : <>
      <div className="journal-layout">
        <div className="stack">
          <SeoulMap center={selected?.coordinates} onMarker={(id) => {
            if (!id.startsWith('visit-')) selectPlace(id)
          }} onPick={pick} line={visits.map((visit) => visit.coordinates)} markers={[
            ...places.filter((place) => place.id !== selected?.id).map((place) => ({ ...place })),
            ...visits.map((visit, index) => ({ ...visit, id: 'visit-' + visit.id, label: index + 1, kind: 'visit' as const })),
            ...(selected && coordinates ? [{ id: selected.id, name: selected.name + ' 선택됨', coordinates, kind: 'selected' as const }] : []),
          ]} />
          <p className="note">장소를 선택한 다음 지도에서 실제 방문한 위치를 다시 찍을 수 있어요.</p>
          {message && <p className="success" role="status">{message}</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <VisitList visits={visits} onMove={(id, delta) => changeVisit(() => moveVisit(user, id, delta), '방문 순서를 바꿨어요.')}
            onRemove={(id) => changeVisit(() => removeVisit(user, id), '방문 기록을 삭제했어요.')} />
        </div>
        <VisitForm place={selected} places={places} coordinates={coordinates} onSelect={selectPlace} onSubmit={(visit) => {
          addVisit(user, visit)
          selectPlace('')
          setMessage('사진과 방문 장소를 저장했어요.')
        }} />
      </div>
    </>}
  </div>
}
