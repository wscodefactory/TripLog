import { useState } from 'react'
import { Search } from 'lucide-react'
import { navigate, searchUrl } from '../../lib/router'
import type { Category } from '../../data/places'

export function SearchBox({ initialQuery = '', category }: { initialQuery?: string; category?: Category }) {
  const [query, setQuery] = useState(initialQuery)
  return <form className="search-box" role="search" onSubmit={(event) => {
    event.preventDefault()
    navigate(searchUrl(query, category))
  }}>
    <Search size={20} aria-hidden="true" />
    <input aria-label="장소 검색" value={query} onChange={(event) => setQuery(event.target.value)}
      placeholder="장소나 동네를 검색해 보세요" />
    <button className="button primary" type="submit">검색</button>
  </form>
}
