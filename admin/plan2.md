# Admin dashboard — product and implementation plan

**Project:** Git Wrapped  
**Location:** `admin/plan2.md`  
**Prepared:** 3 December 2026  
**Reporting timezone:** Africa/Lagos by default; timestamps stored in UTC  
**Status:** Planning only. This document does not implement or activate admin access, tracking, advertising, or payments.

## 1. The dashboard we are building

Build an admin area where the owner can:

1. See how many people use the platform today, on each previous day, and across its tracked lifetime.
2. Search a list of GitHub usernames, open a user/profile record, and see its usage history.
3. Click a recorded story and replay the data, design, and advertising configuration that were shown to that visitor.
4. Create, preview, publish, edit, schedule, pause, and replace ads without editing code or deploying the application again.
5. Monitor story completion, downloads, shares, ad impressions/clicks, failures, and platform health.
6. Control admin access, review changes, export reports, and manage retention/settings.

The first release should prioritize trustworthy counts, protected access, the user directory, faithful story previews, and an easy ad editor. A beautiful dashboard with unreliable statistics does not meet the requirement.

## 2. What exists now and what must change

Based on the current application source:

| Area | Current implementation | Required change |
| --- | --- | --- |
| Users and totals | `server/api.mjs` keeps a `seen` Map inside a Worker instance | Durable identities, activity events, daily records, and aggregates |
| Generation counter | Counts distinct profile usernames seen by that instance | Precisely defined platform totals that survive restarts and multiple instances |
| Daily usage | No durable daily history | Daily active users/visitors, new versus returning users, and day-by-day lists |
| Profile reads | A successful wrapped-data GET mutates `seen` | Separate read-only data fetching from deliberate story/activity recording |
| Historical imports | Saved GitHub fixtures exist | Treat fixtures as content, not proof that those people used this deployment |
| Story data | Current API/fixtures feed the player | Persist an immutable story snapshot when a real story is created |
| Previous-year data | Growth UI fetches another year automatically | Prevent this supporting fetch from being counted as another user or generation |
| Ads | Context.dev/PullNotifier screens and sponsor links are hardcoded | Database-driven campaigns, creative revisions, placements, schedules, and fallback rules |
| Sponsor inquiry | Stored in browser-local storage | Optional durable inquiry inbox with review status |
| Admin authentication | No admin routes or application-level admin roles | Verified identity, server authorization, sessions, and role checks |
| Hosting | Vite/React frontend plus a Cloudflare Worker | Extend the existing stack; add durable database and media storage |
| Public access | The Site currently has public access | Keep the public app separate from a protected admin surface |

**Historical limit:** the current in-memory counters cannot reconstruct all previous visitors. Start reliable reporting at a recorded tracking-launch timestamp. Show “Tracking since …” in the dashboard. Never turn bundled fixture names or GitHub followers into historical platform users.

## 3. Identity: what “all users with their GitHub names” means

A typed GitHub username tells us which profile someone requested. It does not prove that the visitor owns that GitHub account. Someone can open Torvalds's story without being Torvalds.

The data model and UI must distinguish:

| Entity | Meaning | Can we show a GitHub username? |
| --- | --- | --- |
| Anonymous visitor | A browser/device visiting the site without verified sign-in | Only if they supplied a profile to view; label it as a viewed profile, not verified identity |
| Verified user | A visitor authenticated through GitHub OAuth | Yes: use the identity returned by GitHub, keyed by stable GitHub account ID |
| GitHub profile | The subject of a lookup, story, comparison, or public profile page | Yes: the profile's canonical login and stable account ID when available |
| Session | One period of activity from a visitor/user | May be associated with an anonymous visitor or a verified user |
| Story run | A particular story opened/generated for a profile and edition | Has both an optional actor identity and a separate subject profile |

### Recommended identity decision

Preserve public generation initially and show two clearly labelled directories:

- **Users:** verified GitHub users and attributed activity.
- **Profiles used:** every successfully requested GitHub profile, including anonymous requests.

Add optional **Continue with GitHub** so people can identify themselves and return across devices. Keep anonymous visitor totals visible separately.

**If the product requirement is that every story user must have a verified GitHub name, require GitHub sign-in before story generation.** A public, anonymous flow cannot guarantee that information. This is a product decision to settle in Phase 0; do not silently label profile lookups as people.

### Identity rules

- Use GitHub's numeric account ID as the durable identity; logins can change.
- Preserve current canonical login and an alias history for search/old links.
- Keep `actor_user_id` separate from `subject_profile_id` everywhere.
- Link anonymous sessions to a verified user only through a valid sign-in on that browser; do not infer ownership from a matching input string.
- Distinct anonymous browsers are an estimate of visitors, not a globally exact count of humans.
- If visitor storage is declined/unavailable, report unattributed sessions/requests separately rather than fingerprinting the visitor.
- Do not collect GitHub passwords, private repository contents, or personal information unrelated to these features.

## 4. Admin routes and navigation

Use the current React application and Worker with a separate admin shell. The owner should not need to edit code to use it.

| Route | Purpose |
| --- | --- |
| `/admin/login` | Admin sign-in and access-denied/help states |
| `/admin` | Overview: totals, today's activity, trends, funnel, ad health |
| `/admin/analytics` | Date-based activity, cohorts, sources/devices/countries when available |
| `/admin/users` | Verified users directory |
| `/admin/users/{id}` | User identity, sessions, activity, generated stories, and account history |
| `/admin/profiles` | All GitHub profiles used on the platform |
| `/admin/profiles/{id}` | Subject profile statistics, daily usage, and its story runs |
| `/admin/stories` | Searchable story-run history |
| `/admin/stories/{id}` | Snapshot metadata, event timeline, completion and export/share actions |
| `/admin/stories/{id}/preview` | Authorized, analytics-excluded snapshot playback |
| `/admin/ads` | Campaign list and current delivery status |
| `/admin/ads/new` | New campaign wizard |
| `/admin/ads/{id}` | Creative editor, scheduling, targeting, metrics, versions, and controls |
| `/admin/placements` | Which ads can appear in each supported slot |
| `/admin/media` | Uploaded ad images/logos and usage references |
| `/admin/inquiries` | Optional server-backed sponsorship inquiry inbox |
| `/admin/reports` | CSV exports and saved report definitions |
| `/admin/settings` | Reporting timezone, tracking preferences, retention, and allowed settings |
| `/admin/team` | Owner-controlled administrator roles and session revocation |
| `/admin/audit` | Searchable history of administrative actions |
| `/admin/health` | GitHub API, database, export, event ingestion, and ad-delivery failures |

Add admin pages to noindex/robots exclusions. That is not access control: the Worker must protect private HTML, APIs, media access where private, and exports independently.

## 5. Dashboard design and page behavior

### 5.1 Layout

- Desktop: persistent left sidebar, compact top bar, page title, date range, timezone indicator, and account menu.
- Mobile/tablet: collapsible navigation, stacked summary cards, scrollable tables, and a full-screen story preview option.
- Use the public application's typography and lime/cobalt/pink accents selectively, with neutral table surfaces and clear contrast.
- Show real loading, empty, error, stale-data, and partial-data states.
- Keep common tasks visible: **View today's users**, **Find a GitHub name**, **Preview story**, **Create ad**, **Pause ad**.
- Display the last refresh time and reporting timezone near analytics.

### 5.2 Overview

Top cards:

- Active verified users today.
- Estimated active visitors today.
- New verified users today.
- All-time verified users.
- All-time profiles used.
- Stories started/completed today.
- Cards downloaded today.
- Active campaigns and ad clicks today.

Below the cards:

1. Daily usage chart with 7/30/90-day and custom ranges.
2. New versus returning users.
3. Story funnel: created → started → completed → download/share action.
4. Today's user/profile table with GitHub names and story-preview actions.
5. Campaign performance summary.
6. Recent failures and administrative activity.

Every card links to a filtered detail view. Clearly distinguish platform-wide totals from date-filtered totals. Use “Not available” rather than zero when a data source has failed.

### 5.3 User and profile directories

Columns:

- Avatar and current GitHub login.
- Identity status: verified user, profile subject, or anonymous actor.
- First seen and last active.
- Active days in the selected range.
- Stories created/started/completed.
- Most recent edition.
- Downloads and share actions.
- Source/device/country only when recorded and appropriate.
- Open details and View story actions.

Controls:

- Search canonical login, aliases, and stable ID.
- Date range and daily active/new/returning filters.
- Verified versus anonymous-attributed versus viewed-profile filters.
- Edition, story completion, and activity filters.
- Server-side pagination, sorting, and CSV export.

Detail pages should show the actor's own activity and separately list which profiles they viewed. Opening a record must not count as public usage.

### 5.4 Activity and funnel details

- Drill down from a date into the users, profiles, sessions, and story runs for that reporting day.
- Explain event meanings in small help text.
- Completion rate uses eligible started runs as its denominator.
- A clicked Share button is not evidence that a social post was published.
- A browser download event records a successful generated/download action, not proof that the user kept the file.
- Show unavailable/blocked client telemetry so the owner understands why event totals may be lower than server-created story totals.

## 6. Counting rules and reporting correctness

Define these before designing the database queries.

| Metric | Definition |
| --- | --- |
| Total verified users | Distinct verified GitHub account IDs registered with this deployment |
| Active verified users, day | Distinct verified user IDs with an accepted qualifying activity event in the reporting-day interval |
| Estimated daily visitors | Deduplicated known visitor identities for the day, with anonymous identity limitations stated |
| Total profiles used | Distinct GitHub subject profiles with at least one accepted real story/profile-use record |
| Daily profiles used | Distinct subject profile IDs used that day; this is not a people count |
| New users, day | Verified users whose first qualifying use falls in that day |
| Returning users, day | Active verified users whose first qualifying use predates that day |
| Story generations | Accepted explicit story-creation commands; not supporting data fetches |
| Story starts | Runs where the first real story screen became visible |
| Story completions | Runs that reached the summary under the defined completion rule |
| Active now | Sessions with an accepted recent heartbeat, using a documented window such as five minutes |
| Ad CTR | Qualified clicks divided by viewable impressions for the same campaign revision/placement/range |

### Daily boundaries

- Default timezone: **Africa/Lagos**.
- Store event timestamps as UTC instants and derive reporting-day keys using the configured timezone.
- Treat each day as a half-open interval: local midnight inclusive to the next local midnight exclusive.
- Support timezone-aware boundaries rather than hardcoded 24-hour subtraction so other configured timezones can handle daylight-saving changes correctly.
- Changing the reporting timezone requires versioned/rebuilt aggregates or queries over raw UTC events; do not mix day keys produced under different settings.
- Day totals are distinct counts. Do not add daily unique users together to calculate an all-time unique total.

### Exclusions and deduplication

Exclude from production engagement totals:

- Authenticated admin previews and ad-editor previews.
- Synthetic monitoring and automated tests identified through trusted server configuration.
- Explicit demo mode, or report it in its own segment.
- GitHub data prefetches, previous-year comparison fetches, retries, and image-preview crawlers.
- Duplicate event delivery with the same event ID.
- Known bots and clearly abusive traffic, while keeping the classification inspectable.

Use server-issued run/session identifiers, event uniqueness constraints, and idempotency keys. Client event fields alone are not proof of human activity. Do not allow a public `is_admin_preview=true` flag to grant access or bypass protections.

When anonymous activity is linked to a verified user, reconcile identities rather than counting both as two people. Publish the chosen deduplication semantics in the dashboard help text.

## 7. Tracking and story-creation flow

Replace analytics side effects on `GET /api/github/wrapped` with an explicit flow:

1. Public app loads a visitor/session context, subject to the selected storage/privacy policy.
2. A deliberate username submission sends `POST /api/story-runs` with a bounded edition/username and idempotency key.
3. Server validates input, resolves data through the existing provider/cache, and creates one run plus an immutable snapshot.
4. Server returns the run ID, snapshot payload reference, effective ad configuration, and a limited ingestion token.
5. The shared player emits accepted lifecycle events associated with that run.
6. A bounded event endpoint deduplicates and records events, validating allowed properties and identifiers.
7. Daily aggregates are maintained/rebuilt from authoritative records.
8. Admin analytics query the durable records; public counters expose only intentionally public aggregates.

Existing public profile visits need a corresponding view event, without forcing a new story generation. Public social-image requests must not create users or increment generations. Distinguish a profile subject from an authenticated actor for every request.

### Event vocabulary

| Event | Trigger | Important properties |
| --- | --- | --- |
| `session_started` | Accepted session initialization | Visitor/user ID, coarse device/source, reporting context |
| `profile_viewed` | Real profile page displayed | Subject ID, edition, session ID |
| `story_created` | Server accepts a new story command | Run ID, subject ID, actor ID if verified |
| `story_started` | First story screen visible | Run ID, edition, player version |
| `story_screen_viewed` | A screen actually becomes visible | Screen ID, ordinal, run ID |
| `story_completed` | Summary reached under the completion rule | Run ID, elapsed foreground time |
| `card_downloaded` | Image generated and download action invoked | Style, palette, format, card kind |
| `share_link_copied` | Clipboard action succeeds | Share type, run ID |
| `share_destination_opened` | Social destination opened | Destination; do not claim a completed post |
| `growth_viewed` | Growth section opened | Edition pair, comparison mode |
| `ad_impression` | Placement meets the visibility rule | Campaign/creative revision, placement, run/session |
| `ad_clicked` | Validated tracked link followed | Campaign/creative revision, placement, run/session |
| `app_error` | Relevant recoverable failure | Error category, release ID; exclude tokens/personal payloads |

Use a page-visibility-aware heartbeat for “active now.” Stop it when hidden or inactive. Batch ordinary client events, retry with bounded exponential backoff, and use beacon delivery on page exit where supported. Event retries must not create duplicate activity.

Analytics failures should not prevent a visitor from seeing their story. A failed durable write should be observable and retriable, not silently acknowledged as recorded. Use a managed queue/outbox when needed; in-memory promises alone are not a durable delivery guarantee.

## 8. Durable storage and logical data model

### Recommended services

- **Cloudflare D1** for identities, sessions, events, story metadata, campaign configuration, aggregates, and audit records.
- **R2/object storage** for ad media, large immutable story payloads, generated report files, and retained versioned preview assets where needed.
- **Scheduled Worker/job** for aggregate reconciliation, retention cleanup, scheduled reports, and health tasks.
- Optional managed queue for ingestion bursts/retries after initial scale measurements.

Retain the existing Worker runtime and React/Vite frontend. Follow the hosting platform's supported D1/R2 binding and migration conventions; do not invent manifest fields or create migration-owned tables during requests.

### Logical schema

This is a schema specification, not a runnable migration.

| Table | Important fields / constraints |
| --- | --- |
| `users` | Internal ID; unique verified GitHub ID; current login; first/last qualifying use; status |
| `github_profiles` | Internal ID; unique GitHub ID when known; canonical login; avatar reference; first/last used |
| `github_login_aliases` | Profile/user link, normalized login, validity timestamps |
| `visitors` | Pseudonymous visitor ID; optional linked user ID; first/last seen; storage-policy metadata |
| `sessions` | Session ID; visitor/user association; start/last activity; coarse device/source/country |
| `story_runs` | ID; actor user/session; subject profile; edition; snapshot ID; source mode; status; created/started/completed times |
| `story_snapshots` | ID; schema version; raw/derived payload or object key; content hash; renderer/release version; effective config/ad revision; captured time |
| `events` | Unique event ID; accepted server time; bounded client occurrence time; event type; actor/session/run; validated property payload |
| `user_activity_days` | Unique `(reporting_timezone_version, day, user_id)` plus usage counts/first/last activity |
| `profile_activity_days` | Unique `(timezone_version, day, profile_id)` plus usage counts |
| `daily_platform_stats` | Day/timezone version; aggregate totals; computation version; reconciliation time |
| `campaigns` | ID; advertiser; name; draft/active/paused/archived status; schedule; priority/weight; owner; revision |
| `creative_revisions` | Immutable revision ID; campaign; structured copy/media/destination/style; created by/at |
| `placements` | Slot key; supported template; enabled state; duration/skip rules; fallback configuration |
| `campaign_placements` | Campaign/placement assignment; edition eligibility; bounded optional device/language eligibility |
| `ad_delivery_records` | Server-issued delivery ID; selected revision/placement; run/session association; eligibility time |
| `ad_impressions` | Deduplicated viewable impressions linked to valid delivery records |
| `ad_clicks` | Validated clicks with delivery/revision/placement and deduplication metadata |
| `media_assets` | Object key; MIME; dimensions/bytes; checksum; uploader; status; usage references |
| `sponsor_inquiries` | Company/site/contact/copy; submission time; review status; internal notes |
| `admin_memberships` | Verified identity; role; active/revoked status; inviter; changed at |
| `admin_sessions` | Opaque session reference; hashed token; expiry; revocation metadata |
| `admin_audit_log` | Actor; action; target; timestamp; change summary; relevant before/after revision IDs |
| `report_jobs` | Requester; validated filters; format; pending/ready/failed; output key; expiry |
| `app_settings` | Versioned allowed settings, including timezone/retention and feature toggles |

### Indexes and operational rules

- Unique constraints on verified GitHub IDs, event IDs, idempotency keys, and daily identity keys.
- Index `events` by time/type and `story_runs` by subject, actor, edition, and creation time.
- Index users/profiles by normalized login, first seen, and last active.
- Index campaign schedules/status and delivery records by campaign/revision/time.
- Use server-side pagination; cursor pagination for large event/run lists.
- Keep raw event scans bounded; use daily tables for common overview queries.
- Keep daily distinct identity tables so uniqueness can be reconciled after delayed events or identity linking.
- Record aggregate computation version and last rebuild time.
- Bound JSON payload sizes and keep large snapshots in object storage when appropriate.
- Keep schema changes migration-based, reviewable, and reversible at the application level.

## 9. Story preview: “see it the way they see it”

### Two explicit modes

**View recorded story** is the default admin action. It loads the saved snapshot from that run.

**View current public story** opens today's current data/configuration for that GitHub profile. Label this separately because it can differ from the recorded visit.

Opening `/?u={username}` alone cannot reproduce an earlier story after GitHub data, ads, calculations, or designs have changed.

### What to capture

At story creation, persist:

- Subject identity and canonical login at capture time.
- Edition and the raw calendar/language/star payload used.
- Derived statistics or a pinned calculation version plus deterministic inputs.
- Current and previous-year inputs required for the growth view when shown.
- Story-screen inclusion/order, durations, and applicable feature configuration.
- Renderer/release version, snapshot schema version, and content hash.
- Selected campaign/creative revision and relevant placement settings.
- Initial style/palette and later style/format choices when recorded.
- Coarse viewport category, optional dimensions, reduced-motion preference, and supported playback settings when needed for preview.
- Lifecycle timeline and completion state, independent of the immutable content snapshot.

A failed optional previous-year fetch should be represented as unavailable, not replaced with today's data when replaying the recorded run.

### Preview behavior

- Reuse the production story and card components through a data-source abstraction.
- Add a read-only `snapshot` player mode instead of maintaining a visually divergent admin player.
- Offer mobile and desktop frames, restart, pause, screen selection, and the visitor's last recorded screen.
- Show capture date, edition, source, player version, ad revision, and preview fidelity status.
- Disable public usage, downloads-as-user metrics, share metrics, and campaign billing metrics for admin preview.
- Audit access to a recorded story as an admin action, separately from visitor analytics.
- Allow optional test downloads without attributing them to the visitor.
- If an ad's old destination is now unsafe/disabled, preserve its visual content but disable the external click in preview.

### Fidelity limits and version retention

Snapshot data preserves what the story contained. Exact historical appearance also requires the matching renderer/assets. Retain immutable release bundles or a compatible versioned renderer strategy for the supported preview-retention window.

If an old renderer is unavailable, show **“Original data, current renderer”** rather than claiming exact visual reproduction. Browser-specific fonts/autoplay/native share dialogs are not guaranteed to look identical across devices.

This feature is a replay of saved story content and recorded state. It is not live screen watching, user impersonation, or covert session recording.

## 10. Advertising management

### 10.1 Campaign list

Show name, advertiser, status, assigned placements, schedule, current creative revision, impressions, clicks, CTR, and last editor.

Actions:

- Create and duplicate.
- Edit a draft.
- Preview in real placements.
- Publish a revision.
- Pause immediately.
- Resume within an eligible schedule.
- End/archive.
- Inspect history and roll back to an earlier revision by publishing it as a new revision.

Require an explicit Publish action in the admin UI so unfinished edits do not appear publicly.

### 10.2 Creative editor

Fields:

- Internal campaign name and advertiser name.
- Headline, description, optional tagline, and CTA text.
- Validated HTTPS destination URL.
- Logo/image asset, alt text, crop/fit options.
- Approved template and bounded brand/background/accent colors.
- Placement assignment and eligible editions.
- Start/end date and time, displayed in Africa/Lagos by default.
- Priority, rotation weight, and optional frequency cap.
- Allowed story duration and skip behavior within product limits.
- Optional UTM parameters.

Provide character counters, responsive previews, validation errors, and accessibility/contrast feedback. Use structured creative fields and approved templates, not arbitrary executable HTML, CSS, or JavaScript.

### 10.3 Initial supported placements

| Placement key | Existing surface to replace | Expected behavior |
| --- | --- | --- |
| `story_interstitial` | Current hardcoded sponsor screen in `src/Story.tsx` | Full-screen creative before summary; approved duration/skip rules |
| `landing_sponsors` | `Sponsors` in `src/Shared.tsx` | Logo/name/link placement on landing/shared sections |
| `card_credit` | Hardcoded sponsor credit in `src/Cards.tsx` | Small compatible credit on card layouts; snapshot-pinned for exports |
| `site_footer_sponsor` | Footer/sponsor strip where enabled | Lightweight sponsor link/logo |
| `legacy_story_interstitial` | PullNotifier archive ad | Explicitly configured archive eligibility; do not accidentally apply current campaigns to every year |

Start with story and landing placements. Add card credits after validating all design/format combinations. Avoid unrelated popups or excessive ad density.

### 10.4 Scheduling and selection

- Store schedules in UTC; display them in the admin's selected reporting timezone.
- Evaluate eligibility at request time so scheduled start/end times do not depend on a cron job running at the exact second.
- Resolve active status, time window, placement, edition, and any approved targeting rules.
- Use deterministic selection per delivery/run with documented priority/weight behavior.
- Implement and test frequency caps without requiring invasive tracking.
- If no campaign qualifies, use a safe configured fallback or skip the ad screen while keeping navigation valid.
- Pausing a campaign overrides normal selection immediately within the stated propagation bound.
- Show scheduled, eligible, currently serving, exhausted/capped, and paused as distinct delivery states where relevant.

### 10.5 Edit and publish anytime

Publishing should not require an application deployment.

1. Save draft fields separately from the published revision.
2. Preview using the real placement renderer.
3. Validate media, copy, destination, schedule, and permissions server-side.
4. Atomically publish a new immutable creative revision and update campaign configuration/version.
5. Invalidate or version cached campaign configuration.
6. Show publication status and the latest effective revision in admin.

Suggested target: new stories see a published change within **60 seconds**, with a visible cache/configuration version. Set and test a tighter target if the business needs it.

**Normal edits:** already-created story runs keep their pinned creative so previews remain faithful.

**Emergency pause:** check campaign delivery state when the ad screen is entered, apply the pause propagation bound, and disable paused outbound redirects immediately on the server. Show a fallback/skip rather than trapping the player. Retain the original visual revision for historical admin preview.

### 10.6 Ad analytics

- Issue a server delivery record when an eligible creative is selected.
- Count a viewable impression only when the placement meets a documented threshold, such as 50% visibility for at least one foreground second.
- Deduplicate using delivery/session/run rules appropriate to the placement.
- Count/redirect clicks through a server-controlled route that accepts a delivery ID, not an arbitrary destination URL.
- Validate that the delivery, revision, destination, and campaign state are legitimate.
- Exclude previews, known bots, and synthetic checks from campaign performance.
- Report CTR from compatible counts; show insufficient/unavailable data honestly.
- Do not infer revenue, purchases, or sponsor conversions from clicks alone.

### 10.7 Media library

- Upload through authenticated, authorized endpoints.
- Limit byte size, dimensions, MIME type, and accepted formats.
- Validate actual file content; prefer PNG/JPEG/WebP for untrusted uploads.
- Do not render untrusted uploaded SVG/HTML as executable content.
- Generate safe object keys and thumbnails; store media in object storage rather than Git.
- Restrict active media deletion when a published/historical revision still references it.
- Version replacements so historical stories do not silently receive new artwork.

## 11. Authentication, authorization, and audit

### Admin sign-in

Use verified GitHub OAuth for application admin identity, with owner bootstrap configuration resolved to a stable GitHub account ID. The intended initial owner is `Omatsulijoshua`, but a typed username or browser-local value must never grant admin rights.

- Validate OAuth state and use PKCE where supported by the selected OAuth flow.
- Use server-created, HttpOnly, Secure, appropriately SameSite session cookies.
- Rotate session identifiers at sign-in/privilege changes and support revocation.
- Keep OAuth/client secrets and token material server-side; never in a `VITE_` variable or committed source.
- Request only identity access needed for this dashboard. Avoid retaining a GitHub access token after identity verification unless a documented feature requires it.
- Apply CSRF protection and same-origin checks to state-changing cookie-authenticated requests.
- Rate-limit login/callback and admin mutation endpoints.
- No production “admin=true” query parameter, shared hardcoded password, or localStorage-only authentication.

### Roles

| Role | Access |
| --- | --- |
| Owner | Full analytics, ads, exports, settings, team roles, retention actions, and audit |
| Analyst | Read analytics/users/stories and approved report exports; no campaign publishing or team changes |
| Ads manager | Create/edit/preview/publish/pause campaigns and manage approved media; limited aggregate analytics |
| Viewer | Read approved dashboard summaries; no sensitive bulk exports or mutations |

Start with owner-only membership if a team is not needed. Never allow removal/revocation of the final owner without an explicit recovery/transfer path.

### Enforcement

- Authorize every `/api/admin/*` handler server-side.
- Gate snapshot/media/report access, not just sidebar links.
- Return 401 for missing authentication and 403 for insufficient permissions.
- Admin responses use `Cache-Control: no-store`; do not reuse the public API's shared cache headers.
- Restrict cross-origin access; do not return wildcard credentialed CORS.
- Validate all filters, body shapes, pagination cursors, sort fields, IDs, and upload parameters.
- Escape display text, prevent spreadsheet-formula injection in CSV exports, and avoid open redirects in ad links.
- Audit campaign publication/pause, team changes, exports, deletions, settings edits, and story access.

### Data handling

Publish a concise explanation of analytics collection. Default to coarse location/device/source data, avoid raw-IP storage as an identity mechanism, and define retention. Limit event property payloads and redact secrets/error details.

Specify retention separately for raw events, sessions, snapshots, media/revisions, audit history, and generated report files. Support deletion/anonymization workflows with consistent aggregate rebuilding where required. Do not promise indefinite data retention without storage/operational planning.

## 12. API and service boundaries

### Public application endpoints

| Endpoint | Purpose |
| --- | --- |
| `POST /api/sessions` | Initialize permitted visitor/session context |
| `POST /api/story-runs` | Explicit idempotent story creation and snapshot capture |
| `POST /api/events` | Validate, deduplicate, and ingest bounded lifecycle events |
| `GET /api/ads/config?placement=...` | Return eligible published placement configuration/delivery token |
| `POST /api/ads/impressions` | Record qualified impressions against valid delivery records |
| `GET /api/ads/click/{deliveryId}` | Validate/log and redirect to the stored allowed destination |
| `POST /api/sponsor-inquiries` | Optional durable sponsorship inquiry submission |

Keep existing wrapped-data/image APIs read-only from an engagement-counting perspective.

### Authentication and admin endpoints

| Endpoint group | Purpose |
| --- | --- |
| `/api/auth/github/*` | OAuth start/callback and verified identity |
| `/api/admin/session` | Current admin identity/role and logout/session state |
| `/api/admin/overview` | Bounded, timezone-aware summary metrics |
| `/api/admin/analytics/*` | Timeseries, cohorts, daily lists, funnel, and segments |
| `/api/admin/users/*` | Verified-user directory/detail/activity |
| `/api/admin/profiles/*` | Used-profile directory/detail/activity |
| `/api/admin/stories/*` | Run details, timeline, authorized snapshot preview |
| `/api/admin/ads/*` | Drafts, campaigns, revisions, publication, pause/resume |
| `/api/admin/placements/*` | Placement configuration and fallback settings |
| `/api/admin/media/*` | Safe upload, listing, referenced-asset lifecycle |
| `/api/admin/inquiries/*` | Inquiry review status and notes |
| `/api/admin/reports/*` | Authorized export jobs and expiring downloads |
| `/api/admin/settings/*` | Allowed versioned application settings |
| `/api/admin/team/*` | Memberships, roles, and session revocation |
| `/api/admin/audit` | Paginated audit queries |
| `/api/admin/health` | Operational summaries without secret disclosure |

Use structured JSON contracts, documented validation, consistent errors, authorization before object access, optimistic concurrency/version checks for edits, and idempotency for important commands.

## 13. Planned source organization

The existing top-level `admin/` folder contains planning documents. Put implementation under `src/admin/` and `server/admin/` rather than mixing documentation and runtime code.

```text
admin/
  plan2.md
src/
  admin/
    AdminApp.tsx
    AdminLayout.tsx
    pages/
      Overview.tsx
      Analytics.tsx
      Users.tsx
      UserDetail.tsx
      Profiles.tsx
      Stories.tsx
      StoryPreview.tsx
      Campaigns.tsx
      CampaignEditor.tsx
      Placements.tsx
      Media.tsx
      Inquiries.tsx
      Reports.tsx
      Settings.tsx
      Team.tsx
      Audit.tsx
      Health.tsx
    components/
      DateRangePicker.tsx
      MetricCard.tsx
      DataTable.tsx
      Timeline.tsx
      CreativePreview.tsx
  lib/
    analytics-client.ts
    ad-delivery.ts
    story-source.ts
server/
  auth/
  admin/
  analytics/
  ads/
  stories/
  storage/
migrations/
tests/
  admin-auth.test.mjs
  analytics.test.mjs
  snapshots.test.mjs
  campaigns.test.mjs
  admin-api.test.mjs
```

Exact filenames can evolve during implementation. Preserve the existing public routes, pure stats functions, growth/milestone features, image-export behavior, and hosting identity.

## 14. Implementation phases

### Phase 0 — Agree definitions and access model

- [ ] Decide whether GitHub login is optional or required before story generation.
- [ ] Approve separate labels for verified users, anonymous visitors, and profiles used.
- [ ] Set qualifying activity events, daily boundaries, bot/demo/preview exclusions, and tracking start date.
- [ ] Confirm owner bootstrap identity, initial roles, and recovery requirements.
- [ ] Set preview fidelity/retention expectations and initial ad placements.
- [ ] Define default retention and privacy/storage behavior.

**Deliverable:** product/data dictionary and finalized admin scope.  
**Exit gate:** “daily users,” “all-time users,” and “view their story” have unambiguous, implementable meanings.

### Phase 1 — Durable storage foundation

- [ ] Configure supported D1/object-storage bindings for the existing Worker deployment.
- [ ] Add reviewed, schema-only migrations and local test database setup.
- [ ] Implement repositories for identities, sessions, runs, snapshots, events, ads, and audit records.
- [ ] Add uniqueness constraints, indexes, pagination helpers, and versioned settings.
- [ ] Record tracking launch time; keep development/demo seed data separate from production analytics.
- [ ] Add backup/export and restore instructions using supported hosting capabilities.

**Deliverable:** durable storage layer and migrations.  
**Exit gate:** records survive restarts and are shared correctly across separate Worker instances.

### Phase 2 — Admin authentication and permissions

- [ ] Implement verified GitHub sign-in and secure session handling.
- [ ] Bootstrap the owner from server-verified identity.
- [ ] Add server permission checks and protected admin route shell.
- [ ] Add logout, expiry, revocation, unauthorized/forbidden states, and mutation protection.
- [ ] Add audit capture for privileged access/actions.

**Deliverable:** secure owner-accessible admin shell.  
**Exit gate:** anonymous/non-admin users cannot retrieve dashboard, snapshots, exports, media-management APIs, or mutate campaigns.

### Phase 3 — Accurate activity capture

- [ ] Remove `seen` Map mutations as the source of engagement totals.
- [ ] Add explicit sessions/story commands and idempotent snapshot creation.
- [ ] Instrument profile/story/growth/download/share lifecycle events.
- [ ] Distinguish actor identity from viewed GitHub profile and exclude support fetches.
- [ ] Implement validated ingestion tokens, deduplication, retry/backoff, and monitoring.
- [ ] Add aggregate reconciliation and timezone-aware daily records.
- [ ] Replace public counters with intentionally exposed durable aggregate endpoints.

**Deliverable:** trustworthy persisted usage data.  
**Exit gate:** retries, previews, cached reads, and previous-year prefetches do not inflate users or generations.

### Phase 4 — Overview and analytics

- [ ] Build responsive admin layout, date range, timezone display, and summary cards.
- [ ] Implement daily charts, new/returning users, active-now sessions, and funnel.
- [ ] Add date drill-down, filter persistence, freshness indicators, and empty/error states.
- [ ] Verify every dashboard number against controlled records and source queries.

**Deliverable:** daily and all-time activity dashboard.  
**Exit gate:** totals match persisted records and remain consistent across timezone boundaries, refreshes, and deployment instances.

### Phase 5 — User/profile directories and details

- [ ] Build searchable verified-user and used-profile lists with canonical GitHub names.
- [ ] Add alias lookup, first/last active, activity days, run counts, and filters.
- [ ] Add detail pages, session/event timelines, and story-history links.
- [ ] Implement server pagination/sorting and role-aware exports.
- [ ] Reconcile anonymous-to-verified identity linking without double counting.

**Deliverable:** owner can find people/profiles and inspect their recorded use.  
**Exit gate:** typed third-party usernames never become falsely verified user identities.

### Phase 6 — Recorded story preview

- [ ] Refactor story loading behind live/snapshot data sources.
- [ ] Capture data, prior-year inputs, configuration, ad revision, and renderer version.
- [ ] Implement authorized preview endpoint and player frame controls.
- [ ] Disable all visitor/ad metrics for admin preview and test downloads.
- [ ] Add fidelity labels, missing-asset/old-version handling, and current-story alternative.
- [ ] Audit preview access and verify snapshot immutability.

**Deliverable:** click any recorded run and replay its saved story.  
**Exit gate:** later GitHub data changes and ad edits do not silently alter the recorded run's content.

### Phase 7 — Campaign editor and media

- [ ] Create campaign list, advertiser records, draft editor, structured templates, and validation.
- [ ] Add safe logo/image uploads, previews, crop/alt-text controls, and media usage references.
- [ ] Add real story/landing placement previews using shared components.
- [ ] Add schedules, revision history, optimistic concurrency, and draft persistence.

**Deliverable:** owner can prepare and preview a campaign entirely in admin.  
**Exit gate:** invalid destinations, unsafe media, missing required fields, and unauthorized edits are rejected server-side.

### Phase 8 — Dynamic delivery, publish and pause

- [ ] Replace hardcoded story/landing ads with eligible published configuration.
- [ ] Implement placement assignment, schedule evaluation, priority/rotation, and frequency rules.
- [ ] Add atomic publish, config versioning/invalidation, resume/archive, and rollback.
- [ ] Pin ordinary story revisions while honoring emergency pause/fallback behavior.
- [ ] Add validated click redirects and placement-specific no-ad behavior.
- [ ] Extend card credits only after export/layout regression checks.

**Deliverable:** ads can be changed anytime without a code deployment.  
**Exit gate:** publish/pause propagation meets the stated target, and ad failure never traps or breaks the story.

### Phase 9 — Ad performance, reports and inquiry inbox

- [ ] Implement qualified impression visibility, validated click attribution, deduplication, and exclusions.
- [ ] Build campaign/placement/revision performance reports and CTR.
- [ ] Add bounded CSV/report jobs, expiry, permission checks, and formula-injection protection.
- [ ] Move sponsorship inquiries to a durable inbox with review status if included in release scope.
- [ ] Add scheduled owner reports only when their schedule/delivery channel is configured and authorized.

**Deliverable:** useful ad/usage reports and optional inquiry management.  
**Exit gate:** admin previews cannot increase campaign performance and reports reconcile to underlying accepted events.

### Phase 10 — Team, settings, retention and operational controls

- [ ] Add owner-managed memberships/roles and session revocation.
- [ ] Add timezone, retention, placement enablement, and allowed feature settings.
- [ ] Implement retention cleanup, deletion/anonymization, and aggregate reconciliation rules.
- [ ] Build searchable audit and health pages with bounded operational data.
- [ ] Document storage growth, ingestion failures, backup/restore and incident procedures.

**Deliverable:** manageable, auditable administration.  
**Exit gate:** critical changes are attributable and role/session changes take effect without relying on hidden frontend controls.

### Phase 11 — Verification and release

- [ ] Run metric, identity, permission, snapshot, campaign, upload, and report tests.
- [ ] Run browser flows on desktop/mobile for the admin shell and public story regressions.
- [ ] Verify production migrations, secrets, allowed origins, access boundaries and no-store headers.
- [ ] Exercise publishing, emergency pause, ad fallback, rollback, failed ingestion and unavailable database/media.
- [ ] Record browser verification gaps explicitly if Cloud preview tooling is unavailable.
- [ ] Deploy the application update while preserving the public Site's existing audience and protecting admin independently.
- [ ] Verify first real events in production, tracking start banner, campaign delivery, and owner access.

**Deliverable:** release report, owner guide, migration/rollback notes, and a working admin area.  
**Exit gate:** all core acceptance journeys below pass or a concrete blocker is documented before release sign-off.

## 15. Acceptance journeys and meaningful tests

### Usage and identity

1. Anonymous visitor opens the landing page without entering a username: visitor/session reporting works, no GitHub identity is invented.
2. Visitor opens `torvalds`: subject is Torvalds; actor is still anonymous unless authenticated.
3. The same visitor refreshes/retries one story request: no duplicate generation for the same idempotency key.
4. Previous-year growth data and social-image fetches do not add users or generations.
5. The same verified user uses two devices: one verified identity, multiple sessions.
6. Logins differing only by case resolve consistently; a GitHub rename preserves identity/history.
7. A user crosses midnight in Africa/Lagos: daily lists and totals use the correct day.
8. Multi-day unique totals are distinct users across the interval, not the sum of daily unique counts.
9. Duplicate, delayed, malformed, overlarge, bot, preview and demo events have the intended outcomes.
10. Unattributed/blocked telemetry is visible as a reporting limitation rather than silently becoming an exact human count.

### Story replay

1. Generate a story and save its run/snapshot.
2. Change the public GitHub data fixture and publish a new ad revision.
3. Admin opens the old run: original data and pinned creative remain available.
4. Current public story shows the current configuration, clearly separated from the recorded preview.
5. Admin preview, replay, share controls and test downloads do not increase public metrics.
6. Growth views use their captured prior-year inputs; missing historic inputs show unavailable state.
7. An unavailable historical renderer produces an honest fidelity warning.
8. Unauthorized requests to snapshot endpoints are rejected even if an attacker knows a run ID.

### Ads

1. Save an unfinished draft: it does not appear publicly.
2. Preview mobile/desktop placements with real components: no production impressions/clicks are added.
3. Publish a valid campaign: eligible new sessions receive it within the propagation target.
4. Edit/publish a revision: new stories receive the new creative, old run previews retain their original revision.
5. Pause a campaign: selection stops, outbound redirects are disabled immediately, and already-open stories apply the documented fallback bound.
6. Schedule boundaries, timezones, priority, weighting and frequency caps produce expected selections.
7. Expired/ineligible/no-media campaigns do not break story navigation.
8. Invalid click IDs cannot become arbitrary open redirects.
9. Duplicate visibility/click events do not inflate the selected counting definition.
10. Referenced historical media cannot be accidentally replaced/deleted in place.

### Admin and operations

1. Public visitors cannot access admin APIs, report downloads, or privileged mutations.
2. Role changes and session revocation apply server-side.
3. Two editors changing the same campaign receive a version conflict instead of silently overwriting each other.
4. Exports respect role/filter boundaries and safely encode CSV cells.
5. Retention/deletion jobs preserve referential integrity and rebuild affected aggregates as defined.
6. Database/event/media outages have observable errors and do not expose secrets or silently invent totals.
7. The existing public story, profile, growth-card, archive, comparison and PNG export tests still pass.

## 16. Delivery milestones

| Milestone | Included phases | Owner-visible result |
| --- | --- | --- |
| M1 — Secure foundation | 0–2 | Durable schema and protected admin login |
| M2 — Trustworthy usage | 3–5 | Daily/all-time metrics plus searchable GitHub user/profile directories |
| M3 — Faithful previews | 6 | Click a recorded story and replay its captured content |
| M4 — Editable advertising | 7–8 | Create, publish, change, schedule and pause ads without redeployment |
| M5 — Complete administration | 9–10 | Reports, performance, inquiry review, roles, retention, audit and health |
| M6 — Release-ready | 11 | Verified production deployment and owner documentation |

Ship internally in this order. Do not expose ad publishing before authentication/audit, or present lifetime statistics before durable event capture is active.

## 17. Final definition of done

- [ ] The owner can see today's active users and all-time verified-user totals with GitHub names where identity is known.
- [ ] Anonymous visitors and looked-up profiles remain distinguishable from verified people.
- [ ] Daily and all-time counts survive restarts, respect the selected timezone, and reconcile with stored records.
- [ ] Each user/profile record links to its recorded story history.
- [ ] Admin can replay captured story content/configuration with an explicit fidelity status.
- [ ] Preview activity is excluded from visitor counts, story funnels, and ad performance.
- [ ] Admin can create/edit/preview/publish/pause/schedule an ad without changing source code.
- [ ] Published ads reach the intended placements and editions within the documented propagation bound.
- [ ] Campaign revisions, media references, permissions, and important actions are auditable.
- [ ] User/report/snapshot access is protected by server-side authorization.
- [ ] Empty, failed, partial and unavailable data are clearly represented.
- [ ] Existing public features continue working.
- [ ] Tracking-start and retention behavior are documented; no unverifiable historical users are invented.
- [ ] Tests, migration/deployment checks, owner instructions and any browser-verification limits are delivered.

## 18. Decisions to settle when implementation starts

1. **Identity:** optional sign-in with separate visitor/profile lists, or mandatory GitHub sign-in for every generated story?
2. **Admin team:** owner only initially, or launch with analyst/ads-manager/viewer roles?
3. **Preview retention:** how long must snapshots and matching renderer/assets be retained?
4. **Ads:** story and landing placements first; should card credits and archive ads be included at launch?
5. **Counting:** exact completion rule, inactivity/session window, and impression visibility threshold.
6. **Retention:** raw event, session, snapshot, audit, and report-file lifetimes.
7. **Reports/inquiries:** manual downloads only initially, or also a configured recurring report and durable inquiry inbox?

These are implementation decisions, not reasons to leave the plan vague. The defaults and alternatives above make the first build concrete while keeping the identity and data limitations explicit.
