# Sweet-lana admin: phased delivery

The desktop sidebar and visitor overview follow the existing Virtuve and HeySmart admin patterns. No additional services or dependencies. Existing public website and SEO routes remain unchanged.

## Stage 1
- Responsive Russian admin shell with overview and existing native review moderation.
- Login rate limit persisted in SQLite, same-origin login and bounded payload, restricted redirect, non-indexable admin/login.
- First-party aggregate analytics, 7/14/30/90 days: server document requests, coarse sources and devices, and anonymous contact click events. No visitor IDs, analytics cookies, sessions, raw referrers, IPs or user agents stored by this collector. Browser only emits contact category and allowlisted page path; legacy analytics localStorage keys are removed, not read. Existing consented events are aggregated and the old identifier table dropped with SQLite secure_delete enabled on first analytics access. Backups and host access logs have their own retention. Daily counts retained 90 days; known bots and prefetch excluded, cached requests can be missed. No claim of unique visitors. Historical data before migration covered only opted-in users. Document this analytics processing in the site's privacy information; separate embedded services and functional cookies are not covered by this change.
- On Railway use existing /data volume, one replica; admin.sqlite separate from reviews.sqlite. Set ADMIN_DATA_DIR=/data and ENABLE_VISITOR_ANALYTICS=true. Set NEXT_PUBLIC_BASE_URL=https://lanasweet.heysmart.lv (or default canonical domain). Set strong unique ADMIN_USERNAME/ADMIN_PASSWORD in Railway and only then ENABLE_ADMIN=true. Do not copy credentials from other projects. Verify public reviews API and private admin access after deploying. Backup volume regularly.

## Next stages
- Site content: actual home/about and metadata editing, three language variants with validation and revalidation, publication audit.
- Procedures: per-location service catalog, description, duration and price in three languages; no invented medical claims.
- Photos: size/type validation, compression, per-location galleries, consent for before/after photos, storage budget and backup; grow volume or use object storage when required. Existing legacy CMS/gallery code stays unconnected until its storage and authorization are reviewed.
- Online booking: practitioner calendar, working hours and breaks by location, procedure durations and buffer times, server-side atomic slot reservation, conflict checks across both locations, Riga time zone, client cancellation/rescheduling, booking status and restricted client data access.
- Notifications: transactional confirmations, reminders, changes/cancellations, consent where needed, retry/idempotency and audit log. Channel to be agreed.
- Do not store medical history or sensitive client data in traffic analytics. Marketing remains separate.
