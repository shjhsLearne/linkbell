CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE,
  display_name text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  avatar_url text NOT NULL DEFAULT '',
  theme text NOT NULL DEFAULT 'light',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_username_format CHECK (username ~ '^[a-z0-9]{3,30}$'),
  CONSTRAINT profiles_username_not_reserved CHECK (username NOT IN ('admin','auth','api','setup','login','signup','register','settings','dashboard','about','help','support','terms','privacy','www','app','static','assets','public')),
  CONSTRAINT profiles_theme_valid CHECK (theme IN ('light','dark')),
  CONSTRAINT profiles_display_name_length CHECK (char_length(display_name) <= 60),
  CONSTRAINT profiles_bio_length CHECK (char_length(bio) <= 200),
  CONSTRAINT profiles_avatar_url_valid CHECK (avatar_url = '' OR (avatar_url ~* '^https?://' AND char_length(avatar_url) <= 2000))
);

GRANT SELECT ON public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read profiles" ON public.profiles
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Users insert own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Users delete own profile" ON public.profiles
  FOR DELETE TO authenticated USING (id = (select auth.uid()));

CREATE TABLE public.links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  url text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT links_title_length CHECK (char_length(title) BETWEEN 1 AND 80),
  CONSTRAINT links_url_valid CHECK (url ~* '^https?://' AND char_length(url) <= 2000)
);

CREATE INDEX links_user_id_position_idx ON public.links (user_id, position);

GRANT SELECT ON public.links TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.links TO authenticated;
GRANT ALL ON public.links TO service_role;

ALTER TABLE public.links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Visitors read active links" ON public.links
  FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "Signed-in users read active or own links" ON public.links
  FOR SELECT TO authenticated USING (is_active = true OR user_id = (select auth.uid()));
CREATE POLICY "Users insert own links" ON public.links
  FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users update own links" ON public.links
  FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete own links" ON public.links
  FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Creates the profile row on signup. A requested username that is invalid,
-- reserved or taken is dropped so signup never fails because of it.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  wanted text := nullif(lower(trim(coalesce(NEW.raw_user_meta_data->>'username', ''))), '');
BEGIN
  BEGIN
    INSERT INTO public.profiles (id, username) VALUES (NEW.id, wanted)
    ON CONFLICT (id) DO NOTHING;
  EXCEPTION WHEN unique_violation OR check_violation THEN
    INSERT INTO public.profiles (id) VALUES (NEW.id)
    ON CONFLICT (id) DO NOTHING;
  END;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();