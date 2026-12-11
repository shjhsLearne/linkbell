import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

export type PublicBio = {
  profile: {
    username: string;
    display_name: string;
    bio: string;
    avatar_url: string;
    theme: string;
  };
  links: { id: string; title: string; url: string }[];
};

/** Reads one public bio page as an anonymous visitor, so RLS returns only active links. */
export async function fetchPublicBio(username: string): Promise<PublicBio | null> {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const supabase = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      // Opaque sb_ keys aren't JWTs; send only apikey, not the default Authorization bearer.
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, username, display_name, bio, avatar_url, theme")
    .eq("username", username)
    .maybeSingle();
  if (error) throw new Error("Could not load profile");
  if (!profile || !profile.username) return null;

  const { data: links, error: linksError } = await supabase
    .from("links")
    .select("id, title, url")
    .eq("user_id", profile.id)
    .eq("is_active", true)
    .order("position", { ascending: true });
  if (linksError) throw new Error("Could not load links");

  return {
    profile: {
      username: profile.username,
      display_name: profile.display_name,
      bio: profile.bio,
      avatar_url: profile.avatar_url,
      theme: profile.theme,
    },
    links: links ?? [],
  };
}
