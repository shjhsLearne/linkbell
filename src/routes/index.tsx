import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Eye, Link2, Smartphone } from "lucide-react";

import { BioCard } from "@/components/bio-card";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/wordmark";
import { useAuth } from "@/hooks/use-auth";

const TITLE = "Linkhub｜一個連結，放進你的全部";
const DESCRIPTION =
  "Linkhub 讓你把所有重要連結整理成一個漂亮的個人頁面，一個網址就能分享全部。";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const DEMO_LINKS = [
  { id: "1", title: "我的最新作品集", url: "https://example.com" },
  { id: "2", title: "訂閱電子報", url: "https://example.com" },
  { id: "3", title: "Instagram", url: "https://example.com" },
  { id: "4", title: "預約合作洽談", url: "https://example.com" },
];

const FEATURES = [
  {
    icon: Link2,
    title: "一個網址，全部連結",
    body: "把作品、社群、商店都收進同一頁，放在個人簡介裡就夠了。",
  },
  {
    icon: Eye,
    title: "邊改邊看",
    body: "在後台調整連結與個人資料，右側手機畫面會立刻跟著變。",
  },
  {
    icon: Smartphone,
    title: "為手機而生",
    body: "頁面以手機瀏覽為主，訪客點開就是清楚好按的大按鈕。",
  },
];

function Index() {
  const { user, ready } = useAuth();
  const signedIn = ready && user !== null;

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Wordmark />
        <Button asChild variant="outline">
          {signedIn ? <Link to="/admin">前往後台</Link> : <Link to="/auth">登入</Link>}
        </Button>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-20">
        <section className="grid items-center gap-12 pt-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:pt-16">
          <div>
            <p className="inline-block rounded-full border-2 border-foreground bg-accent px-4 py-1 text-sm font-bold text-accent-foreground">
              你的個人連結頁
            </p>
            <h1 className="mt-6 text-5xl leading-[1.05] font-extrabold sm:text-6xl lg:text-7xl">
              一個連結，
              <br />
              放進你的<span className="bg-primary px-2 text-primary-foreground">全部</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Linkhub 把你想分享的每個網址整理成一頁。貼在社群簡介裡，訪客一點就能找到你的一切。
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button asChild size="lg">
                {signedIn ? (
                  <Link to="/admin">
                    前往後台 <ArrowRight />
                  </Link>
                ) : (
                  <Link to="/auth">
                    登入並編輯我的頁面 <ArrowRight />
                  </Link>
                )}
              </Button>
              <p className="text-sm text-muted-foreground">目前採邀請制，帳號由管理者開通。</p>
            </div>
          </div>

          <div className="mx-auto w-[300px] -rotate-2 overflow-hidden rounded-[2.5rem] border-[10px] border-foreground bg-background shadow-pop-lg">
            <div className="h-[560px] overflow-hidden" aria-label="範例頁面">
              <BioCard
                username="anan"
                displayName="安安 An"
                bio="插畫家・偶爾寫字。這裡是我所有的連結。"
                avatarUrl=""
                theme="light"
                links={DEMO_LINKS}
                compact
              />
            </div>
          </div>
        </section>

        <section className="mt-20 grid gap-6 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="rounded-3xl border-2 border-foreground bg-card p-6 shadow-pop"
            >
              <div className="flex size-11 items-center justify-center rounded-full border-2 border-foreground bg-secondary text-secondary-foreground">
                <feature.icon className="size-5" />
              </div>
              <h2 className="mt-4 text-xl font-bold">{feature.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.body}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
