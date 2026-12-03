import { mkdir, readFile, writeFile } from 'fs/promises'
import path from 'path'

const DATA_DIR = path.join(process.cwd(), 'data')
const FILE = path.join(DATA_DIR, 'guest-forms.json')

export type TableReservation = {
  id: string
  status: 'pending' | 'confirmed' | 'cancelled'
  createdAt: string
  hotelSlug: string
  hotelName: string
  restaurant: string
  mealTime: string
  guests: string
  allergies: string
  firstName: string
  lastName: string
  email: string
  phone: string
  date: string
  time: string
  comments: string
  offers: boolean
}

export type EventRfp = {
  id: string
  status: 'pending' | 'confirmed' | 'cancelled'
  createdAt: string
  hotelSlug: string
  hotelName: string
  title: string
  firstName: string
  lastName: string
  email: string
  phone: string
  country: string
  eventType: string
  eventDate: string
  company: string
  participants: string
  accommodation: string
  contactBy: string
  comments: string
  offers: boolean
}

export type VenueMenu = {
  venueId: string
  venueName: string
  hotelSlug: string
  fileName: string
  url: string
  uploadedAt: string
}

type Store = {
  tables: TableReservation[]
  rfps: EventRfp[]
  menus: VenueMenu[]
}

const EMPTY: Store = { tables: [], rfps: [], menus: [] }

async function readStore(): Promise<Store> {
  try {
    const raw = await readFile(FILE, 'utf8')
    return { ...EMPTY, ...JSON.parse(raw) }
  } catch {
    return { ...EMPTY }
  }
}

async function writeStore(store: Store) {
  await mkdir(DATA_DIR, { recursive: true })
  await writeFile(FILE, JSON.stringify(store, null, 2), 'utf8')
}

export async function getGuestForms() {
  return readStore()
}

export async function addTableReservation(row: Omit<TableReservation, 'id' | 'createdAt' | 'status'>) {
  const store = await readStore()
  const item: TableReservation = {
    ...row,
    id: `TBL-${Date.now()}`,
    createdAt: new Date().toISOString(),
    status: 'pending',
  }
  store.tables.unshift(item)
  await writeStore(store)
  return item
}

export async function addEventRfp(row: Omit<EventRfp, 'id' | 'createdAt' | 'status'>) {
  const store = await readStore()
  const item: EventRfp = {
    ...row,
    id: `RFP-${Date.now()}`,
    createdAt: new Date().toISOString(),
    status: 'pending',
  }
  store.rfps.unshift(item)
  await writeStore(store)
  return item
}

export function setRecordStatus(
  kind: 'tables',
  id: string,
  status: 'pending' | 'confirmed' | 'cancelled'
): Promise<TableReservation | null>
export function setRecordStatus(
  kind: 'rfps',
  id: string,
  status: 'pending' | 'confirmed' | 'cancelled'
): Promise<EventRfp | null>
export async function setRecordStatus(
  kind: 'tables' | 'rfps',
  id: string,
  status: 'pending' | 'confirmed' | 'cancelled'
): Promise<TableReservation | EventRfp | null> {
  const store = await readStore()
  const list = store[kind]
  const item = list.find((r) => r.id === id)
  if (!item) return null
  item.status = status
  await writeStore(store)
  return item
}

export async function upsertMenu(menu: VenueMenu) {
  const store = await readStore()
  store.menus = store.menus.filter((m) => m.venueId !== menu.venueId)
  store.menus.push(menu)
  await writeStore(store)
  return menu
}

export async function getMenuByVenue(venueId: string) {
  const store = await readStore()
  return store.menus.find((m) => m.venueId === venueId) ?? null
}
