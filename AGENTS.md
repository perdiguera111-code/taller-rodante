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
- Multi-tenant isolation: every business table has `taller_id` defaulting to `public.mi_taller_id()`, and RLS policies compare against it. Why: strict per-workshop data separation.
- Roles (dueno, mecanico) live in `public.user_roles` checked via `has_role(user, taller, role)`; never on perfiles_usuarios. Why: prevents privilege escalation.
- Workshop creation goes through the `crear_taller` RPC (creates taller + perfil + dueño role atomically); tables have no INSERT grant for talleres/perfiles. Why: users cannot attach themselves to other workshops.
- Logos live in the private `logos` bucket under `<user_id>/`; `talleres.logo_url` stores the path and the UI uses signed URLs. Why: workspace blocks public buckets.
- Signed-in app lives under `src/routes/_authenticated/panel/*`; `/configurar` is the onboarding step when the user has no taller. Why: single gate for auth + onboarding.
- UI copy is Spanish (Argentina, voseo).
