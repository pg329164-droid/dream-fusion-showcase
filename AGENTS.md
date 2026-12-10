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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Products load from the Cloud `products` table via `productsQuery` (src/lib/products.ts); never hardcode catalog data.
- Admin checks use `user_roles` + `has_role`; owner admin is granted by a trigger on email confirmation.
- Product images for seeded items are served from public/products/.
- Editable site copy (brand name, banner, footer) lives in the Cloud `site_settings` key/value table via `settingsQuery` (src/lib/settings.ts); admins edit it on /admin.
- Uploaded photos go to the private `site-images` bucket (workspace blocks public buckets); store a 10-year signed URL as the image link.
- Homepage and shop share CollectionBanner with site settings and the bundled fallback photo so admin photo edits appear consistently.
- Editorial collection panels and expanded navigation use existing catalog photos and colour filters so no unavailable categories are advertised.
