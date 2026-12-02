import type { ComponentProps } from 'react'
import { navigate } from '../lib/router'

type Props = ComponentProps<'a'> & { href: string }

export function Link({ href, onClick, ...props }: Props) {
  return <a {...props} href={href} onClick={(event) => {
    onClick?.(event)
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey ||
      event.altKey || props.target || !href.startsWith('/') || href.startsWith('//')) return
    event.preventDefault()
    navigate(href)
  }} />
}
