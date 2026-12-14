CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  avatar_url text,
  home_lat double precision,
  home_lng double precision,
  id_status text NOT NULL DEFAULT 'none',
  id_file_name text,
  onboarded boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own profile read" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "Own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Own profile update" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email) VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'name', ''), COALESCE(NEW.email, '')) ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.storefronts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  description text NOT NULL DEFAULT '',
  cover_url text,
  video_url text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.storefronts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.storefronts TO authenticated;
GRANT ALL ON public.storefronts TO service_role;
ALTER TABLE public.storefronts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public storefront read" ON public.storefronts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Own storefront insert" ON public.storefronts FOR INSERT TO authenticated WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY "Own storefront update" ON public.storefronts FOR UPDATE TO authenticated USING (owner_id = (select auth.uid()));
CREATE POLICY "Own storefront delete" ON public.storefronts FOR DELETE TO authenticated USING (owner_id = (select auth.uid()));

CREATE TABLE public.offers (
  id text PRIMARY KEY,
  owner_id uuid NOT NULL,
  title text NOT NULL,
  price numeric NOT NULL CHECK (price > 0),
  wholesale_price numeric,
  wholesale_min_units integer,
  photo_url text,
  video_url text,
  description text NOT NULL DEFAULT '',
  fulfilment text NOT NULL DEFAULT 'pickup',
  schedule text NOT NULL DEFAULT '',
  paused boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX offers_owner_idx ON public.offers (owner_id, created_at DESC);
GRANT SELECT ON public.offers TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.offers TO authenticated;
GRANT ALL ON public.offers TO service_role;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public live offers" ON public.offers FOR SELECT TO anon USING (NOT paused);
CREATE POLICY "Live or own offers" ON public.offers FOR SELECT TO authenticated USING (NOT paused OR owner_id = (select auth.uid()));
CREATE POLICY "Own offer insert" ON public.offers FOR INSERT TO authenticated WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY "Own offer update" ON public.offers FOR UPDATE TO authenticated USING (owner_id = (select auth.uid()));
CREATE POLICY "Own offer delete" ON public.offers FOR DELETE TO authenticated USING (owner_id = (select auth.uid()));

-- Chats, commitments, wallet and likes for one user (sandbox counterparts are simulated).
CREATE TABLE public.user_activity (
  user_id uuid PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.user_activity TO authenticated;
GRANT ALL ON public.user_activity TO service_role;
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own activity read" ON public.user_activity FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Own activity insert" ON public.user_activity FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Own activity update" ON public.user_activity FOR UPDATE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.video_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  gateway_id text NOT NULL,
  status text NOT NULL DEFAULT 'running',
  video_url text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX video_jobs_user_idx ON public.video_jobs (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.video_jobs TO authenticated;
GRANT ALL ON public.video_jobs TO service_role;
ALTER TABLE public.video_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own jobs read" ON public.video_jobs FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Own jobs insert" ON public.video_jobs FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Own jobs update" ON public.video_jobs FOR UPDATE TO authenticated USING (user_id = (select auth.uid()));

CREATE POLICY "Users upload own media" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'media' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Users update own media" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'media' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "Users delete own media" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'media' AND (storage.foldername(name))[1] = (select auth.uid())::text);