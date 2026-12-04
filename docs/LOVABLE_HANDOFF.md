# Lovable handoff — R&M Motors Manager

This document is the execution checklist for the Lovable workspace. The feature branch contains the product specification and framework-agnostic domain logic, but the database-backed workflows below are not complete until implemented and verified in the connected Supabase/Lovable environment.

## Non-negotiable project rules

- Follow `AGENTS.md`: Lovable owns database schema/migrations, generated Supabase files, AI gateway configuration and secrets.
- Do not edit generated files manually.
- Do not commit secrets or expose service-role keys or AI credentials to browser code.
- Preserve the existing permanent vehicle QR token and `/historial/$token` URL.
- Keep all tenant-owned rows isolated by `taller_id`, with RLS and server-side tenant validation.
- Never expose customer contact details, prices, payment state, internal notes, private diagnostics or employee-only data on public QR pages.
- Do not apply production migrations without backup, review and explicit deployment approval.

## Already present on the development branch

- Master product specification: `docs/RM_MOTORS_MASTER_SPEC.md`.
- Pure domain logic and unit tests:
  - `src/lib/garantias.ts` and `src/test/garantias.test.ts`
  - `src/lib/ordenes-trabajo.ts` and `src/test/ordenes-trabajo.test.ts`
  - `src/lib/presupuestos.ts` and `src/test/presupuestos.test.ts`
  - `src/lib/pagos.ts` and `src/test/pagos.test.ts`
  - `src/lib/auditoria.ts` and `src/test/auditoria.test.ts`
- Initial authenticated work-order list/create/status UI: `src/routes/_authenticated/panel/ordenes.tsx`.
- Existing public QR server function and page remain in place: `src/lib/historial.functions.ts` and `src/routes/historial.$token.tsx`.
- The current work-order route was repaired for literal escaped newline characters; still run lint/build/tests before merging.

## Required Lovable implementation

### A. Database schema and generated types

Design and apply reviewed migrations for:

1. Work-order repair lines with independent progress state, public description, private notes, responsible mechanic and ordering.
2. Work-order status history with actor, timestamp, previous/new state and tenant ownership.
3. Optional estimated completion date/time on the work order.
4. Workshop warranty presets (enabled/disabled, duration, label and terms).
5. Repair-level warranty certificates storing immutable issued terms, start/end dates, status, repair reference and tenant ownership. Support explicit no-warranty selection.
6. Repair evidence photos with storage path, caption, phase (before/during/after), uploader, upload timestamp, repair/warranty reference, tenant ID and customer-visible flag.
7. Customer warranty claims with certificate reference, customer description, optional customer uploads, review state, reviewer, timestamps and recorded decision rationale.
8. Audit events for sensitive state changes and claim decisions.

All tenant-owned tables must have tenant-safe RLS. Enforce same-tenant relationships across order, vehicle, repair line, certificate, evidence and claim, preferably with composite constraints where feasible plus server-side validation. Do not trust client-supplied `taller_id`.

### B. Existing work orders and QR page

- Preserve every existing vehicle `qr_token`; do not rotate or recreate tokens.
- Extend the existing `historial_publico` RPC and `getHistorialPublico` server function using an explicit public allowlist.
- Return the active order's current public progress first, followed by prior completed work.
- Include last status timestamp and ETA only when explicitly entered.
- Return public repair/warranty data and only photos explicitly marked customer-visible.
- Never include internal notes, private diagnostics, client contact data, employee details, quote values, totals or payment state.
- Add loading, empty, invalid-token and recoverable-error states without breaking old QR links.
- Keep the QR route read-only for public visitors.

### C. Private workshop workflows

- Add a repair-line editor to each order. Every repair line has its own state and can move through received, diagnosis, awaiting authorization, awaiting parts, repair, testing, ready for pickup and delivered.
- Add a status timeline with actor and timestamp.
- Do not allow an order to be delivered while required repair lines remain unfinished.
- Add ETA editing as an optional field; blank means no ETA displayed.
- Add warranty configuration to each repair line: preset, custom duration/date or explicit no warranty.
- Snapshot the exact terms and duration into the issued certificate. Editing a workshop preset later must not change previously issued certificates.
- Show warranty status using the tested domain functions in `src/lib/garantias.ts`.

### D. Photos and warranty claims

- Use a private Supabase Storage bucket. Uploads must be authorized and tenant-scoped.
- Allow multiple immutable before/during/after photos for each repair line. Never overwrite an existing evidence record; add a new record instead.
- Strip EXIF metadata before any customer-facing publication. Keep original evidence private.
- Only explicitly selected photos can be displayed publicly; use short-lived signed URLs if appropriate.
- Add a QR action to request a review for a specific warranty certificate.
- Customer submission must accept a description and optional photos, with rate limiting/abuse protection.
- Private claim inbox states: pending review, under evaluation, accepted, rejected.
- A human workshop user must record the decision and technical rationale. AI must never approve or reject claims automatically.
- Third-party intervention terms must be limited to damage caused or contributed to by that intervention, not an automatic cancellation of unrelated warranties. Validate wording against applicable Argentine consumer law.

### E. Quote and payment integration

- Integrate `src/lib/presupuestos.ts` with the existing quote editor and print template.
- VAT and manual discount remain independently selectable; preserve the current print design.
- Confirm the VAT/discount calculation base with the product specification before wiring totals.
- Integrate `src/lib/pagos.ts` with cash/payment screens; distinguish active from annulled payments and calculate partial balance/credit.
- Keep all money calculations in integer minor units or a consistent decimal-safe strategy; never use floating point for persisted currency without explicit rounding rules.

### F. AI assistant — R&M AI

- Use Lovable's server-side AI gateway as required by `AGENTS.md`; never expose `LOVABLE_API_KEY` in client bundles.
- Internal staff only for the first release. Respect role permissions and tenant isolation before retrieving any context.
- Offer diagnostic hypotheses, not definitive diagnoses. Clearly separate measured facts from hypotheses and ask for missing measurements.
- Generate quote drafts, order summaries and pending-task summaries. Require explicit human confirmation before persisting prices, discounts, taxes or sending messages.
- AI may organize warranty evidence but must never decide a claim.
- Add provider/configuration status, timeouts, rate limits, cost controls and graceful fallback. Missing AI credentials must not disable the rest of the app.
- Redact unnecessary personal data from prompts and logs.

### G. Verification and release gates

Run and fix:
- `npm test`
- `npm run lint`
- `npm run build`

Then verify in a non-production Supabase environment:
- RLS cross-tenant tests for every new table and storage object.
- Old QR links still resolve to the same vehicle.
- Public QR responses contain no private fields.
- Active order progress and historical work are ordered correctly.
- Warranty expiry includes the final valid day in the workshop's local date.
- Editing a preset does not mutate issued certificates.
- Customer uploads cannot access private evidence or another tenant's files.
- Warranty claims require a human decision and record a full audit trail.
- Android/mobile and desktop layouts.

Do not merge or deploy until all release gates pass. Provide the user with a short list of any remaining secrets, connector permissions or production actions that require their explicit approval.
