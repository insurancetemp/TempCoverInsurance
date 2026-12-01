-- Store the vehicle fuel type returned by the DVLA VES lookup.
ALTER TABLE public.quotes
ADD COLUMN IF NOT EXISTS fuel_type TEXT;
