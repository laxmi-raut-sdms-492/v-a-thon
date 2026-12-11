import type { AppState, Reservation, Table } from './types'
import { durationFor, fmt, nowMin, toMin, todayStr, CLOSE } from './booking'

/** Size of the room picture in pixels; table boxes below are measured on it. */
const PIC = 740

const t = (
  id: string, seats: number, zone: string, cx: number, cy: number, w: number, h: number,
  shape: Table['shape'] = 'rect',
): Table => ({
  id, seats, zone, shape,
  x: ((cx - w / 2) / PIC) * 100, y: ((cy - h / 2) / PIC) * 100,
  w: (w / PIC) * 100, h: (h / PIC) * 100,
})

// Positions match the tables drawn in /public/room.webp.
export const TABLES: Table[] = [
  t('T1', 4, 'Booths', 330, 286, 58, 44),
  t('T2', 4, 'Booths', 330, 331, 58, 44),
  t('T3', 4, 'Booths', 330, 381, 58, 44),
  t('T4', 4, 'Booths', 330, 430, 58, 44),
  t('T5', 4, 'Booths', 328, 481, 58, 44),
  t('T6', 4, 'Booths', 328, 536, 58, 50),
  t('T7', 4, 'Dining', 404, 279, 48, 48),
  t('T8', 4, 'Dining', 404, 326, 48, 48),
  t('T9', 4, 'Dining', 404, 376, 48, 48),
  t('T10', 4, 'Dining', 404, 428, 48, 48),
  t('T11', 4, 'Dining', 406, 482, 48, 48),
  t('T12', 6, 'Window booth', 535, 612, 72, 56),
  t('T13', 4, 'Garden', 158, 136, 50, 50, 'round'),
  t('T14', 4, 'Garden', 242, 136, 50, 50, 'round'),
  t('T15', 4, 'Garden', 147, 191, 50, 50, 'round'),
  t('T16', 4, 'Garden', 140, 252, 50, 50, 'round'),
  t('T17', 8, 'Garden', 208, 192, 50, 66),
  t('T18', 6, 'Garden', 202, 256, 48, 46),
  t('T19', 4, 'Garden', 270, 257, 44, 40),
  t('T20', 4, 'Lounge', 362, 128, 62, 40),
]

export const COMBOS = [['T7', 'T8'], ['T9', 'T10'], ['T13', 'T14'], ['T15', 'T16']]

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
    r('Isha Verma', 4, ['T6'], -150, 'completed', '98765 43210'),
    r('Priya Sharma', 4, ['T7'], -45, 'seated', '98201 55671'),
    r('Arjun Mehta', 2, ['T1'], -30, 'seated', '99887 12340'),
    r('Nair family', 6, ['T18'], -60, 'seated', '98450 11122'),
    r('Kabir Rao', 2, ['T3'], -15, 'seated', '97311 80246', 'walk-in'),
    r('Dev Malhotra', 2, ['T4'], -45, 'booked', '98100 77712'),
    r('Rohan Gupta', 4, ['T8'], 15, 'booked', '99300 45120'),
    r('Ananya Iyer', 2, ['T12'], 30, 'booked', '98860 23019'),
    r('Fatima Khan', 4, ['T9'], 45, 'booked', '98220 66541'),
    r('Zoya Ali', 3, ['T20'], 45, 'booked', '98110 55420'),
    r('Vikram Singh', 8, ['T17'], 60, 'booked', '98990 10234'),
    r('Ishaan Bhat', 4, ['T19'], 75, 'booked', '99870 12098'),
    r('Neha Kapoor', 3, ['T10'], 90, 'booked', '97650 33098'),
    r('Meera Joshi', 4, ['T14'], 105, 'booked', '98123 90876'),
    r('Sanjay Patel', 2, ['T15'], 120, 'booked', '99012 34567'),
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
