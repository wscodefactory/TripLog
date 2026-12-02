import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Link } from '../../components/Link'
import { EmptyState, PageHeading } from '../../components/Page'
import { categoryLabels, matchesPlace } from '../../data/places'
import type { Place } from '../../data/places'
import { deletePlace } from '../../lib/tripStore'
import type { User } from '../account/accountStore'
import './Admin.css'

export function AdminPage({ user, places, status }: { user: User; places: Place[]; status: string }) {
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState(status)
  const [error, setError] = useState('')
  const entries = places.filter((place) => (category === 'all' || category === place.category) && matchesPlace(place, query))

  function remove(place: Place) {
    if (!window.confirm(place.name + '을(를) 삭제할까요? 연결된 리뷰와 저장 목록에서도 사라져요.')) return
    try {
      deletePlace(user, place.id)
      setError('')
      setMessage(place.name + ' 장소를 삭제했어요.')
    } catch (failure) {
      setError((failure as Error).message)
    }
  }

  return <div className="wrap admin-page">
    <PageHeading title="장소 관리" description="서울 관광지와 맛집을 추가하거나 정보를 수정할 수 있어요."
      action={<Link className="button primary" href="/admin/places/new"><Plus size={18} /> 장소 추가</Link>} />
    <div className="admin-toolbar panel">
      <label className="admin-search"><Search size={18} /><input className="control" aria-label="관리 장소 검색"
        placeholder="장소 검색" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <select className="control" aria-label="장소 분류" value={category} onChange={(event) => setCategory(event.target.value)}>
        <option value="all">전체</option>
        {Object.entries(categoryLabels).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
      </select>
      <span className="note">{entries.length}곳</span>
    </div>
    {message && <p className="success admin-status" role="status">{message}</p>}
    {error && <p className="error admin-status" role="alert">{error}</p>}
    {entries.length ? <div className="panel admin-table-wrap">
      <table className="admin-table">
        <thead><tr><th>장소</th><th>분류</th><th>주소</th><th>관리</th></tr></thead>
        <tbody>{entries.map((place) => <tr key={place.id}>
          <th scope="row"><Link className="text-link" href={'/place/' + place.id}>{place.name}</Link></th>
          <td>{categoryLabels[place.category]}</td>
          <td>{place.address}</td>
          <td><div className="button-row">
            <Link className="button" href={'/admin/places/' + place.id + '/edit'} aria-label={place.name + ' 수정'}>수정</Link>
            <button className="button danger" type="button" aria-label={place.name + ' 삭제'} onClick={() => remove(place)}>삭제</button>
          </div></td>
        </tr>)}</tbody>
      </table>
    </div> : <EmptyState title="표시할 장소가 없어요" description="검색 조건을 바꾸거나 새 장소를 추가해 보세요." />}
  </div>
}
