import type { ReactNode } from 'react'
import { MapPin } from 'lucide-react'
import { detailHeroImage } from '../../data/places'
import './Account.css'

export function AccountLayout({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <div className="wrap account-page">
    <div className="account-layout">
      <aside className="account-photo">
        <img src={detailHeroImage} alt="" />
        <span><MapPin size={15} /> 경복궁 · 종로구</span>
      </aside>
      <div className="account-content">
        <header><h1>{title}</h1><p>{description}</p></header>
        {children}
      </div>
    </div>
  </div>
}
