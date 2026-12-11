import { useEffect, useState } from 'react'
import App from './App'
import { GuestBooking } from '@/components/GuestBooking'

const isGuest = () => window.location.hash.startsWith('#/book')

/** Host screen by default; the guest booking page lives at #/book. */
export default function Root() {
  const [guest, setGuest] = useState(isGuest)
  useEffect(() => {
    const onHash = () => setGuest(isGuest())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return guest ? <GuestBooking /> : <App />
}
