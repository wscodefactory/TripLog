import { useState } from 'react'
import type { ReactNode } from 'react'
import { BookOpen, Compass, Heart, House, LogIn, LogOut, MapPin, Menu, Route, Shield, Utensils, X } from 'lucide-react'
import { Link } from '../components/Link'
import type { User } from '../features/account/accountStore'
import './Layout.css'

export function Brand({ href = '/' }: { href?: string }) {
  return <Link href={href} className="brand" aria-label="TripLog 홈">
    <span className="brand-icon"><MapPin size={21} strokeWidth={2.3} /></span>TripLog<span className="brand-dot">.</span>
  </Link>
}

const navigation = [
  { text: '홈', href: '/', icon: House },
  { text: '관광지', href: '/explore?category=attraction', key: 'attraction', icon: Compass },
  { text: '맛집', href: '/explore?category=restaurant', key: 'restaurant', icon: Utensils },
  { text: '길찾기', href: '/directions', icon: Route },
  { text: '여행기록', href: '/journal', icon: BookOpen },
  { text: '저장장소', href: '/saved', icon: Heart },
]

type Props = {
  path: string
  category: string | null
  user: User | null
  admin?: boolean
  onLogout: () => void
  children: ReactNode
}

export function AppLayout({ path, category, user, admin, onLogout, children }: Props) {
  const [menu, setMenu] = useState(false)
  const closeMenu = () => setMenu(false)
  const guestMenu = admin ? [] : navigation
  return <div className={admin ? 'app-shell admin-shell' : 'app-shell'}>
    <a className="skip-link" href="#main-content">본문으로 바로가기</a>
    <div className="mobile-topbar">
      <Brand href={admin ? '/admin' : '/'} />
      <button type="button" className="icon-button" aria-label={menu ? '메뉴 닫기' : '메뉴 열기'}
        aria-expanded={menu} aria-controls="sidebar" onClick={() => setMenu(!menu)}>
        {menu ? <X size={22} /> : <Menu size={22} />}
      </button>
    </div>
    {menu && <button className="sidebar-scrim" type="button" aria-label="메뉴 닫기" onClick={closeMenu} />}
    <aside id="sidebar" className={menu ? 'sidebar sidebar-open' : 'sidebar'} onKeyDown={(event) => {
      if (event.key === 'Escape') closeMenu()
    }}>
      <div className="sidebar-brand"><Brand href={admin ? '/admin' : '/'} /></div>
      <nav aria-label={admin ? '관리자 메뉴' : '주 메뉴'} className="sidebar-nav">
        {admin && <Link href="/admin" className="nav-item active" aria-current="page" onClick={closeMenu}><Shield size={19} /> 장소 관리</Link>}
        {guestMenu.map(({ text, href, key, icon: Icon }) => {
          const active = key ? (path === '/explore' || path.startsWith('/place/')) && category === key : path === href
          return <Link key={href} className={'nav-item' + (active ? ' active' : '')} href={href}
            aria-current={active ? 'page' : undefined} onClick={closeMenu}><Icon size={19} />{text}</Link>
        })}
      </nav>
      <div className="sidebar-bottom">
        {admin && <Link className="nav-item" href="/" onClick={closeMenu}><House size={18} /> 여행 화면 보기</Link>}
        {!admin && user?.role === 'admin' && <Link className="nav-item" href="/admin" onClick={closeMenu}><Shield size={18} /> 관리자 화면</Link>}
        {user ? <div className="sidebar-account">
          <div className="avatar">{user.nickname.slice(0, 1)}</div><strong>{user.nickname}</strong>
          <button type="button" className="icon-button" aria-label="로그아웃" title="로그아웃" onClick={() => { closeMenu(); onLogout() }}><LogOut size={17} /></button>
        </div> : <Link className="nav-item sidebar-login" href="/login" onClick={closeMenu}><LogIn size={18} /> 로그인</Link>}
      </div>
    </aside>
    <main className="app-main" id="main-content" tabIndex={-1}>{children}</main>
  </div>
}
