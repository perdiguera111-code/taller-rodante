# R&M Motors Manager — Master specification and implementation plan

This document is the product baseline for R&M Motors Manager. It is a multi-tenant automotive workshop management SaaS. R&M Motors is the first workshop tenant; each future workshop must have isolated data, users, branding, settings and subscription state.

## Non-negotiable safeguards
- Preserve all existing working features, especially vehicle QR links/public history and the current quote print layout.
- Never delete or overwrite production data as part of a code change.
- Do not apply database migrations to the live Supabase project without a verified backup, migration review and explicit deployment step.
- Enforce tenant isolation in both database policies and server-side operations; never trust a client-supplied tenant identifier.
- Keep public QR history limited to explicitly public vehicle/repair information. Never expose customer contact data, prices, internal notes, diagnostics or employee-only content.
- New features must persist to Supabase and be tested; UI-only placeholders are not complete features.

## Product modules

### 1. Workshop profile and branding
Per-workshop name, logo, slogan, phone/WhatsApp, address, tax details, currency, labor/parts pricing defaults, terms and document branding. Printouts use the tenant's own identity. R&M Motors initial brand: modern red/black/silver; multi-brand with Toyota highlighted; slogan “Donde la pasión y la confianza se encuentran”.

### 2. Accounts, staff and permissions
Google sign-in in addition to supported login methods; owner and employee accounts; employee name, specialty and active/inactive state; roles and granular permissions; mechanics/electricians/diagnostics specialties; assign one responsible technician and collaborators to each job/order. Deactivation must preserve historical attribution. Record who created, edited, approved, closed or delivered records.

### 3. Customers and vehicles
Customer contact details; multiple vehicles per customer; make, model, year, registration/plate, engine, VIN and odometer; search by customer, plate and phone; complete repair, quote, work-order and diagnostic history; maintenance reminders.

### 4. Quotes
Create from customer + vehicle; dynamic repair/labor lines; parts/material lines with quantity, unit price and supplier (workshop/customer); subtotals and totals; save, edit, search and status lifecycle (pending, approved, rejected, expired); convert approved quote to work order.
- Automatic labor bonus eligibility: at least 4 repair jobs and labor subtotal at least ARS 300,000. Apply 10% only when all jobs are completed or exactly one remains unfinished. No bonus with two or more unfinished jobs. Calculate from work actually completed, not merely quoted. Keep this rule configurable/internal; do not print explanatory rationale.
- VAT: independent checkbox; selectable percentage; calculate and print only when enabled.
- Manual discount: independent checkbox and percentage; calculate and print only when enabled.
- VAT, manual discount and automatic bonus must remain independently controlled and persist when quotes are edited. Recalculate totals consistently. The calculation order/base for VAT versus discount must be explicitly defined before coding; do not silently assume a tax treatment.
- Preserve the existing quote print design exactly; add only the requested conditional values/fields without redesigning it.

### 5. Work orders
Create from approved quote or directly; sequential number; customer/vehicle; entry odometer/date/estimated delivery; assigned technician/collaborators; dynamic repair jobs, each with its own status; internal notes; parts used; progress; general states: received, diagnosis, repair, waiting for parts, completed, delivered. Keep full status history. Independent print action and template.

### 6. Printing and documents
Keep the original quote print template unchanged in appearance. Populate tenant branding, customer/vehicle, job lines, totals, materials in two columns and supplier indicators. Show automatic bonus, VAT and manual discount only when applicable/enabled. Quote and work-order printing are separate. A work-order design must be based on an approved template, not guessed.

### 7. Automotive diagnostics
Store ECU scan results, DTC codes/descriptions, live data, electrical measurements, tests, components checked/failed, final diagnosis, recommended repairs, photos/files and links to vehicle, quote and work order. Preserve diagnostic history per vehicle.

### 8. Parts and inventory
Part catalog/code/supplier/cost/sale price/current and minimum stock; low-stock alerts; suppliers; automatic deduction for parts consumed on orders; stock in/out/adjustment movements with audit history; search.

### 9. Calendar and appointments
Monthly/weekly calendar; appointments linked to customer, vehicle, order and technician; pending/confirmed/in progress/completed/canceled statuses; customer reminders; technician/day views.

### 10. Dashboard and reports
Active orders, daily/weekly/monthly income, pending quotes, order statuses, vehicles served, most-used parts, employee performance, date-filtered reports and export.

### 11. Cash, payments and subscriptions
Daily cash register; income/expenses; payments linked to quote/order; cash/transfer/card/other methods; partial payments, customer balances and receipts. Workshop subscription lifecycle, activation/suspension and overdue state. Subscription pricing is configuration, not hard-coded UI text.

### 12. Multi-workshop SaaS
Each workshop is a tenant with isolated customers, vehicles, staff, orders, quotes, inventory, diagnostics, cash and settings. Use tenant_id/taller_id consistently; enforce isolation with RLS and server-side validation. New workshops can register and manage their own identity. Migrate existing R&M records safely.

### 13. Platform administration
Restricted global admin area to register/list workshops, inspect subscription status, overdue accounts, plans, activate/suspend access and review platform health. This role must never be available to ordinary workshop users.

### 14. Security and audit
Authentication, authorization, tenant-scoped RLS, protected sessions, least-privilege roles, audit trail and protection against cross-tenant references. Validate foreign-key relationships belong to the same tenant, not just that a row is individually visible.

### 15. Architecture and delivery
Supabase database/auth, GitHub source control, Lovable integration, online deployment, scalable modular architecture, future synchronization and safe migration path. Keep schema and migrations versioned.

### 16. Public workshop page and customer access
Public workshop profile/services, WhatsApp contact, appointment requests and service modes (at workshop, home visit, roadside assistance). Private requests must appear in the workshop's authenticated panel with status management.

### 17. QR vehicle history, live repair tracking and repair warranties
Unique QR token per vehicle. The same permanent QR opens the public vehicle page with both the repair status of the current active work order and the vehicle's repair history/warranties. Do not generate a new QR for each work order; keep the existing token and URL working.
- When a work order is opened for a vehicle, the QR public page must automatically show the current repair status prominently, without requiring the customer to contact the workshop.
- Public status lifecycle: "Vehículo recibido", "En diagnóstico", "Esperando autorización", "Esperando repuestos", "En reparación", "En pruebas", "Listo para retirar" and "Entregado". The workshop updates the status from its private panel; the QR page reflects the latest saved status.
- Show the date/time of the latest status update and, when the workshop has entered one, an estimated completion/ready date. Do not invent an ETA or promise a delivery time when none was provided.
- Show the active work order's public progress first. Keep previous completed work orders in the vehicle history, with their dates and public repair descriptions. If there is no active work order, show the most recent completed/ delivered state and the repair history.
- Status changes should be recorded as a timeline so the workshop can see who changed the status and when. The public view must not expose internal notes, staff-only comments, customer contact details, prices, payment status, diagnostic details or other private data.
- Unique QR token per vehicle; the same QR opens the public vehicle history and warranty status for each eligible repair; update after order closure; identify workshop; no private panel login required for public view. QR token must not grant access to private customer or financial data.
- Warranty configuration must support workshop-level default presets (for example 30, 90, 180 and 365 days) that the owner can customize, enable or disable. When registering a repair, the user can select a preset or enter a different duration/expiry date for that specific repair. Allow an explicit "no warranty" choice; never silently assign a warranty where none was agreed.
- Each repair/work item stores its own warranty start date, expiry date and duration used, so changing workshop defaults later does not rewrite warranties already issued. Do not assume one universal warranty period.
- Public QR displays each repair's public description, completion date, warranty expiry date and live status: "Garantía vigente hasta [date]", "Garantía vencida el [date]" or "Sin garantía registrada".
- Expiry is calculated per repair using the workshop's local calendar date; the expiry date itself remains covered through the end of that date, and changes to expired the following day.
- Keep warranty data linked to the exact repair, not only to the vehicle or whole work order. Preserve prior warranties if a later repair is performed.
- Each issued warranty must show its applicable written conditions in clear language. Include a clause explaining that coverage does not apply to the same repaired component/system when, after delivery, a third party or another workshop intervenes, modifies, disassembles or repairs it and that intervention causes or contributes to the claimed failure. Do not automatically void unrelated warranties or unrelated components; assess the causal connection and applicable consumer-protection law.
- Allow the workshop to record the specific scope of the warranty (covered repair/component, term, start/end dates and exclusions) and provide the customer with the conditions at delivery. Keep a record/version of the terms accepted or delivered for each repair.
- Attach photographic evidence to each individual repair/warranty record: where practical, capture the component before work, during the intervention when useful, and after completion/before delivery. Allow multiple photos with captions identifying the component and what each image documents.
- Preserve original uploaded images and record uploader, upload timestamp and repair/work-order association. Do not silently overwrite or replace evidence; corrections/additional images must be new entries with their own audit trail. Apply tenant-scoped storage permissions and backups.
- Evidence photos are private to authorized workshop staff by default. The workshop may provide selected photos to the customer with the repair documentation; do not expose internal photos through the public QR automatically. If public photo display is later enabled, require explicit workshop selection and appropriate customer consent, and expose no private metadata.
- The public QR warranty certificate must display the specific covered repair/component, public description of what was done, warranty start and expiry dates, applicable conditions, and the photographic evidence explicitly selected for customer viewing (before/during/after, as available). Images must be attached to that exact repair, not just the vehicle.
- The workshop must be able to mark which evidence photos are customer-visible. The selected photos appear in the QR alongside the matching repair and warranty; internal/work-in-progress or sensitive photos remain private unless deliberately approved for publication. Strip location/device metadata from public image delivery.
- Add a customer-facing "Request warranty review" action from the QR. It creates a claim linked to the exact repair/warranty and records the date, customer-provided description and optional photos. Do not expose internal contact/customer data or allow access to another tenant's records.
- Claim workflow in the private workshop panel: "Pendiente de revisión", "En evaluación", "Aceptada" or "Rechazada". Authorized staff record the decision, date, responsible person and a clear reason/technical explanation; rejection must not be automatic merely because a third party may have intervened. Keep a complete, auditable history of status changes and communications.
- Evidence photos support comparison and documentation but are not conclusive proof that a third party intervened or caused a failure. Warranty decisions must consider the actual condition, the claimed defect, causal connection and applicable consumer-protection law.
- Warranty claims/contact flow can be added later; the public QR is an informational certificate and does not itself decide legal coverage or replace the workshop's written terms. Warranty clauses must be reviewed for compliance with applicable local consumer law before being used commercially.
- Only explicitly public repairs and fields may be returned. Ensure every public query verifies that related records belong to the same tenant, vehicle and work order.

Unique QR token per vehicle; the same QR opens the public vehicle history and warranty status for each eligible repair; update after order closure; identify workshop; no private panel login required for public view. QR token must not grant access to private customer or financial data.
- Each repair/work item can have its own warranty start date, expiry date and optional duration configured by the workshop; do not assume one universal warranty period.
- Public QR displays each repair's public description, completion date, warranty expiry date and live status: "Garantía vigente hasta [date]", "Garantía vencida el [date]" or "Sin garantía registrada".
- Expiry is calculated per repair using the workshop's local calendar date; the expiry date itself remains covered through the end of that date, and changes to expired the following day.
- Keep warranty data linked to the exact repair, not only to the vehicle or whole work order. Preserve prior warranties if a later repair is performed.
- Warranty claims/contact flow can be added later; the public QR is an informational certificate and does not itself decide legal coverage or replace the workshop's written terms.
- Only explicitly public repairs and fields may be returned. Ensure every public query verifies that related records belong to the same tenant, vehicle and work order.

### 18. Commercial plan
Initial proposed plan: first month free; months 2–4 ARS 50,000/month; from month 5 ARS 100,000/month; one plan. Keep values configurable and confirm before charging customers. Trial start/end, subscription status, activation/suspension and overdue lockout must be auditable.

### 19. Suggestions inbox
Workshop users can submit feature ideas and improvement requests; central platform admin can review and manage them.

### 20. Future expansion
Keep room for advanced diagnostic integrations, administration, customer experience and commercial growth without rebuilding the core.

### 21. Integrated AI assistant
Provide an optional AI assistant integrated into the authenticated workshop platform, with capabilities enabled according to each user's role and permissions. AI must assist the mechanic and workshop team, not replace professional judgment or silently perform consequential actions.
- Diagnostics assistant: analyze mechanic-entered symptoms, DTC codes, scan-tool live data, measurements and test results; suggest plausible causes, next diagnostic checks and relevant safety precautions. Clearly distinguish confirmed facts from hypotheses; never invent measurements, vehicle specifications or test results.
- Quote assistant: turn a technician's description into editable draft labor/parts/material lines and descriptions. Never set or send final prices, apply discounts/taxes, approve quotes or contact customers without explicit user confirmation.
- Work-order assistant: summarize reported symptoms, completed work, pending tasks, parts and technician notes; keep internal notes private and never publish them to the QR.
- Warranty assistant: organize the repair certificate, original photos, warranty conditions and customer-submitted claim evidence; help staff identify relevant comparisons and missing information. It must never automatically accept/reject a claim or treat photos as conclusive proof.
- Customer assistant: answer only from approved public workshop information and the public status/history fields authorized for that vehicle. Verify access to the specific QR token and never disclose private notes, customer contact data, prices, payment status or other tenant records.
- Management assistant: prepare summaries and answer questions about workshop activity only for users with permission to see the underlying financial, staff or operational data.
- AI actions that create/edit records must produce a preview and require an authorized user's confirmation before saving. No autonomous payments, subscription changes, quote approvals, warranty decisions, deletions or external messages.
- Keep AI provider credentials on the server; never expose API keys in browser code. Make provider/model configurable and account for usage limits, cost controls, rate limits, timeouts and graceful fallback when AI is unavailable.
- Enforce tenant isolation before data reaches an AI provider. Send only the minimum necessary information, redact unnecessary personal data, document provider retention/training settings, and disclose AI processing to workshop owners/users. Do not use one tenant's data to answer another tenant's questions.
- Display that AI suggestions may be wrong and require mechanic verification, especially for safety-critical vehicle systems. Preserve source context for diagnostic suggestions where available and do not present guesses as confirmed diagnoses.
- AI features are optional and must not block normal workshop operation if disabled or unavailable. Start with staff-only assisted workflows; expand to customer-facing AI only after privacy, access-control and abuse testing.


## Delivery phases and acceptance gates

### Phase 0 — Baseline and safety
- Inventory current routes, tables, policies, RPC/functions and print templates.
- Back up/export schema and verify the deployed Supabase state before migrations.
- Add regression checks for login, workshop onboarding, client/vehicle CRUD and existing QR history.
- Verify tenant scoping on every foreign-key relationship and public RPC.
- Fix any cross-tenant public-history exposure before adding more modules.

### Phase 1 — Quotes and work orders
- Document and snapshot the current quote print output before changes.
- Implement quote line items, persistence, editing, approval/rejection/expiry and work-order conversion.
- Implement VAT and manual-discount toggles with validated percentage ranges and a clearly approved calculation order.
- Implement the completion-based automatic bonus rule and per-job completion tracking.
- Add work-order lifecycle, assignments and separate print.
- Acceptance: totals reconcile; disabled VAT/discount never print; enabled values persist; existing print layout and QR history regressions pass.

### Phase 2 — Staff, permissions and audit
- Google auth setup; staff profiles, roles, specialties and granular permissions.
- Preserve attribution on deactivation; audit critical mutations.
- Acceptance: unauthorized role actions rejected server-side and audit entries identify actor/action/time.

### Phase 3 — Diagnostics and inventory
- Diagnostic records/files and vehicle history.
- Inventory catalog, suppliers, movements, low-stock alerts and order consumption.
- Acceptance: stock movements reconcile and diagnostics remain tenant-private.

### Phase 4 — Appointments, public page and customer requests
- Calendar, appointment lifecycle and reminders.
- Public workshop page and private request inbox.
- Acceptance: public submissions are tenant-routed and manageable only by that workshop.

### Phase 5 — Cash, reports and subscriptions
- Cash register, partial payments, balances, receipts and reports.
- Configurable subscription/trial lifecycle and global admin controls.
- Acceptance: financial totals reconcile; subscription suspension cannot expose or delete tenant data.

### Phase 6 — Commercial readiness
- Security review, RLS and cross-tenant tests, backup/restore drill, accessibility/mobile checks, error handling and full regression suite.
- Do not market as production-ready until every critical acceptance gate passes.

## Immediate security issues already identified in repository review
1. Public QR history must ensure every returned work order belongs to the same tenant as the vehicle, not merely that it references the vehicle ID.
2. Cross-table references must validate tenant consistency (customer, vehicle, order, quote, parts and staff).
3. Current initial roles are not a substitute for granular authorization.
4. Verify deployed Supabase policies/functions separately; repository migrations do not prove production state.

## Working method
Work on feature branches and reviewable pull requests. Do not merge untested changes to the default branch. Never claim a module is complete based only on a rendered screen; verify database persistence, authorization, mobile behavior and regression tests.
