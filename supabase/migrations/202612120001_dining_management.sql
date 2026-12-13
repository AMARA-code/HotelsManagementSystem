ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS images text[] NOT NULL DEFAULT ARRAY[]::text[],
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS opening_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS menu_url text,
  ADD COLUMN IF NOT EXISTS menu_file_name text,
  ADD COLUMN IF NOT EXISTS accepts_bookings boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS display_order integer NOT NULL DEFAULT 0;

ALTER TABLE public.hotels
  ADD COLUMN IF NOT EXISTS dining_intro text,
  ADD COLUMN IF NOT EXISTS reservation_notification_email text;

CREATE TABLE IF NOT EXISTS public.table_reservations (
  reservation_id text PRIMARY KEY,
  hotel_id integer NOT NULL REFERENCES public.hotels(hotel_id) ON DELETE RESTRICT,
  restaurant_id integer REFERENCES public.restaurants(restaurant_id) ON DELETE SET NULL,
  hotel_slug text,
  hotel_name text NOT NULL,
  restaurant_name text NOT NULL,
  meal_time text NOT NULL,
  adults integer NOT NULL DEFAULT 1,
  children integer NOT NULL DEFAULT 0,
  guests text NOT NULL DEFAULT '',
  allergies text NOT NULL DEFAULT '',
  first_name text NOT NULL,
  last_name text NOT NULL DEFAULT '',
  email text NOT NULL,
  phone text NOT NULL DEFAULT '',
  reservation_date date NOT NULL,
  reservation_time time NOT NULL,
  comments text NOT NULL DEFAULT '',
  offers_opt_in boolean NOT NULL DEFAULT false,
  consent boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'declined', 'completed', 'no_show', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.table_reservations
  ADD COLUMN IF NOT EXISTS restaurant_id integer REFERENCES public.restaurants(restaurant_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS hotel_slug text,
  ADD COLUMN IF NOT EXISTS hotel_name text,
  ADD COLUMN IF NOT EXISTS restaurant_name text,
  ADD COLUMN IF NOT EXISTS meal_time text,
  ADD COLUMN IF NOT EXISTS adults integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS children integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS guests text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS allergies text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS first_name text,
  ADD COLUMN IF NOT EXISTS last_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS reservation_date date,
  ADD COLUMN IF NOT EXISTS reservation_time time,
  ADD COLUMN IF NOT EXISTS comments text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS offers_opt_in boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS consent boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.table_reservations ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS table_reservations_hotel_date_idx
  ON public.table_reservations (hotel_id, reservation_date, created_at DESC);
CREATE INDEX IF NOT EXISTS table_reservations_status_idx
  ON public.table_reservations (status, created_at DESC);
CREATE INDEX IF NOT EXISTS restaurants_hotel_display_order_idx
  ON public.restaurants (hotel_id, display_order, restaurant_name);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'dining-assets',
  'dining-assets',
  true,
  10485760,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
