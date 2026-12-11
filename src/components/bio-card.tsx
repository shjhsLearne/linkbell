import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

export type BioCardProps = {
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  theme: string;
  links: { id: string; title: string; url: string }[];
  /** Compact sizing for the phone preview frame. */
  compact?: boolean;
  className?: string;
};

function Avatar({ url, name, compact }: { url: string; name: string; compact: boolean }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [url]);
  const size = compact ? "size-20" : "size-24";
  const showImage = /^https?:\/\//i.test(url) && !broken;
  return (
    <div
      className={cn(
        size,
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-foreground bg-secondary shadow-pop",
      )}
    >
      {showImage ? (
        <img
          src={url}
          alt={`${name} 的頭像`}
          width={96}
          height={96}
          className="size-full object-cover"
          onError={() => setBroken(true)}
        />
      ) : (
        <span className="font-display text-3xl font-extrabold text-secondary-foreground">
          {(name.trim()[0] ?? "?").toUpperCase()}
        </span>
      )}
    </div>
  );
}

/** The bio page itself. The public page and the admin live preview both render this. */
export function BioCard({
  username,
  displayName,
  bio,
  avatarUrl,
  theme,
  links,
  compact = false,
  className,
}: BioCardProps) {
  const name = displayName.trim() || `@${username}`;
  return (
    <div
      className={cn(
        theme === "dark" && "dark",
        "flex min-h-full w-full flex-col items-center bg-background text-foreground",
        compact ? "px-5 py-10" : "px-5 py-14 sm:py-20",
        className,
      )}
    >
      <div className="flex w-full max-w-md flex-col items-center text-center">
        <Avatar url={avatarUrl} name={name} compact={compact} />
        <h1 className={cn("mt-5 font-extrabold break-words", compact ? "text-xl" : "text-2xl")}>
          {name}
        </h1>
        <p className="mt-1 text-sm font-medium text-muted-foreground">@{username}</p>
        {bio.trim() ? (
          <p className="mt-3 max-w-sm text-sm leading-relaxed whitespace-pre-line break-words">
            {bio}
          </p>
        ) : null}

        <ul className="mt-8 flex w-full flex-col gap-4">
          {links.map((link) => (
            <li key={link.id}>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full rounded-full border-2 border-foreground bg-card px-5 py-3.5 text-sm font-bold break-words text-card-foreground shadow-pop transition-all hover:translate-x-0.5 hover:translate-y-0.5 hover:bg-accent hover:text-accent-foreground hover:shadow-none"
              >
                {link.title || "未命名連結"}
              </a>
            </li>
          ))}
        </ul>

        {links.length === 0 ? (
          <p className="mt-2 rounded-2xl border-2 border-dashed border-foreground/40 px-5 py-6 text-sm text-muted-foreground">
            這裡還沒有任何連結
          </p>
        ) : null}
      </div>
    </div>
  );
}
