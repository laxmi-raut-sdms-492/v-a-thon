import type { AppState, Reservation, Table } from './types'
import { durationFor, fmt, nowMin, toMin, todayStr, CLOSE } from './booking'

const t = (
  id: string, seats: number, x: number, y: number, w: number, h: number, shape: Table['shape'] = 'rect',
): Table => ({ id, seats, x, y, w, h, shape })

export const TABLES: Table[] = [
  t('T1', 2, 6, 6, 11, 11, 'round'),
  t('T2', 2, 20, 6, 11, 11, 'round'),
  t('T3', 2, 34, 6, 11, 11, 'round'),
  t('T4', 2, 48, 6, 11, 11, 'round'),
  t('T11', 8, 72, 6, 22, 14),
  t('T5', 4, 6, 30, 14, 13),
  t('T6', 4, 22, 30, 14, 13),
  t('T7', 4, 46, 30, 14, 13),
  t('T8', 4, 62, 30, 14, 13),
  t('T12', 4, 80, 30, 14, 14, 'round'),
  t('T9', 6, 6, 47, 20, 11),
  t('T10', 6, 29, 47, 20, 11),
]

export const COMBOS = [['T5', 'T6'], ['T7', 'T8'], ['T9', 'T10']]

let n = 0
const uid = () => `seed-${++n}`

export function makeSeed(): AppState {
  const date = todayStr()
  const anchor = Math.round(nowMin() / 15) * 15

  const r = (
    name: string, partySize: number, tableIds: string[], offset: number,
    status: Reservation['status'], phone = '', source: Reservation['source'] = 'booking',
  ): Reservation => ({
    id: uid(), name, phone, partySize, date, time: fmt(anchor + offset),
    duration: durationFor(partySize), tableIds, status, source,
  })

  const reservations = [
    r('Isha Verma', 4, ['T8'], -150, 'completed', '98765 43210'),
    r('Priya Sharma', 4, ['T7'], -45, 'seated', '98201 55671'),
    r('Arjun Mehta', 2, ['T1'], -30, 'seated', '99887 12340'),
    r('Nair family', 6, ['T9'], -60, 'seated', '98450 11122'),
    r('Kabir Rao', 2, ['T3'], -15, 'seated', '97311 80246', 'walk-in'),
    r('Dev Malhotra', 2, ['T4'], -45, 'booked', '98100 77712'),
    r('Rohan Gupta', 4, ['T6'], 15, 'booked', '99300 45120'),
    r('Ananya Iyer', 2, ['T2'], 30, 'booked', '98860 23019'),
    r('Fatima Khan', 6, ['T10'], 45, 'booked', '98220 66541'),
    r('Vikram Singh', 8, ['T11'], 60, 'booked', '98990 10234'),
    r('Neha Kapoor', 3, ['T5'], 90, 'booked', '97650 33098'),
    r('Meera Joshi', 4, ['T12'], 105, 'booked', '98123 90876'),
    r('Sanjay Patel', 2, ['T4'], 120, 'booked', '99012 34567'),
  ].filter((x) => toMin(x.time) <= CLOSE - 60)

  return {
    tables: TABLES,
    combos: COMBOS,
    reservations,
    waitlist: [
      { id: uid(), name: 'Rahul Desai', phone: '98711 22334', partySize: 2, addedAt: anchor - 8, status: 'waiting' },
      { id: uid(), name: 'Kavya Reddy', phone: '99455 67890', partySize: 5, addedAt: anchor - 3, status: 'waiting' },
    ],
    cleaning: ['T2'],
  }
}
