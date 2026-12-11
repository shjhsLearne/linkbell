import { useMutation } from "@tanstack/react-query";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Wordmark } from "@/components/wordmark";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { createFirstAccount, getSetupState } from "@/lib/accounts.functions";
import {
  accountEmail,
  normalizeUsername,
  validatePassword,
  validateUsername,
} from "@/lib/username";

export const Route = createFileRoute("/auth")({
  loader: () => getSetupState(),
  head: () => ({
    meta: [
      { title: "登入｜Linkhub" },
      { name: "description", content: "使用帳號與密碼登入 Linkhub，管理你的個人連結頁。" },
      { property: "og:title", content: "登入｜Linkhub" },
      { property: "og:description", content: "使用帳號與密碼登入 Linkhub，管理你的個人連結頁。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

async function signIn(username: string, password: string): Promise<boolean> {
  const { error } = await supabase.auth.signInWithPassword({
    email: accountEmail(username),
    password,
  });
  return !error;
}

function AuthPage() {
  const { hasAccounts } = Route.useLoaderData();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Already signed in (or just signed in): go straight to the admin.
  useEffect(() => {
    if (user) void navigate({ to: "/admin", replace: true });
  }, [user, navigate]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="mx-auto w-full max-w-6xl px-5 py-5">
        <Wordmark />
      </header>
      <main className="flex flex-1 items-start justify-center px-5 pt-8 pb-20 sm:pt-16">
        <div className="w-full max-w-md rounded-3xl border-2 border-foreground bg-card p-7 shadow-pop-lg">
          {hasAccounts ? <SignInForm /> : <FirstAccountForm />}
        </div>
      </main>
    </div>
  );
}

function SignInForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const name = normalizeUsername(username);
    if (!name || !password) {
      toast.error("請輸入帳號與密碼");
      return;
    }
    setBusy(true);
    const ok = await signIn(name, password);
    setBusy(false);
    if (!ok) toast.error("帳號或密碼錯誤");
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-extrabold">登入</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          使用管理者提供給你的帳號與密碼登入。
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="username">帳號（username）</Label>
        <Input
          id="username"
          autoComplete="username"
          autoCapitalize="none"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">密碼</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <Button type="submit" size="lg" disabled={busy}>
        {busy ? "登入中…" : "登入"}
      </Button>
      <p className="text-xs text-muted-foreground">
        忘記密碼或還沒有帳號？請聯絡平台管理者。
      </p>
    </form>
  );
}

function FirstAccountForm() {
  const router = useRouter();
  const createFirst = useServerFn(createFirstAccount);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const mutation = useMutation({
    mutationFn: (input: { username: string; password: string }) => createFirst({ data: input }),
    onSuccess: async (result, variables) => {
      if (!result.ok) {
        toast.error(result.error);
        void router.invalidate();
        return;
      }
      toast.success("管理者帳號已建立");
      const ok = await signIn(variables.username, variables.password);
      if (!ok) void router.invalidate();
    },
    onError: () => toast.error("建立帳號失敗，請稍後再試"),
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const name = normalizeUsername(username);
    const problem = validateUsername(name) ?? validatePassword(password);
    if (problem) {
      toast.error(problem);
      return;
    }
    if (password !== confirm) {
      toast.error("兩次輸入的密碼不一致");
      return;
    }
    mutation.mutate({ username: name, password });
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <div>
        <p className="inline-block rounded-full border-2 border-foreground bg-accent px-3 py-0.5 text-xs font-bold text-accent-foreground">
          首次設定
        </p>
        <h1 className="mt-3 text-3xl font-extrabold">建立管理者帳號</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          平台上還沒有任何帳號。第一個帳號會成為管理者，之後可以在後台替其他人開帳號。
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="new-username">帳號（username）</Label>
        <Input
          id="new-username"
          autoComplete="username"
          autoCapitalize="none"
          maxLength={30}
          value={username}
          onChange={(e) => setUsername(e.target.value.toLowerCase())}
        />
        <p className="text-xs text-muted-foreground">
          3–30 個小寫英文字母或數字，也會是你的公開頁面網址。
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="new-password">密碼</Label>
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="confirm-password">再次輸入密碼</Label>
        <Input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </div>
      <Button type="submit" size="lg" disabled={mutation.isPending}>
        {mutation.isPending ? "建立中…" : "建立管理者帳號"}
      </Button>
    </form>
  );
}
