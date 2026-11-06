<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

<!-- PROJECT:BEGIN -->
> [!IMPORTANT]
> The backend is the user's own external Supabase project (not Lovable Cloud).
> All persistence and authentication go through Supabase via TanStack server
> functions; keep application roles in their own table, separate from profile
> data. Never introduce Supabase Edge Functions, mock datasets, or
> localStorage-backed state as a substitute for the database.
>
> Server functions that the browser calls live under `src/functions/` (never
> `src/server/`, which the framework blocks from client imports), and role or
> permission rules that the interface follows are kept as pure helpers under
> `src/lib/` so they can be tested.
<!-- PROJECT:END -->

- Publishing decisions, stock deductions, royalty calculations and payments are atomic database operations with caller checks; public RPC wrappers invoke private-schema implementations to avoid exposing privileged helpers.
- Royalty statements snapshot sales totals and rates; overlapping periods and later sales inside statement periods are blocked so paid statements cannot silently change.
- Contracts use explicit author ownership validated against protected Author role rows; never infer private contract access solely from sharing a book.
- Catalog updates compare the originally loaded stock atomically before saving, so stale edit forms cannot undo recorded sales.

