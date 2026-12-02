import { useEffect, useState } from 'react'
import { Link } from './components/Link'
import { EmptyState } from './components/Page'
import type { Category } from './data/places'
import { restoreSession, saveSession } from './features/account/accountStore'
import type { User } from './features/account/accountStore'
import { LoginPage } from './features/account/LoginPage'
import { RecoveryPage, ResetPasswordPage } from './features/account/RecoveryPages'
import { SignupPage } from './features/account/SignupPage'
import { AdminPage } from './features/admin/AdminPage'
import { AdminPlaceForm } from './features/admin/AdminPlaceForm'
import { PlaceDetail } from './features/details/PlaceDetail'
import { DirectionsPage } from './features/directions/DirectionsPage'
import { ExplorePage, HomePage, SavedPage } from './features/explore/ExplorePages'
import { JournalPage } from './features/journal/JournalPage'
import { AppLayout } from './layout/AppLayout'
import { navigate, useLocation } from './lib/router'
import { toggleSaved, useTripData } from './lib/tripStore'

const noEntries: string[] = []

function NotFound({ admin = false }: { admin?: boolean }) {
  return <div className="wrap"><EmptyState title="페이지를 찾을 수 없어요" description="주소가 바뀌었거나 장소가 삭제되었을 수 있어요."
    action={<Link className="button primary" href={admin ? '/admin' : '/'}>{admin ? '장소 관리' : '홈으로'}</Link>} /></div>
}

function returnTo(destination: string | null) {
  if (!destination || !destination.startsWith('/') || destination.startsWith('//') || destination.includes('\\')) return '/'
  const url = new URL(destination, window.location.origin)
  if (url.origin !== window.location.origin || url.pathname.startsWith('/admin') || url.pathname === '/login') return '/'
  return url.pathname + url.search
}

export default function App() {
  const { path, params } = useLocation()
  const [user, setUser] = useState(restoreSession)
  const [toast, setToast] = useState('')
  const { places, reviews, saved, visits } = useTripData()
  const place = path.startsWith('/place/') ? places.find((entry) => entry.id === path.slice(7)) : undefined
  const categoryParam = params.get('category')
  const category: Category | undefined = categoryParam === 'attraction' || categoryParam === 'restaurant' ? categoryParam : undefined
  const adminRoute = path === '/admin' || path.startsWith('/admin/')
  const member = user?.role === 'member'
  const savedIds = member ? saved[user.id] ?? noEntries : noEntries

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3500)
    return () => window.clearTimeout(timer)
  }, [toast])

  function signIn(nextUser: User) {
    saveSession(nextUser)
    setUser(nextUser)
    navigate(nextUser.role === 'admin' ? '/admin' : returnTo(params.get('next')))
  }

  function signOut() {
    try {
      saveSession(null)
      setUser(null)
      if (adminRoute) navigate('/login')
    } catch (failure) {
      setToast((failure as Error).message)
    }
  }

  function onSave(id: string) {
    if (!user) {
      navigate('/login?next=' + encodeURIComponent(path + location.search))
      return
    }
    if (!member) {
      setToast('여행자 계정으로 로그인하면 장소를 저장할 수 있어요.')
      return
    }
    try {
      toggleSaved(user, id)
      setToast(savedIds.includes(id) ? '저장장소에서 뺐어요.' : '저장장소에 담았어요.')
    } catch (failure) {
      setToast((failure as Error).message)
    }
  }

  const placeActions = { reviews, saved: savedIds, onSave }
  function renderPage() {
    if (adminRoute) {
      if (user?.role !== 'admin') {
        return <div className="wrap"><EmptyState title="관리자 계정으로 로그인해 주세요" description="관광지와 맛집을 관리하려면 관리자 계정이 필요해요."
          action={<Link className="button primary" href="/login">로그인 화면</Link>} /></div>
      }
      if (path === '/admin') return <AdminPage key={path + params.toString()} user={user} places={places}
        status={params.has('added') ? '장소를 추가했어요.' : params.has('updated') ? '장소 정보를 수정했어요.' : ''} />
      if (path === '/admin/places/new') return <AdminPlaceForm key={path} user={user} />
      const editId = /^\/admin\/places\/([^/]+)\/edit$/.exec(path)?.[1]
      const editPlace = places.find((entry) => entry.id === editId)
      return editPlace ? <AdminPlaceForm key={editPlace.id} user={user} place={editPlace} /> : <NotFound admin />
    }

    switch (path) {
      case '/': return <HomePage places={places} {...placeActions} />
      case '/explore': return <ExplorePage places={places} query={params.get('q') ?? ''} category={category} {...placeActions} />
      case '/saved': return <SavedPage places={places} signedIn={member} {...placeActions} />
      case '/directions': return <DirectionsPage key={params.get('to') ?? ''} places={places} initialDestination={params.get('to')} />
      case '/journal': return <JournalPage key={(user?.id ?? '') + (params.get('place') ?? '')} user={user}
        places={places} visits={member ? visits[user.id] ?? [] : []} initialPlace={params.get('place')} />
      case '/login': return <LoginPage signedUp={params.has('joined')} reset={params.has('reset')} onLogin={signIn} />
      case '/signup': return <SignupPage />
      case '/recover-id': return <RecoveryPage key="id" mode="id" />
      case '/recover-password': return <RecoveryPage key="password" mode="password" />
      case '/reset-password': return <ResetPasswordPage key={params.get('token') ?? ''} token={params.get('token') ?? ''} />
      default: return place ? <PlaceDetail key={place.id} place={place} user={user} {...placeActions} /> : <NotFound />
    }
  }

  return <AppLayout path={path} category={category ?? place?.category ?? null} user={user} admin={adminRoute && user?.role === 'admin'} onLogout={signOut}>
    {renderPage()}
    {toast && <p className="toast" role="status">{toast}</p>}
  </AppLayout>
}
