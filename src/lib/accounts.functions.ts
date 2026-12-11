import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { countAccounts, createAccountRecord, type AccountResult } from "./accounts.server";
import { normalizeUsername, validatePassword, validateUsername } from "./username";

const credentials = z.object({ username: z.string().max(100), password: z.string().max(200) });

function checkInput(data: { username: string; password: string }): string | null {
  return validateUsername(normalizeUsername(data.username)) ?? validatePassword(data.password);
}

/** Public: tells the sign-in page whether the first (admin) account still has to be created. */
export const getSetupState = createServerFn({ method: "GET" }).handler(async () => {
  return { hasAccounts: (await countAccounts()) > 0 };
});

/** Public, but only works while the platform has no account at all. */
export const createFirstAccount = createServerFn({ method: "POST" })
  .inputValidator((d) => credentials.parse(d))
  .handler(async ({ data }): Promise<AccountResult> => {
    const problem = checkInput(data);
    if (problem) return { ok: false, error: problem };
    if ((await countAccounts()) > 0) return { ok: false, error: "已經有管理者帳號了，請直接登入" };
    return createAccountRecord(normalizeUsername(data.username), data.password, {
      mustBeFirst: true,
    });
  });

/** Admins only: opens an account for someone else. */
export const createAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => credentials.parse(d))
  .handler(async ({ data, context }): Promise<AccountResult> => {
    const { data: isAdmin, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (error || !isAdmin) return { ok: false, error: "只有管理者可以建立帳號" };
    const problem = checkInput(data);
    if (problem) return { ok: false, error: problem };
    return createAccountRecord(normalizeUsername(data.username), data.password, {
      mustBeFirst: false,
    });
  });
