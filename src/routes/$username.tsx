import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { BioCard } from "@/components/bio-card";
import { RouteError } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { getPublicBio } from "@/lib/public-profile.functions";

const bioQueryOptions = (username: string) =>
  queryOptions({
    queryKey: ["public-bio", username] as const,
    queryFn: () => getPublicBio({ data: { username } }),
  });

export const Route = createFileRoute("/$username")({
  loader: async ({ context, params }) => {
    const bio = await context.queryClient.ensureQueryData(bioQueryOptions(params.username));
    if (!bio) throw notFound();
    return bio;
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "找不到頁面｜Linkhub" }, { name: "robots", content: "noindex" }] };
    }
    const { profile } = loaderData;
    const name = profile.display_name.trim() || `@${profile.username}`;
    const title = `${name}｜Linkhub`;
    const description = profile.bio.trim() || `${name} 的所有連結都在這裡。`;
    const image = /^https:\/\//i.test(profile.avatar_url) ? profile.avatar_url : null;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary" },
        ...(image
          ? [
              { property: "og:image", content: image },
              { name: "twitter:image", content: image },
            ]
          : []),
      ],
    };
  },
  component: PublicBioPage,
  errorComponent: RouteError,
  notFoundComponent: BioNotFound,
});

function PublicBioPage() {
  const { username } = Route.useParams();
  const { data } = useSuspenseQuery(bioQueryOptions(username));
  if (!data) return null;
  const { profile, links } = data;

  return (
    <div className={profile.theme === "dark" ? "dark" : undefined}>
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <main className="flex-1">
          <BioCard
            username={profile.username}
            displayName={profile.display_name}
            bio={profile.bio}
            avatarUrl={profile.avatar_url}
            theme={profile.theme}
            links={links}
          />
        </main>
        <footer className="pb-8 text-center text-xs text-muted-foreground">
          <Link to="/" className="font-bold underline-offset-4 hover:underline">
            Linkhub
          </Link>{" "}
          個人連結頁
        </footer>
      </div>
    </div>
  );
}

function BioNotFound() {
  const { username } = Route.useParams();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5">
      <div className="w-full max-w-md rounded-3xl border-2 border-foreground bg-card p-8 text-center shadow-pop-lg">
        <p className="font-display text-6xl font-extrabold text-primary">404</p>
        <h1 className="mt-4 text-2xl font-extrabold">這個頁面還沒有主人</h1>
        <p className="mt-3 text-sm leading-relaxed break-words text-muted-foreground">
          我們找不到「{username}」的頁面。可能是網址打錯了，或是這個帳號不存在。
        </p>
        <div className="mt-6">
          <Button asChild>
            <Link to="/">回到 Linkhub 首頁</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
