import { useEffect, useId, useState } from 'react'
import { ArrowDownUp, ArrowUpRight, Navigation, TrainFront } from 'lucide-react'
import { PageHeading } from '../../components/Page'
import { seoul } from '../../data/places'
import type { Place } from '../../data/places'
import { SeoulMap } from '../map/SeoulMap'
import { worldPoint } from '../map/geo'
import { nearestStop, shortestRoute, stops } from './routeGraph'
import type { Point, RouteResult } from './routeGraph'
import { fetchTransit, transitConnected } from './transitApi'
import type { Arrival } from './transitApi'
import './Directions.css'

type TransitState = { status: 'loading' | 'ready' | 'error'; arrivals?: Arrival[]; route?: RouteResult }
const formatDistance = (distance: number) => distance < 1000 ? distance + ' m' : (distance / 1000).toFixed(2) + ' km'

function LocationSelect({ label, value, onChange, places }: { label: string; value: string; onChange: (value: string) => void; places: Place[] }) {
  const id = useId()
  return <div className="field"><label htmlFor={id}>{label}</label>
    <select id={id} className="control" required value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">장소를 선택하세요</option>
      <optgroup label="지하철역">{stops.map((stop) => <option key={stop.id} value={stop.id}>{stop.name}</option>)}</optgroup>
      <optgroup label="관광지·맛집">{places.map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}</optgroup>
    </select>
  </div>
}

function RouteSteps({ route, live }: { route: RouteResult; live: boolean }) {
  return <section className="panel route-steps">
    <h2>{live ? '대중교통 경로' : '최단거리 경로'} <strong>{formatDistance(route.distance)}</strong></h2>
    {!live && <p className="note">서울 도심 예시 노선에서 거리 합이 가장 짧은 경로예요. 지도 선은 구간을 이어 표시해요.</p>}
    <ol>{route.points.map((point, index) => {
      const edge = route.edges[index]
      return <li key={point.id + index}>
        <span className="route-number">{index + 1}</span>
        <div><strong>{point.name}</strong>{edge && <p className="note">{edge.label} · {formatDistance(edge.meters)}</p>}</div>
      </li>
    })}</ol>
  </section>
}

function ArrivalPanel({ station, transit, onRefresh }: { station: string; transit: TransitState | null; onRefresh: () => void }) {
  return <section className="panel arrivals-panel">
    <h2><TrainFront size={19} /> 실시간 도착정보</h2>
    {station && <p className="note">출발지 인근 · {station}역</p>}
    {!transitConnected ? <p className="notice">서울시 실시간 교통 API 연결 전이에요. 경로 검색은 예시 데이터로 체험할 수 있어요.</p>
      : !station ? <p className="note">경로를 검색하면 출발지 인근 역의 도착정보를 조회해요.</p>
      : <>
        <div role="status">
          {(!transit || transit.status === 'loading') && <p className="note">도착정보를 불러오는 중이에요.</p>}
          {transit?.status === 'error' && <p className="error">도착정보를 불러오지 못했어요.</p>}
          {transit?.status === 'ready' && (transit.arrivals?.length
            ? <ul>{transit.arrivals.map((arrival, index) => <li key={index}><strong>{arrival.line} · {arrival.direction}</strong><span>{arrival.message}</span></li>)}</ul>
            : <p className="note">표시할 도착정보가 없어요.</p>)}
        </div>
        <button className="button" type="button" disabled={transit?.status === 'loading'} onClick={onRefresh}>새로고침</button>
      </>}
  </section>
}

export function DirectionsPage({ places, initialDestination }: { places: Place[]; initialDestination: string | null }) {
  const [from, setFrom] = useState('city-hall')
  const [to, setTo] = useState(initialDestination ?? '')
  const [search, setSearch] = useState<{ start: Point; end: Point; route: RouteResult; station: string } | null>(null)
  const [transit, setTransit] = useState<TransitState | null>(null)
  const [refresh, setRefresh] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!transitConnected || !search) return
    const controller = new AbortController()
    fetchTransit(search.start, search.end, search.station, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setTransit({ status: 'ready', ...data }) })
      .catch(() => { if (!controller.signal.aborted) setTransit({ status: 'error' }) })
    return () => controller.abort()
  }, [search, refresh])

  const liveRoute = transit?.status === 'ready' ? transit.route : undefined
  const route = liveRoute ?? search?.route
  const points = route?.points ?? []
  const line = points.map((point) => point.coordinates)
  const center = points.length ? {
    lat: (Math.max(...line.map((point) => point.lat)) + Math.min(...line.map((point) => point.lat))) / 2,
    lng: (Math.max(...line.map((point) => point.lng)) + Math.min(...line.map((point) => point.lng))) / 2,
  } : seoul.center
  const initialZoom = [13, 12, 11].find((zoom) => {
    const middle = worldPoint(center, zoom)
    return line.every((coordinate) => {
      const point = worldPoint(coordinate, zoom)
      return Math.abs(point.x - middle.x) < 330 && Math.abs(point.y - middle.y) < 200
    })
  }) ?? 10
  const mapUrl = search ? 'https://map.naver.com/p/search/' + encodeURIComponent(search.end.name) : ''

  return <div className="wrap">
    <PageHeading title="길찾기" description="서울에서 출발지와 목적지를 골라 이동 경로를 확인하세요." />
    <div className="directions-layout">
      <div className="stack">
        <form className="panel route-form" onSubmit={(event) => {
          event.preventDefault()
          setSearch(null)
          setTransit(null)
          if (from === to) { setError('출발지와 목적지를 다르게 선택해 주세요.'); return }
          const next = shortestRoute(from, to, places)
          if (!next) { setError('연결된 경로를 찾지 못했어요.'); return }
          const start = next.points[0]
          const end = next.points[next.points.length - 1]
          setError('')
          if (transitConnected) setTransit({ status: 'loading' })
          setSearch({ start, end, route: next, station: nearestStop(start).station })
        }}>
          <LocationSelect label="출발지" value={from} onChange={setFrom} places={places} />
          <button type="button" className="icon-button route-swap" aria-label="출발지와 목적지 바꾸기" disabled={!to}
            onClick={() => { setFrom(to); setTo(from) }}><ArrowDownUp size={16} /></button>
          <LocationSelect label="목적지" value={to} onChange={setTo} places={places} />
          {error && <p className="error" role="alert">{error}</p>}
          <button className="button primary" type="submit"><Navigation size={17} /> 경로 검색</button>
          {mapUrl && <a className="text-link route-external" href={mapUrl} target="_blank" rel="noreferrer">목적지를 지도에서 열기 <ArrowUpRight size={14} /></a>}
        </form>
        <ArrivalPanel station={search?.station ?? ''} transit={transit} onRefresh={() => {
          setTransit((previous) => ({ ...previous, status: 'loading' }))
          setRefresh(refresh + 1)
        }} />
      </div>
      <div className="stack">
        <SeoulMap key={points.map((point) => point.id).join(',')} center={center} initialZoom={initialZoom} line={line}
          markers={points.map((point, index) => ({ ...point, label: index + 1 }))} />
        {route && <RouteSteps route={route} live={Boolean(liveRoute)} />}
      </div>
    </div>
  </div>
}
