import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Wordmark } from "@/components/wordmark";
import { createAccount } from "@/lib/accounts.functions";
import { accountsQueryOptions, isAdminQueryOptions } from "@/lib/admin-data";
import { normalizeUsername, validatePassword, validateUsername } from "@/lib/username";

// The page is hidden from non-admins here; createAccount checks the admin role again on the server.
export const Route = createFileRoute("/_authenticated/accounts")({
  loader: async ({ context }) => {
    const isAdmin = await context.queryClient.ensureQueryData(
      isAdminQueryOptions(context.user.id),
    );
    if (!isAdmin) throw redirect({ to: "/admin" });
    await context.queryClient.ensureQueryData(accountsQueryOptions);
  },
  head: () => ({
    meta: [{ title: "帳號管理｜Linkhub" }, { name: "robots", content: "noindex" }],
  }),
  component: AccountsPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function AccountsPage() {
  const queryClient = useQueryClient();
  const { data: accounts } = useSuspenseQuery(accountsQueryOptions);
  const create = useServerFn(createAccount);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const mutation = useMutation({
    mutationFn: (input: { username: string; password: string }) => create({ data: input }),
    onSuccess: (result, variables) => {
      if (!result.ok) return void toast.error(result.error);
      toast.success(`已建立帳號 ${variables.username}`);
      setUsername("");
      setPassword("");
      void queryClient.invalidateQueries({ queryKey: accountsQueryOptions.queryKey });
    },
    onError: () => toast.error("建立帳號失敗，請稍後再試"),
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const name = normalizeUsername(username);
    const problem = validateUsername(name) ?? validatePassword(password);
    if (problem) return void toast.error(problem);
    mutation.mutate({ username: name, password });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
        <Wordmark />
        <Button asChild variant="outline" size="sm">
          <Link to="/admin">回到後台</Link>
        </Button>
      </header>
      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-5 pb-20">
        <section className="rounded-3xl border-2 border-foreground bg-card p-6 shadow-pop">
          <h1 className="text-2xl font-extrabold">建立新帳號</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            設定帳號與初始密碼後轉交給對方，對方登入後可以自行變更密碼。
          </p>
          <form onSubmit={onSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="account-username">帳號（username）</Label>
              <Input
                id="account-username"
                autoComplete="off"
                autoCapitalize="none"
                maxLength={30}
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="account-password">初始密碼</Label>
              <Input
                id="account-password"
                type="text"
                autoComplete="off"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "建立中…" : "建立帳號"}
              </Button>
            </div>
          </form>
        </section>

        <section className="rounded-3xl border-2 border-foreground bg-card p-6 shadow-pop">
          <h2 className="text-2xl font-extrabold">所有帳號（{accounts.length}）</h2>
          <ul className="mt-4 flex flex-col gap-2">
            {accounts.map((account) => (
              <li
                key={account.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border-2 border-foreground bg-background px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold">@{account.username ?? "（未設定）"}</p>
                  {account.display_name ? (
                    <p className="truncate text-sm text-muted-foreground">{account.display_name}</p>
                  ) : null}
                </div>
                {account.username ? (
                  <Link
                    to="/$username"
                    params={{ username: account.username }}
                    className="shrink-0 text-sm font-bold underline-offset-4 hover:underline"
                  >
                    查看頁面
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
