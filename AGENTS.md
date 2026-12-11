<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- The bio page UI lives in `src/components/bio-card.tsx` and is rendered by both the public page and the admin live preview. Why: the preview must always match what visitors see.
- A bio page's dark theme is applied by wrapping `BioCard` in the `.dark` class, never by page-level theme switching. Why: the admin UI stays in the app's look while the preview shows the owner's theme.
- Public bio pages are read on the server as an anonymous visitor (`src/lib/public-profile.server.ts`); the admin reads and writes its own rows from the browser client under RLS (`src/lib/admin-data.ts`). Why: public pages must be server-rendered for sharing, and owner access is enforced by the database.
- Username and link URL rules live in `src/lib/username.ts` and `src/lib/links.ts`, mirrored by CHECK constraints; change both together. Why: forms and database must agree.
- One auth subscriber only: `AuthProvider` in `src/hooks/use-auth.tsx`, mounted in `__root.tsx`. Why: extra listeners thrash the router and cache.
- User-facing copy is Traditional Chinese.
- Accounts have no real email: sign-in maps the username to a synthetic address via `accountEmail()` in `src/lib/username.ts`, public sign-up is disabled, and accounts are created only by server functions in `src/lib/accounts.functions.ts`. Why: the owner wants username + password only with closed registration.
- Roles live in `public.user_roles` and are checked with `has_role()`; the signup trigger makes the first account the admin. Why: the admin opens all other accounts.
