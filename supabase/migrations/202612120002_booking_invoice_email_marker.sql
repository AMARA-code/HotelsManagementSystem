ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS invoice_email_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS invoice_email_claimed_at timestamptz;
