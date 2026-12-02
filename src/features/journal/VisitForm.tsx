import { useId, useRef, useState } from 'react'
import { Camera, MapPin } from 'lucide-react'
import type { Coordinates, Place } from '../../data/places'
import type { Visit } from './journalTypes'
import { prepareVisitPhoto } from './visitPhoto'

type Props = {
  place?: Place
  places: Place[]
  coordinates: Coordinates | null
  onSelect: (placeId: string) => void
  onSubmit: (visit: Visit) => void
}

export function VisitForm({ place, places, coordinates, onSelect, onSubmit }: Props) {
  const placeField = useId()
  const [note, setNote] = useState('')
  const [photo, setPhoto] = useState('')
  const [photoName, setPhotoName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const upload = useRef<HTMLInputElement>(null)

  return <form className="panel visit-form" onSubmit={(event) => {
    event.preventDefault()
    if (!place || !coordinates) return
    if (!photo) { setError('방문 사진을 한 장 올려 주세요.'); return }
    try {
      onSubmit({ id: crypto.randomUUID(), placeId: place.id, name: place.name, coordinates, note: note.trim(), photo })
      setNote('')
      setPhoto('')
      setPhotoName('')
      setError('')
      if (upload.current) upload.current.value = ''
    } catch (failure) {
      setError((failure as Error).message)
    }
  }}>
    <h2>방문 장소 추가</h2>
    <div className="field"><label htmlFor={placeField}>다녀온 곳</label>
      <select id={placeField} className="control" value={place?.id ?? ''} onChange={(event) => onSelect(event.target.value)} required>
        <option value="">장소를 선택하세요</option>
        {places.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </div>
    <p className="note visit-position"><MapPin size={14} />
      {coordinates ? coordinates.lat.toFixed(5) + ', ' + coordinates.lng.toFixed(5) : '목록이나 지도에서 장소를 선택해 주세요.'}
    </p>
    <label className="field photo-field"><span><Camera size={16} /> 방문 사진</span>
      <input type="file" accept="image/jpeg,image/png,image/webp" ref={upload} disabled={busy} aria-label="방문 사진"
        onChange={async (event) => {
          const file = event.target.files?.[0]
          setPhoto('')
          setPhotoName('')
          setError('')
          if (!file) return
          setBusy(true)
          try {
            setPhoto(await prepareVisitPhoto(file))
            setPhotoName(file.name)
          } catch (failure) {
            setError((failure as Error).message)
          } finally {
            setBusy(false)
          }
        }} />
      <span className="control photo-control" aria-hidden="true"><strong>사진 선택</strong><small>{photoName || '선택한 사진 없음'}</small></span>
    </label>
    {photo && <img className="visit-photo-preview" src={photo} alt="방문 사진 미리보기" />}
    <label className="field"><span>한 줄 메모 <span className="note">(선택)</span></span>
      <textarea className="control" rows={2} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)}
        placeholder="나중에 다시 보고 싶은 순간을 적어보세요." />
    </label>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="button primary" type="submit" disabled={!place || busy}>{busy ? '사진 준비 중…' : '방문 기록 저장'}</button>
  </form>
}
