import type { ReactNode } from 'react'
import { MapPin } from 'lucide-react'
import { Link } from './Link'

export function PageHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="page-heading">
    <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
    {action}
  </div>
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="empty-state">
    <MapPin size={30} aria-hidden="true" />
    <h2>{title}</h2>
    {description && <p>{description}</p>}
    {action}
  </div>
}

export function SignInPrompt({ title }: { title: string }) {
  return <EmptyState title={title} description="로그인하면 이용할 수 있어요."
    action={<Link className="button primary" href={'/login?next=' + encodeURIComponent(location.pathname + location.search)}>로그인</Link>} />
}
