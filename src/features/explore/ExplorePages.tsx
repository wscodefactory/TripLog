import { ArrowRight, BookOpen, ChevronRight, Compass, MapPin, Route, Utensils } from 'lucide-react'
import { Link } from '../../components/Link'
import { EmptyState, PageHeading, SignInPrompt } from '../../components/Page'
import { categoryLabels, heroImage, matchesPlace } from '../../data/places'
import type { Category, Place } from '../../data/places'
import { searchUrl } from '../../lib/router'
import { PlaceGrid } from './PlaceCard'
import type { PlaceActions } from './PlaceCard'
import { SearchBox } from './SearchBox'
import './Explore.css'

const categories: Category[] = ['attraction', 'restaurant']
const shortcuts = [
  { href: '/explore?category=attraction', title: '관광지', description: '궁궐과 골목', icon: Compass },
  { href: '/explore?category=restaurant', title: '맛집', description: '시장과 동네 카페', icon: Utensils },
  { href: '/directions', title: '길찾기', description: '대중교통 경로', icon: Route },
  { href: '/journal', title: '여행기록', description: '사진과 지도 핀', icon: BookOpen },
]

type PlacesProps = PlaceActions & { places: Place[] }

export function HomePage({ places, ...actions }: PlacesProps) {
  return <div className="wrap home-page">
    <div className="home-top"><span>서울 여행</span><span><MapPin size={15} /> 서울, 대한민국</span></div>
    <section className="home-hero">
      <img className="hero-image" src={heroImage} alt="" fetchPriority="high" />
      <div className="hero-content">
        <h1>서울, 어디로<br />떠나볼까요?</h1>
        <p>가보고 싶은 곳을 찾고, 오늘의 여행을 기록해 보세요.</p>
      </div>
      <span className="hero-caption"><MapPin size={14} /> 경복궁 · 종로구</span>
    </section>
    <SearchBox />
    <nav className="shortcut-grid" aria-label="여행 메뉴">
      {shortcuts.map(({ href, title, description, icon: Icon }) => <Link key={href} href={href} className="shortcut">
        <span className="shortcut-icon"><Icon size={22} /></span>
        <span className="shortcut-copy"><strong>{title}</strong><small>{description}</small></span>
        <ChevronRight size={17} className="shortcut-arrow" />
      </Link>)}
    </nav>
    <section aria-labelledby="recommendations">
      <div className="section-heading">
        <div><h2 id="recommendations">서울에서 가볼 만한 곳</h2><p>궁궐 산책부터 시장 골목 한 끼까지.</p></div>
        <Link href="/explore" className="section-link">전체 장소 <ArrowRight size={16} /></Link>
      </div>
      {places.length
        ? <PlaceGrid places={places.slice(0, 4)} {...actions} />
        : <EmptyState title="아직 등록된 장소가 없어요" />}
    </section>
  </div>
}

export function ExplorePage({ places, query, category, ...actions }: PlacesProps & { query: string; category?: Category }) {
  const title = category ? '서울 ' + categoryLabels[category] : '서울 장소 둘러보기'
  const results = places.filter((place) => (!category || place.category === category) && matchesPlace(place, query))
  return <div className="wrap">
    <PageHeading title={title} description="장소 이름, 동네, 먹거리로 찾아보세요." />
    <SearchBox key={query + (category ?? '')} initialQuery={query} category={category} />
    <div className="catalog-toolbar">
      <nav className="filter-list" aria-label="장소 분류">
        <Link className={!category ? 'filter active' : 'filter'} aria-current={!category ? 'page' : undefined} href={searchUrl(query)}>전체</Link>
        {categories.map((value) => <Link key={value} className={category === value ? 'filter active' : 'filter'}
          aria-current={category === value ? 'page' : undefined} href={searchUrl(query, value)}>{categoryLabels[value]}</Link>)}
      </nav>
      <p className="note" role="status">{query ? '“' + query + '” · ' : ''}{results.length}곳</p>
    </div>
    {results.length ? <PlaceGrid places={results} {...actions} /> : query
      ? <EmptyState title="검색 결과가 없어요" description="다른 장소나 동네 이름을 검색해 보세요."
          action={<Link className="button" href={searchUrl('', category)}>검색 지우기</Link>} />
      : <EmptyState title="아직 등록된 장소가 없어요" />}
  </div>
}

export function SavedPage({ places, signedIn, ...actions }: PlacesProps & { signedIn: boolean }) {
  const entries = places.filter((place) => actions.saved.includes(place.id))
  return <div className="wrap">
    <PageHeading title="저장장소" description="다시 보고 싶은 관광지와 맛집을 한곳에 모았어요." />
    {!signedIn ? <SignInPrompt title="내가 저장한 장소 보기" /> : entries.length
      ? <PlaceGrid places={entries} {...actions} />
      : <EmptyState title="아직 저장한 장소가 없어요" description="장소 카드의 하트를 눌러 저장해 보세요."
          action={<Link className="button primary" href="/explore">장소 둘러보기</Link>} />}
  </div>
}
