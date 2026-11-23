'use client'

import clsx from 'clsx'
import {
  createContext,
  useCallback,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'

import { Icon } from '@/components/icons/Icon'

const MenuContext = createContext<{ open: boolean; toggle: () => void; close: () => void }>({
  open: false,
  toggle: () => {},
  close: () => {},
})

export const useMenu = () => useContext(MenuContext)

const onScroll = (notify: () => void) => {
  window.addEventListener('scroll', notify, { passive: true })
  return () => window.removeEventListener('scroll', notify)
}
const pastTop = () => window.scrollY > 24

/**
 * The <header> element itself, owning the mobile-menu `is-open` state and
 * `is-scrolled` (deep green once the page scrolls under the sticky header).
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const scrolled = useSyncExternalStore(onScroll, pastTop, () => false)
  const toggle = useCallback(() => setOpen((o) => !o), [])
  const close = useCallback(() => setOpen(false), [])
  return (
    <MenuContext.Provider value={{ open, toggle, close }}>
      <header className={clsx('header', open && 'is-open', scrolled && 'is-scrolled')} id="header">
        {children}
      </header>
    </MenuContext.Provider>
  )
}

export function MenuToggle({ label }: { label: string }) {
  const { open, toggle } = useMenu()
  return (
    <button
      type="button"
      className="menu-toggle"
      aria-label={label}
      aria-expanded={open}
      aria-controls="main-nav"
      onClick={toggle}
    >
      <Icon name="menu" />
    </button>
  )
}
