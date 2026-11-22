-- Public directory views (owner rights, expose only non-sensitive columns)
CREATE OR REPLACE VIEW public.public_schools WITH (security_barrier = true) AS
  SELECT id, school_name, region, district, created_at FROM public.schools;
CREATE OR REPLACE VIEW public.public_payment_status WITH (security_barrier = true) AS
  SELECT school_id, series_number, status FROM public.payment_status;
CREATE OR REPLACE VIEW public.public_participation WITH (security_barrier = true) AS
  SELECT id, school_id, series_number, number_of_students, confirmed_by, confirmed_date, created_at FROM public.participation_confirmations;
GRANT SELECT ON public.public_schools, public.public_payment_status, public.public_participation TO anon, authenticated;
GRANT ALL ON public.public_schools, public.public_payment_status, public.public_participation TO service_role;

-- Tables: reads limited to admins
DROP POLICY IF EXISTS "Schools are publicly viewable" ON public.schools;
DROP POLICY IF EXISTS "Anyone can view payment status" ON public.payment_status;
DROP POLICY IF EXISTS "Anyone can view results" ON public.results;
DROP POLICY IF EXISTS "Anyone can view confirmations" ON public.participation_confirmations;

-- Open submission forms: validate instead of accepting anything
DROP POLICY IF EXISTS "Anyone can confirm participation" ON public.participation_confirmations;
CREATE POLICY "Anyone can confirm participation for a registered school" ON public.participation_confirmations
FOR INSERT TO anon, authenticated WITH CHECK (
  school_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.schools s WHERE s.id = school_id)
  AND series_number BETWEEN 1 AND 8
  AND char_length(btrim(confirmed_by)) BETWEEN 2 AND 150
  AND (number_of_students IS NULL OR number_of_students BETWEEN 1 AND 1000)
  AND (notes IS NULL OR char_length(notes) <= 2000)
);

DROP POLICY IF EXISTS "Anyone can submit purchases" ON public.store_purchases;
CREATE POLICY "Anyone can submit a valid purchase" ON public.store_purchases
FOR INSERT TO anon, authenticated WITH CHECK (
  material_id IS NOT NULL
  AND EXISTS (SELECT 1 FROM public.store_materials m WHERE m.id = material_id AND m.is_published = true)
  AND amount > 0
  AND char_length(btrim(customer_name)) BETWEEN 2 AND 150
  AND char_length(phone_number) BETWEEN 7 AND 20
  AND (email IS NULL OR char_length(email) <= 255)
  AND (status IS NULL OR status = 'pending')
);

DROP POLICY IF EXISTS "Anyone can insert contact messages" ON public.contact_messages;
CREATE POLICY "Anyone can send a valid contact message" ON public.contact_messages
FOR INSERT TO anon, authenticated WITH CHECK (
  char_length(btrim(name)) BETWEEN 2 AND 150
  AND char_length(email) BETWEEN 5 AND 255
  AND char_length(btrim(subject)) BETWEEN 1 AND 200
  AND char_length(btrim(message)) BETWEEN 1 AND 5000
  AND (phone IS NULL OR char_length(phone) <= 30)
  AND (school IS NULL OR char_length(school) <= 200)
  AND (status IS NULL OR status IN ('new','unread'))
);

-- Storage: only files attached to published results are readable
DROP POLICY IF EXISTS "Anyone can read published results files" ON storage.objects;
CREATE POLICY "Anyone can read files of published results" ON storage.objects
FOR SELECT TO anon, authenticated USING (
  bucket_id = 'published-results' AND (
    public.has_role(auth.uid(), 'admin')
    OR EXISTS (SELECT 1 FROM public.school_results r WHERE r.is_published = true AND 'storage://' || storage.objects.name IN (r.individual_results_url, r.general_results_url, r.top_ten_students_url, r.top_ten_schools_url))
    OR EXISTS (SELECT 1 FROM public.general_results g WHERE g.is_published = true AND 'storage://' || storage.objects.name IN (g.general_results_url, g.top_ten_students_url, g.top_ten_schools_url))
  )
);

-- Committee photos: only those of active committee members
DROP POLICY IF EXISTS "Public read committee images" ON storage.objects;
CREATE POLICY "Anyone can read active committee photos" ON storage.objects
FOR SELECT TO anon, authenticated USING (
  bucket_id = 'committee-images' AND (
    public.has_role(auth.uid(), 'admin')
    OR EXISTS (SELECT 1 FROM public.committee_members c WHERE c.is_active AND c.profile_image_url LIKE '%' || storage.objects.name)
  )
);

-- Teacher uploads: only while submissions are open, top-level spreadsheet/document files
DROP POLICY IF EXISTS "Anyone can upload result submissions" ON storage.objects;
CREATE POLICY "Teachers can upload result files while submissions are open" ON storage.objects
FOR INSERT TO anon, authenticated WITH CHECK (
  bucket_id = 'result-submissions'
  AND public.submissions_open()
  AND position('/' in name) = 0
  AND lower(storage.extension(name)) IN ('xlsx','xls','csv','pdf','doc','docx')
);