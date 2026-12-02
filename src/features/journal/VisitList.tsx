import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import type { Visit } from './journalTypes'

export function VisitList({ visits, onMove, onRemove }: {
  visits: Visit[]; onMove: (id: string, delta: -1 | 1) => void; onRemove: (id: string) => void
}) {
  return <section className="panel visit-list">
    <h2>방문 순서 <span>{visits.length}</span></h2>
    <p className="note">화살표로 순서를 바꾸면 지도 번호도 함께 바뀌어요.</p>
    {!visits.length && <p className="notice">아직 방문 기록이 없어요. 다녀온 장소부터 추가해 보세요.</p>}
    <ol>
      {visits.map((visit, index) => <li key={visit.id}>
        <span className="visit-number">{index + 1}</span>
        {visit.photo && <img src={visit.photo} alt={visit.name + ' 방문 사진'} />}
        <div className="visit-copy"><strong>{visit.name}</strong>{visit.note && <p className="note">{visit.note}</p>}</div>
        <div className="visit-actions">
          <button className="icon-button" type="button" disabled={index === 0} aria-label={visit.name + ' 위로 이동'}
            onClick={() => onMove(visit.id, -1)}><ArrowUp size={16} /></button>
          <button className="icon-button" type="button" disabled={index === visits.length - 1} aria-label={visit.name + ' 아래로 이동'}
            onClick={() => onMove(visit.id, 1)}><ArrowDown size={16} /></button>
          <button className="icon-button" type="button" aria-label={visit.name + ' 기록 삭제'}
            onClick={() => { if (window.confirm('이 방문 기록을 삭제할까요?')) onRemove(visit.id) }}><Trash2 size={15} /></button>
        </div>
      </li>)}
    </ol>
  </section>
}
