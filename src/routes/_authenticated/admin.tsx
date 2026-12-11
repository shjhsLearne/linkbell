import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, ExternalLink, Plus, Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { BioCard } from "@/components/bio-card";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Wordmark } from "@/components/wordmark";
import { supabase } from "@/integrations/supabase/client";
import { adminQueryOptions, isAdminQueryOptions, type LinkRow } from "@/lib/admin-data";
import { normalizeUrl } from "@/lib/links";
import { validatePassword } from "@/lib/username";

export const Route = createFileRoute("/_authenticated/admin")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(adminQueryOptions(context.user.id));
  },
  head: () => ({
    meta: [{ title: "管理後台｜Linkhub" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const CARD = "rounded-3xl border-2 border-foreground bg-card p-5 shadow-pop sm:p-6";

function AdminPage() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const options = adminQueryOptions(user.id);
  const { data } = useSuspenseQuery(options);
  const { data: isAdmin } = useQuery(isAdminQueryOptions(user.id));
  const username = data.profile.username ?? "";

  // Profile edits stay in a draft so the preview follows every keystroke before saving.
  const [draft, setDraft] = useState(() => ({
    display_name: data.profile.display_name,
    bio: data.profile.bio,
    avatar_url: data.profile.avatar_url,
    theme: data.profile.theme,
  }));
  const [savingProfile, setSavingProfile] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newUrl, setNewUrl] = useState("");

  const setLinks = (update: (links: LinkRow[]) => LinkRow[]) => {
    queryClient.setQueryData(options.queryKey, (old) =>
      old ? { ...old, links: update(old.links) } : old,
    );
  };
  const fail = (message: string) => {
    toast.error(message);
    void queryClient.invalidateQueries({ queryKey: options.queryKey });
  };

  const addLink = async (event: FormEvent) => {
    event.preventDefault();
    const title = newTitle.trim();
    const url = normalizeUrl(newUrl);
    if (!title) return void toast.error("請輸入連結標題");
    if (!url) return void toast.error("請輸入有效的網址，例如 example.com");
    const position = data.links.reduce((max, link) => Math.max(max, link.position), -1) + 1;
    const { data: created, error } = await supabase
      .from("links")
      .insert({ user_id: user.id, title, url, position })
      .select("*")
      .single();
    if (error) return fail("新增連結失敗");
    setLinks((links) => [...links, created]);
    setNewTitle("");
    setNewUrl("");
  };

  const patchLink = async (id: string, patch: Partial<Pick<LinkRow, "title" | "url" | "is_active">>) => {
    setLinks((links) => links.map((link) => (link.id === id ? { ...link, ...patch } : link)));
    const { error } = await supabase.from("links").update(patch).eq("id", id);
    if (error) fail("儲存連結失敗");
  };

  const removeLink = async (id: string) => {
    setLinks((links) => links.filter((link) => link.id !== id));
    const { error } = await supabase.from("links").delete().eq("id", id);
    if (error) fail("刪除連結失敗");
  };

  const moveLink = async (index: number, direction: -1 | 1) => {
    const next = [...data.links];
    const a = next[index];
    const b = next[index + direction];
    if (!a || !b) return;
    next[index] = b;
    next[index + direction] = a;
    const before = new Map(data.links.map((link) => [link.id, link.position]));
    const ordered = next.map((link, i) => ({ ...link, position: i }));
    setLinks(() => ordered);
    const results = await Promise.all(
      ordered
        .filter((link) => before.get(link.id) !== link.position)
        .map((link) => supabase.from("links").update({ position: link.position }).eq("id", link.id)),
    );
    if (results.some((result) => result.error)) fail("調整順序失敗");
  };

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    const avatar = draft.avatar_url.trim() ? normalizeUrl(draft.avatar_url) : "";
    if (avatar === null) return void toast.error("頭像網址不是有效的網址");
    setSavingProfile(true);
    const patch = { ...draft, display_name: draft.display_name.trim(), avatar_url: avatar };
    const { data: saved, error } = await supabase
      .from("profiles")
      .update(patch)
      .eq("id", user.id)
      .select("*")
      .single();
    setSavingProfile(false);
    if (error) return void toast.error("儲存個人資料失敗");
    queryClient.setQueryData(options.queryKey, (old) => (old ? { ...old, profile: saved } : old));
    setDraft((d) => ({ ...d, avatar_url: avatar, display_name: patch.display_name }));
    toast.success("個人資料已儲存");
  };

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5">
        <Wordmark />
        <div className="flex flex-wrap items-center gap-2">
          {username ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/$username" params={{ username }} target="_blank">
                查看公開頁面 <ExternalLink />
              </Link>
            </Button>
          ) : null}
          {isAdmin ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/accounts">帳號管理</Link>
            </Button>
          ) : null}
          <Button variant="ghost" size="sm" onClick={signOut}>
            登出
          </Button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-5 pb-20 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-8">
          <section className={CARD} aria-labelledby="links-heading">
            <h2 id="links-heading" className="text-2xl font-extrabold">
              連結管理
            </h2>
            <form onSubmit={addLink} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <Input
                aria-label="新連結標題"
                placeholder="連結標題"
                maxLength={80}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
              <Input
                aria-label="新連結網址"
                placeholder="example.com"
                inputMode="url"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
              />
              <Button type="submit">
                <Plus /> 新增連結
              </Button>
            </form>

            {data.links.length === 0 ? (
              <p className="mt-6 rounded-2xl border-2 border-dashed border-foreground/40 px-4 py-6 text-center text-sm text-muted-foreground">
                還沒有連結，先在上方新增第一個吧。
              </p>
            ) : (
              <ul className="mt-6 flex flex-col gap-3">
                {data.links.map((link, index) => (
                  <LinkItem
                    key={link.id}
                    link={link}
                    isFirst={index === 0}
                    isLast={index === data.links.length - 1}
                    onLive={(patch) =>
                      setLinks((links) =>
                        links.map((l) => (l.id === link.id ? { ...l, ...patch } : l)),
                      )
                    }
                    onSave={(patch) => void patchLink(link.id, patch)}
                    onDelete={() => void removeLink(link.id)}
                    onMove={(direction) => void moveLink(index, direction)}
                  />
                ))}
              </ul>
            )}
          </section>

          <section className={CARD} aria-labelledby="profile-heading">
            <h2 id="profile-heading" className="text-2xl font-extrabold">
              個人資料
            </h2>
            <form onSubmit={saveProfile} className="mt-4 flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="display-name">顯示名稱</Label>
                <Input
                  id="display-name"
                  maxLength={60}
                  value={draft.display_name}
                  onChange={(e) => setDraft({ ...draft, display_name: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="bio">簡介</Label>
                <Textarea
                  id="bio"
                  rows={3}
                  maxLength={200}
                  value={draft.bio}
                  onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="avatar-url">頭像網址</Label>
                <Input
                  id="avatar-url"
                  inputMode="url"
                  placeholder="https://…"
                  value={draft.avatar_url}
                  onChange={(e) => setDraft({ ...draft, avatar_url: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">頁面主題</span>
                <div className="flex gap-2">
                  {[
                    { value: "light", label: "淺色" },
                    { value: "dark", label: "深色" },
                  ].map((theme) => (
                    <Button
                      key={theme.value}
                      type="button"
                      size="sm"
                      variant={draft.theme === theme.value ? "default" : "outline"}
                      aria-pressed={draft.theme === theme.value}
                      onClick={() => setDraft({ ...draft, theme: theme.value })}
                    >
                      {theme.label}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <Button type="submit" disabled={savingProfile}>
                  {savingProfile ? "儲存中…" : "儲存個人資料"}
                </Button>
              </div>
            </form>
          </section>

          <PasswordSection />
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start" aria-label="手機即時預覽">
          <p className="mb-3 text-center text-sm font-bold">即時預覽</p>
          <div className="mx-auto w-[300px] overflow-hidden rounded-[2.5rem] border-[10px] border-foreground shadow-pop-lg">
            <div className="h-[580px] overflow-y-auto">
              <BioCard
                username={username}
                displayName={draft.display_name}
                bio={draft.bio}
                avatarUrl={draft.avatar_url}
                theme={draft.theme}
                links={data.links.filter((link) => link.is_active)}
                compact
              />
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}

function LinkItem({
  link,
  isFirst,
  isLast,
  onLive,
  onSave,
  onDelete,
  onMove,
}: {
  link: LinkRow;
  isFirst: boolean;
  isLast: boolean;
  onLive: (patch: { title: string }) => void;
  onSave: (patch: { title?: string; url?: string; is_active?: boolean }) => void;
  onDelete: () => void;
  onMove: (direction: -1 | 1) => void;
}) {
  const [title, setTitle] = useState(link.title);
  const [url, setUrl] = useState(link.url);
  const saved = useRef({ title: link.title, url: link.url });

  const commit = () => {
    const nextTitle = title.trim();
    const nextUrl = normalizeUrl(url);
    if (!nextTitle || !nextUrl) {
      toast.error("標題不可空白，網址需為有效的網站位址");
      setTitle(saved.current.title);
      setUrl(saved.current.url);
      onLive({ title: saved.current.title });
      return;
    }
    setUrl(nextUrl);
    if (nextTitle === saved.current.title && nextUrl === saved.current.url) return;
    saved.current = { title: nextTitle, url: nextUrl };
    onSave({ title: nextTitle, url: nextUrl });
  };

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border-2 border-foreground bg-background p-3">
      <div className="flex flex-col gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8"
          aria-label={`上移「${link.title}」`}
          disabled={isFirst}
          onClick={() => onMove(-1)}
        >
          <ArrowUp />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8"
          aria-label={`下移「${link.title}」`}
          disabled={isLast}
          onClick={() => onMove(1)}
        >
          <ArrowDown />
        </Button>
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <Input
          aria-label="連結標題"
          maxLength={80}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            onLive({ title: e.target.value });
          }}
          onBlur={commit}
        />
        <Input
          aria-label="連結網址"
          inputMode="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onBlur={commit}
        />
      </div>
      <div className="flex flex-col items-center gap-2">
        <Switch
          aria-label={`顯示「${link.title}」`}
          checked={link.is_active}
          onCheckedChange={(checked) => onSave({ is_active: checked })}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`刪除「${link.title}」`}
          onClick={onDelete}
        >
          <Trash2 />
        </Button>
      </div>
    </li>
  );
}

function PasswordSection() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = validatePassword(next);
    if (!current) return void toast.error("請輸入目前的密碼");
    if (problem) return void toast.error(problem);
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: next, current_password: current });
    setBusy(false);
    if (error) return void toast.error("變更密碼失敗，請確認目前的密碼是否正確");
    setCurrent("");
    setNext("");
    toast.success("密碼已變更");
  };

  return (
    <section className={CARD} aria-labelledby="password-heading">
      <h2 id="password-heading" className="text-2xl font-extrabold">
        變更密碼
      </h2>
      <form onSubmit={onSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="current-password">目前的密碼</Label>
          <Input
            id="current-password"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="next-password">新密碼</Label>
          <Input
            id="next-password"
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" variant="outline" disabled={busy}>
            {busy ? "變更中…" : "變更密碼"}
          </Button>
        </div>
      </form>
    </section>
  );
}
