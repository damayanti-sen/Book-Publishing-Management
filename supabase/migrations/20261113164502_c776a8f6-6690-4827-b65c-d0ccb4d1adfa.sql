ALTER TABLE public.manuscripts ADD COLUMN IF NOT EXISTS genre text, ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'English';
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS author_name text, ADD COLUMN IF NOT EXISTS edition text, ADD COLUMN IF NOT EXISTS price numeric CHECK (price >= 0), ADD COLUMN IF NOT EXISTS planned_publication_date date;

CREATE OR REPLACE FUNCTION public.guard_planned_date() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
 IF NEW.planned_publication_date IS DISTINCT FROM (CASE WHEN TG_OP='UPDATE' THEN OLD.planned_publication_date ELSE NULL END) AND NOT public.my_has_role('admin') THEN
  RAISE EXCEPTION 'Only admins can set the planned publication date'; END IF;
 RETURN NEW; END $$;
CREATE TRIGGER guard_planned_date BEFORE INSERT OR UPDATE ON public.books FOR EACH ROW EXECUTE FUNCTION public.guard_planned_date();

CREATE TABLE public.manuscript_files (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 manuscript_id uuid NOT NULL REFERENCES public.manuscripts(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK (kind IN ('manuscript','supporting')),
 version integer,
 file_name text NOT NULL, file_path text NOT NULL,
 uploaded_by uuid REFERENCES public.profiles(id),
 created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT ON public.manuscript_files TO authenticated;
GRANT ALL ON public.manuscript_files TO service_role;
ALTER TABLE public.manuscript_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY mf_select ON public.manuscript_files FOR SELECT TO authenticated USING (public.my_has_role('admin') OR public.my_has_role('editor') OR EXISTS (SELECT 1 FROM public.manuscripts m WHERE m.id=manuscript_id AND m.author_id=auth.uid()));
CREATE POLICY mf_insert ON public.manuscript_files FOR INSERT TO authenticated WITH CHECK (uploaded_by=auth.uid() AND (public.my_has_role('admin') OR public.my_has_role('editor') OR EXISTS (SELECT 1 FROM public.manuscripts m WHERE m.id=manuscript_id AND m.author_id=auth.uid())));
CREATE OR REPLACE FUNCTION public.set_manuscript_version() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
 IF NEW.kind='manuscript' THEN
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.manuscript_id::text,1));
  SELECT coalesce(max(version),0)+1 INTO NEW.version FROM public.manuscript_files WHERE manuscript_id=NEW.manuscript_id AND kind='manuscript';
 ELSE NEW.version=NULL; END IF;
 RETURN NEW; END $$;
REVOKE EXECUTE ON FUNCTION public.set_manuscript_version() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER set_manuscript_version BEFORE INSERT ON public.manuscript_files FOR EACH ROW EXECUTE FUNCTION public.set_manuscript_version();

CREATE TABLE public.production_files (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK (kind IN ('typesetting','layout','cover')),
 status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','in_review','approved')),
 file_name text NOT NULL, file_path text NOT NULL,
 uploaded_by uuid REFERENCES public.profiles(id),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.print_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
 quantity integer NOT NULL CHECK (quantity > 0),
 printer_name text NOT NULL, printer_details text,
 order_date date NOT NULL DEFAULT CURRENT_DATE,
 status text NOT NULL DEFAULT 'ordered' CHECK (status IN ('ordered','printing','delivered')),
 created_by uuid REFERENCES public.profiles(id),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.distributions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
 recipient_type text NOT NULL CHECK (recipient_type IN ('distributor','bookstore')),
 recipient_name text NOT NULL,
 quantity integer NOT NULL CHECK (quantity > 0),
 shipped_date date, shipment_details text,
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','shipped','delivered')),
 created_by uuid REFERENCES public.profiles(id),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['production_files','print_orders','distributions'] LOOP
 EXECUTE format('GRANT SELECT, INSERT, UPDATE ON public.%I TO authenticated', t);
 EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
 EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
 EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.my_has_role(''admin'') OR public.my_has_role(''editor'') OR public.my_has_role(''production''))', t||'_select', t);
 EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (public.my_has_role(''admin'') OR public.my_has_role(''editor'') OR public.my_has_role(''production''))', t||'_insert', t);
 EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (public.my_has_role(''admin'') OR public.my_has_role(''editor'') OR public.my_has_role(''production'')) WITH CHECK (public.my_has_role(''admin'') OR public.my_has_role(''editor'') OR public.my_has_role(''production''))', t||'_update', t);
 EXECUTE format('CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t);
END LOOP; END $$;

CREATE POLICY pf_ms_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id='publishing-files' AND (
 ((storage.foldername(name))[1]='production' AND (public.my_has_role('admin') OR public.my_has_role('editor') OR public.my_has_role('production')))
 OR ((storage.foldername(name))[1]='manuscripts' AND (public.my_has_role('admin') OR public.my_has_role('editor') OR EXISTS (SELECT 1 FROM public.manuscripts m WHERE m.id::text=(storage.foldername(name))[2] AND m.author_id=auth.uid())))));
CREATE POLICY pf_ms_write ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='publishing-files' AND (
 ((storage.foldername(name))[1]='production' AND (public.my_has_role('admin') OR public.my_has_role('editor') OR public.my_has_role('production')))
 OR ((storage.foldername(name))[1]='manuscripts' AND (public.my_has_role('admin') OR public.my_has_role('editor') OR EXISTS (SELECT 1 FROM public.manuscripts m WHERE m.id::text=(storage.foldername(name))[2] AND m.author_id=auth.uid())))));