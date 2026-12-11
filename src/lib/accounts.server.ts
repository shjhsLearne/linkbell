import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { accountEmail } from "./username";

export type AccountResult = { ok: true } | { ok: false; error: string };

export async function countAccounts(): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from("profiles")
    .select("id", { count: "exact", head: true });
  if (error) throw new Error("Could not count accounts");
  return count ?? 0;
}

/**
 * Creates an account. Callers must have verified who is asking first.
 * With mustBeFirst, the account is kept only if the database made it the admin,
 * which it does for exactly one account.
 */
export async function createAccountRecord(
  username: string,
  password: string,
  options: { mustBeFirst: boolean },
): Promise<AccountResult> {
  const taken = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();
  if (taken.error) throw new Error("Could not check username");
  if (taken.data) return { ok: false, error: "這個 username 已經有人使用了" };

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: accountEmail(username),
    password,
    email_confirm: true,
    user_metadata: { username },
  });
  if (error || !data.user) {
    console.error("[accounts] createUser failed:", error?.code ?? "unknown");
    if (error?.code === "email_exists") return { ok: false, error: "這個 username 已經有人使用了" };
    if (error?.code === "weak_password") {
      return { ok: false, error: "這組密碼太容易被猜到，請換一組更安全的密碼" };
    }
    return { ok: false, error: "建立帳號失敗，請稍後再試" };
  }
  const userId = data.user.id;

  const profile = await supabaseAdmin
    .from("profiles")
    .select("username")
    .eq("id", userId)
    .maybeSingle();
  if (profile.data?.username !== username) {
    await supabaseAdmin.auth.admin.deleteUser(userId);
    return { ok: false, error: "這個 username 已經有人使用了" };
  }

  if (options.mustBeFirst) {
    const role = await supabaseAdmin
      .from("user_roles")
      .select("id")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();
    if (!role.data) {
      await supabaseAdmin.auth.admin.deleteUser(userId);
      return { ok: false, error: "已經有管理者帳號了，請直接登入" };
    }
  }

  return { ok: true };
}
