DROP VIEW IF EXISTS public.public_schools, public.public_payment_status, public.public_participation;

CREATE OR REPLACE FUNCTION public.get_public_schools()
RETURNS TABLE (id uuid, school_name text, region text, district text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id, school_name, region, district, created_at FROM public.schools ORDER BY school_name;
$$;

CREATE OR REPLACE FUNCTION public.get_public_payment_status(_series integer)
RETURNS TABLE (school_id uuid, series_number integer, status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT school_id, series_number, status FROM public.payment_status WHERE series_number = _series;
$$;

CREATE OR REPLACE FUNCTION public.get_public_participation()
RETURNS TABLE (id uuid, school_id uuid, series_number integer, number_of_students integer, confirmed_by text, confirmed_date date, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id, school_id, series_number, number_of_students, confirmed_by, confirmed_date, created_at
  FROM public.participation_confirmations ORDER BY confirmed_date DESC NULLS LAST;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_schools(), public.get_public_payment_status(integer), public.get_public_participation() TO anon, authenticated;