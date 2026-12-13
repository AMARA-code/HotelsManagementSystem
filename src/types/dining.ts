export type DiningRestaurant = {
  restaurant_id: number
  hotel_id: number
  restaurant_name: string
  cuisine_type: string | null
  description: string | null
  images: string[]
  phone: string | null
  email: string | null
  open_time: string | null
  close_time: string | null
  opening_hours: { display?: string } | string | null
  menu_url: string | null
  menu_file_name: string | null
  accepts_bookings: boolean
  display_order: number
}
