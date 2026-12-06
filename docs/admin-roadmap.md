# Sweet-lana admin: phased delivery

The desktop sidebar and visitor overview follow the existing Virtuve and HeySmart admin patterns. No additional services or dependencies. Existing public website and SEO routes remain unchanged.

## Stage 1
- Responsive Russian admin shell with overview and existing native review moderation.
- Login rate limit persisted in SQLite, same-origin login and bounded payload, restricted redirect, non-indexable admin/login.
- First-party consent-based analytics, 7/14/30/90 days, views, sessions, browser identifiers, return visits, contact clicks, sources and devices; no stored IP, no raw URL query or user-agent. Up to 90 days and 30,000 events. Counts are not all visitors; consent and bot heuristics limit coverage.
- On Railway use existing /data volume, one replica; admin.sqlite separate from reviews.sqlite. Set ADMIN_DATA_DIR=/data and ENABLE_VISITOR_ANALYTICS=true. Set NEXT_PUBLIC_BASE_URL=https://lanasweet.heysmart.lv (or default canonical domain). Set strong unique ADMIN_USERNAME/ADMIN_PASSWORD in Railway and only then ENABLE_ADMIN=true. Do not copy credentials from other projects. Verify public reviews API and private admin access after deploying. Backup volume regularly.

## Next stages
- Site content: actual home/about and metadata editing, three language variants with validation and revalidation, publication audit.
- Procedures: per-location service catalog, description, duration and price in three languages; no invented medical claims.
- Photos: size/type validation, compression, per-location galleries, consent for before/after photos, storage budget and backup; grow volume or use object storage when required. Existing legacy CMS/gallery code stays unconnected until its storage and authorization are reviewed.
- Online booking: practitioner calendar, working hours and breaks by location, procedure durations and buffer times, server-side atomic slot reservation, conflict checks across both locations, Riga time zone, client cancellation/rescheduling, booking status and restricted client data access.
- Notifications: transactional confirmations, reminders, changes/cancellations, consent where needed, retry/idempotency and audit log. Channel to be agreed.
- Do not store medical history or sensitive client data in traffic analytics. Marketing remains separate.
