# Launch checklist (2026-12-15)

- Both custom domains have verified Railway TLS certificates. Keep DNS-only until origin and crawler behavior are verified.
- Code normalizes the legacy NEXT_PUBLIC_BASE_URL value to https://sweetperfect.lv; after merging, also update the Railway variable to the new origin (build-time metadata and request validation must agree).
- Verify HTTP 308 on legacy host and www, preserving URL path and query; check home, office, device and certificates pages in all locales. Check canonical/hreflang, robots and sitemap, admin login, reviews, public appointment submission and traffic counts. Do not test by creating actual customer bookings.
- Add a domain property sweetperfect.lv at https://search.google.com/search-console; verify its DNS TXT in Cloudflare, submit https://sweetperfect.lv/sitemap.xml. Connect the verified property to Windsor.ai. If the old property is verified, use Google's change-of-address workflow where applicable.
- Update the existing Sweet Perfect Google Business Profile and Instagram website links once owner access is available. Do not create a duplicate profile for Liderm or represent its clinic as owned by Sweet Perfect.
- Track Google impressions, clicks, queries, indexed URLs and landing-page requests; check ChatGPT Search discovery for Riga/Imanta queries in LV/RU/EN. No guaranteed rankings; no artificial reviews or paid link schemes.
- Next: useful, clinician-reviewed pages for actual Imanta procedures and common questions, internal links to relevant existing device pages; preserve public prerendering and mobile UX.
