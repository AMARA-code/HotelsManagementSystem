'use client'

import { useState } from 'react'
import BranchWebsite from '@/components/guest-portal/branch/BranchWebsite'
import BookExperience from '@/components/guest-portal/BookExperience'
import type { Branch } from '@/lib/constants/branches'
import type { VenueMenu } from '@/lib/guest-forms/store'
import type { DiningRestaurant } from '@/types/dining'

type HotelType = {
  hotel_id: number
  hotel_name: string
  city: string
  state_province: string
  star_rating: number
  total_rooms: number
  address_line1: string
  phone: string
  email: string
  dining_intro?: string | null
}

type RoomType = {
  room_type_id: number
  hotel_id: number
  type_name: string
  type_category: string
  description: string
  max_occupancy: number
  base_price: number | string
  area_sqft?: number | string
  view_type?: string | null
  bed_type?: string | null
  bed_count?: number | null
  smoking?: boolean | null
}

type SeasonalType = {
  pricing_id: number
  hotel_id: number
  season_name: string
  start_date: string
  end_date: string
  price_per_night: number | string
}

type RatePlanType = { rate_plan_id: number; hotel_id: number; plan_name: string; is_active: boolean }

export default function HotelDetailWithBooking({
  branch,
  hotel,
  roomTypes,
  hotels,
  allRoomTypes,
  seasonalPricing,
  ratePlans,
  menus,
  diningRestaurants,
  userEmail,
  isAuthenticated,
}: {
  branch: Branch
  hotel: HotelType | null
  roomTypes: RoomType[]
  roomAmenities?: Record<number, string[]>
  hotels: { hotel_id: number; hotel_name: string; city: string }[]
  allRoomTypes: RoomType[]
  seasonalPricing: SeasonalType[]
  ratePlans: RatePlanType[]
  menus: VenueMenu[]
  diningRestaurants: DiningRestaurant[]
  userEmail: string | null
  isAuthenticated: boolean
}) {
  const [openRoomTypeId, setOpenRoomTypeId] = useState<number | null>(null)

  return (
    <>
      <BranchWebsite
        branch={branch}
        hotelId={hotel?.hotel_id}
        hotels={hotels}
        roomTypes={roomTypes}
        menus={menus}
        diningRestaurants={diningRestaurants}
        diningIntro={hotel?.dining_intro}
        onBookRoom={(id) => setOpenRoomTypeId(id)}
      />
      <BookExperience
        showCatalog={false}
        initialRoomTypeId={openRoomTypeId}
        onBookingModalClose={() => setOpenRoomTypeId(null)}
        hotels={hotels}
        roomTypes={allRoomTypes.length ? allRoomTypes : roomTypes}
        seasonalPricing={seasonalPricing}
        ratePlans={ratePlans}
        userEmail={userEmail}
        isAuthenticated={isAuthenticated}
      />
    </>
  )
}
