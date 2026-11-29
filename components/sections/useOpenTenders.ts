'use client'

import { useSyncExternalStore } from 'react'

const noSubscribe = () => () => {}
const todayInKochi = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

/**
 * Tenders whose closing day has not passed. Pages are cached, so the browser
 * re-checks against today's date: a tender drops off the site the day after
 * it closes even if the page was built earlier.
 */
export function useOpenTenders<T extends { closesOn: string }>(items: T[]): T[] {
  const today = useSyncExternalStore(noSubscribe, todayInKochi, () => '')
  return today ? items.filter((item) => !item.closesOn || item.closesOn >= today) : items
}
