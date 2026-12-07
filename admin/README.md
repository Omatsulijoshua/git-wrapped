# Admin control room

Open `/admin` on the admin hostname. The Vercel deployment supports owner sign-in with the configured email and password. The password is stored only as a salted PBKDF2 hash in Vercel production environment variables; a signed, HTTP-only session cookie is restricted to the admin host. The admin API still authorizes every operation through the database-backed owner role. The public site stays public. GitHub profile entry never grants administrative access.

## What is implemented

- Overview: daily and all-time visitors, signed-in accounts, GitHub profiles used, story counts, completions, downloads, sharing, active sessions, trends, funnels, and device/source/country breakdowns.
- Searchable profile and account directories, aliases, daily activity, and story history.
- Story library with original data snapshots, captured prior-year data, pinned ad revisions, recorded preferences, event timelines, and a preview that excludes engagement and ad metrics.
- Campaign drafts, shared creative preview, immutable publishing, rollback, pause/resume/archive, scheduling, priority, even impression rotation with optional share weights, visitor no-repeat cycles, frequency caps, and placement switches.
- PNG/JPEG uploads, campaign performance, sponsorship inquiry inbox and review notes.
- Owner, analyst, ads manager, and viewer roles; verified-email teammate access; last-owner protection; server authorization, CSRF protection, signed visitor cookies, rate limits, and audit records.
- Settings, bounded CSV export pages, retention cleanup, and platform health.

## Counting definitions

A signed-in account is a verified platform identity. An anonymous visitor is an estimate based on a signed first-party cookie; clearing cookies or using another device can create another estimate. GitHub names describe profiles people generated or viewed, not verified ownership. Multiple people may use one profile and one person may use several profiles.

Reporting uses Africa/Lagos days by default, with UTC timestamps in storage. The reporting timezone locks once activity exists. Range totals use distinct identities across the whole range; they are not sums of daily uniques. Tracking begins at rollout; no earlier usage is invented. Known crawler user agents are excluded. Reading profile JSON, social image prefetch, demos, and admin story previews do not generate story counts.

A deliberate story intent creates one run, including on retries and refresh within the saved intent window. Completion requires reaching the summary. Ad impressions require at least 50% visibility for one foreground second. Clicks are deduplicated per delivery. Ad counts reflect retained raw events, not lifetime billing records.

## Advertising workflow

1. Open Campaigns and create a draft. Add an advertiser, headline, description, HTTPS destination, CTA, colors, optional uploaded image, placements, and editions.
2. Set schedule, priority, share weight (1 gives equal delivery), daily visitor delivery cap, duration and skip delay. Eligible ads rotate per visitor so a repeat waits until the visitor has seen the other eligible ads. Schedule inputs use Africa/Lagos.
3. Save the draft and inspect the shared creative preview.
4. Publish. Draft edits remain private until published. Publishing creates a new immutable revision; earlier story snapshots retain their recorded revision.
5. Pause for an emergency stop or archive to retire. A story checks delivery status when entering an ad; clicks also check status. A creative already visible can remain on screen until the next transition.
6. Enable or disable surfaces in Placements. Card credits are disabled by default.

## Runtime and storage

Cloudflare D1 binding `DB` stores the schema in `db/schema.ts`. Commit generated SQL and Drizzle metadata in `drizzle/`. Sites provisions storage and applies schema migrations on release. Local development uses the same migrations in ignored `.local/git-wrapped.sqlite` via Node's SQLite support (Node 22.13+ recommended).

Required production environment variables:

- `APP_SESSION_SECRET`: a random secret of at least 32 characters, stored as a secret in Sites.
- `ADMIN_OWNER_EMAIL`: owner email used by the admin API and Vercel owner login.
- `ADMIN_PASSWORD_HASH`: Vercel-only `pbkdf2-sha256$iterations$salt$hash` value. Generate/store it as a Vercel secret; never put the password or hash in Git.
- `ADMIN_SESSION_SECRET`: Vercel-only random secret of at least 32 characters used to sign admin-host session cookies.
- `GITHUB_TOKEN`: optional, recommended for public GitHub API capacity.

Never put secrets in Git. The local Vite API strips incoming platform identity headers. The Vercel proxy strips client-supplied identity headers and adds trusted owner identity only after validating the signed admin cookie. Deploy changes to `server/admin/security.mjs` with the Sites workflow so the database-backed API can map the configured owner email to its existing owner record. Automated tests simulate trusted server headers against an isolated in-memory database.

## Operational boundaries

- Story data and ad revisions are retained, but old renderer bundles are not retained. Preview labels distinguish matching renderer from original data displayed by the current renderer.
- Media is limited to PNG/JPEG, 512 KB each, stored in D1. Large media/CDN/R2 workflows are not included.
- CSV exports are synchronous, permission-checked pages of at most 100 records. No background report jobs or email schedules are configured.
- Default retention: raw events 90 days, snapshots 365 days, audit 365 days. Run cleanup manually from Settings. A Worker scheduled handler exists, but no automatic host schedule is configured. Daily aggregates, directories, and run metadata survive cleanup. This is not a complete account-erasure workflow.
- Sponsor forms save inquiries; checkout, payments, invoices, and payment webhooks are not implemented.
- Anonymous visitors are estimates. User-agent filtering and rate limits reduce noise, not every possible bot or fraudulent interaction.

## Validation

Run `npm run check`, `npm run build`, then `npm test`. The admin suite covers authorization, CSRF, role boundaries, story intent deduplication, snapshot preview exclusion, published/draft isolation, ad cap/pause/click behavior, daily event deduplication, retention, timezone/DST, and CSV formula escaping.

See [plan2.md](./plan2.md) for the full product roadmap. Advanced report jobs, historical renderer hosting, payments, and automatic maintenance remain explicit extensions rather than completed integrations.

## Choose the public design

Open **Admin → Website appearance** (`/admin/appearance`). Choose **Classic** for the original design or **Rewind** for the redesign, then press **Use … for visitors**. Classic is the default. Both complete designs and their original logos are retained in `src/designs/` and `public/brand/`.

Owner-only preview links open each design without publishing it or recording landing-page engagement. A preview URL does not let an anonymous visitor override the published UI. The database setting applies when a visitor opens or refreshes a public page; existing open pages keep their UI until refreshed. Admin styling does not change. Publishing is audited, permission/CSRF checked, and rejects stale changes from another session. Mobile usability improvements remain available with either design.


## Advertiser reports

Open a published campaign and use **Advertiser report** to create a private link. Copy it to the advertiser; the page shows retained views, clicks, click rate, campaign status, and a recent activity chart. Advertisers can download a 1080 × 1920 portrait PNG for a status post. Anyone with the link can view that campaign’s report. Replace the link to invalidate the old one, or revoke it to disable sharing. Only a SHA-256 token hash is stored; the raw link is returned once when created.
