import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type LinkRow = Database["public"]["Tables"]["links"]["Row"];
export type AdminData = { profile: ProfileRow; links: LinkRow[] };

/** The signed-in person's own profile and all their links, hidden ones included. Browser only. */
export const adminQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["admin", userId] as const,
    queryFn: async (): Promise<AdminData> => {
      const existing = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
      if (existing.error) throw existing.error;
      let profile = existing.data;
      if (!profile) {
        const created = await supabase.from("profiles").insert({ id: userId }).select("*").single();
        if (created.error) throw created.error;
        profile = created.data;
      }
      const links = await supabase
        .from("links")
        .select("*")
        .eq("user_id", userId)
        .order("position", { ascending: true });
      if (links.error) throw links.error;
      return { profile, links: links.data };
    },
  });

export const isAdminQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["is-admin", userId] as const,
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
      if (error) throw error;
      return Boolean(data);
    },
  });

export const accountsQueryOptions = queryOptions({
  queryKey: ["accounts"] as const,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, username, display_name, created_at")
      .order("created_at", { ascending: true });
    if (error) throw error;
    return data;
  },
});
