import { useSyncExternalStore } from 'react'

const routeEvent = 'triplog:navigate'
function subscribe(callback: () => void) {
  window.addEventListener('popstate', callback)
  window.addEventListener(routeEvent, callback)
  return () => {
    window.removeEventListener('popstate', callback)
    window.removeEventListener(routeEvent, callback)
  }
}

export function useLocation() {
  const current = useSyncExternalStore(subscribe, () => location.pathname + location.search)
  const url = new URL(current, window.location.origin)
  return { path: url.pathname.replace(/\/$/, '') || '/', params: url.searchParams }
}

export function navigate(url: string) {
  if (url === location.pathname + location.search) return
  history.pushState(null, '', url)
  window.dispatchEvent(new Event(routeEvent))
  window.scrollTo(0, 0)
}

export function searchUrl(query: string, category?: string) {
  const params = new URLSearchParams()
  if (query.trim()) params.set('q', query.trim())
  if (category) params.set('category', category)
  return '/explore' + (params.size ? '?' + params.toString() : '')
}
