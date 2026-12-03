# Git Wrapped

A website to show your Git Wrapped for the year.

Turn a public GitHub profile into a year-in-code story, explore contribution patterns, customize a summary card, and compare your activity with a friend. This project began from the flows of [git-wrapped.com](https://git-wrapped.com/) and offers the original Classic design (default) plus the Rewind redesign with a custom folded-code logo. The owner can choose the live public UI in Admin → Website appearance. It supports the 2026, 2025, and 2024 editions. See [DESIGN.md](./DESIGN.md) for the design system.

**Live deployment:** [year-in-code-joshua.carvedgerbil8.chatgpt.site](https://year-in-code-joshua.carvedgerbil8.chatgpt.site). The Site currently uses public access.

> The main application is implemented, but this is not a certified pixel-identical clone. Payments and server-rendered PNG social previews remain integration work. The durable admin dashboard is documented in [admin/README.md](./admin/README.md). See [Current limitations](#current-limitations) and the implementation roadmap in [plan.md](./plan.md).

## Contents

- [Features](#features)
- [Technology](#technology)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Available commands](#available-commands)
- [Application routes](#application-routes)
- [API endpoints](#api-endpoints)
- [Architecture and project structure](#architecture-and-project-structure)
- [Data sources and metric definitions](#data-sources-and-metric-definitions)
- [Cards, downloads, and sharing](#cards-downloads-and-sharing)
- [Production deployment](#production-deployment)
- [Testing and verification](#testing-and-verification)
- [Current limitations](#current-limitations)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [Credits and asset usage](#credits-and-asset-usage)

## Features

### Your year as a story

- Enter a GitHub username without requiring visitors to sign in to GitHub.
- Play a timed story covering your introduction, longest streak, total contributions, best month, most active weekday, stars, and languages.
- Skip the stars or languages screen when the underlying data is empty.
- Move between screens with arrows, keyboard controls, taps, or swipes.
- Pause playback, hold the screen to pause, choose music, or replay the story.
- Preserve the selected user and current screen in the URL.
- Open a demo or explore featured community profiles.

### Cards and public profiles

- Four card designs: **Bento**, **Poster**, **Headline**, and **OG**.
- Five palettes for each design, giving twenty style/palette combinations.
- Three downloadable PNG formats: Story, Square, and Wide.
- Standalone profile pages with summary statistics, a card gallery, and detailed metrics.
- Share links for X, Facebook, LinkedIn, WhatsApp, Reddit, and Threads.
- Copy profile links, GitHub README Markdown, HTML embeds, or direct image URLs.

### Growth and personal milestones

- Open **Growth & milestones** from a story summary, or find the growth section on a public profile.
- Compare adjacent editions using **Same dates** (the default) or **Full calendars**.
- See changes in contributions, active days, longest streak, and active-day percentage.
- Treat a zero baseline as **New activity**, rather than displaying an infinite growth percentage.
- View language estimates with an explicit historical-data caveat; all-time stars are excluded from annual growth.
- Highlight the first active day in the selected year, busiest day, strongest seven-day window, and biggest comeback after at least seven observed quiet days.
- Download a growth card in Story, Square, or Wide PNG format, or copy a profile link that preserves the selected comparison period.

Comparison dates use the shared calendar cutoff. Leap days, unavailable calendars, missing dates, ties, and zero activity have explicit handling. Comebacks require complete recorded quiet days; missing data is not treated as inactivity.

### Comparisons and other pages

- Challenge another developer through a one-user comparison link.
- Compare two users across contributions, longest streak, active days, and stars.
- Show a winner or a draw using deterministic scoring.
- Explore the 2024 and 2025 archive editions.
- View the interactive dotted globe, entry counter, and recent-profile displays.
- Open the guide, sponsorship form with placement preview, utility pages, sitemap, and robots file.

The sponsorship form saves inquiries without charging users. Durable analytics, story snapshots, and advertising controls are available in the protected [admin dashboard](./admin/README.md).

## Technology

| Area | Implementation |
| --- | --- |
| User interface | React 19 and TypeScript |
| Development/build | Vite 6 with the React plugin |
| Styling | CSS with variable Archivo, Inter, and JetBrains Mono fonts |
| Icons | Lucide React |
| Globe | Canvas, D3 Geo, TopoJSON Client, and World Atlas |
| Browser image export | html-to-image |
| Server | Cloudflare Worker with the standard Fetch API |
| Production packaging | esbuild plus a custom asset bundler |
| Tests | Node.js built-in test runner |
| Current hosting | Codex Site |

The application uses a React single-page frontend with a Worker API. Although the planning document discusses Next.js as an option, the implemented project uses Vite and a Worker.

## Quick start

### Requirements

- A current **Node.js 24** release. The project uses native ES modules, JSON import attributes, and Node's environment-proxy support.
- npm.
- Internet access for GitHub requests and remote avatar images.

### Install and run

```bash
# Clone the repository.
git clone https://github.com/Omatsulijoshua/git-wrapped.git
cd git-wrapped

# Install the versions recorded in package-lock.json.
npm ci

# Start the development server.
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The development command enables `NODE_USE_ENV_PROXY=1` and binds Vite to `0.0.0.0:3000`. The proxy option helps in managed Cloud environments that supply proxy settings.

On Windows, or when using a shell that does not support the inline environment assignment in `npm run dev`, start Vite directly:

```bash
npx vite --host 0.0.0.0 --port 3000
```

### Try the main flows

- Enter `omatsulijoshua` to explore the saved reference account.
- Open `/2026?mock=1&u=demo` for the demo story.
- Open `/profiles/Omatsulijoshua` to browse cards without watching the story.
- Open `/vs/Omatsulijoshua/torvalds` for a recorded comparison baseline.
- Open `/2025` or `/2024` for archive editions.

Other valid usernames use the live public GitHub adapter and are subject to GitHub availability and rate limits.

## Configuration

### Environment variables

The expected optional variable is documented in [.env.example](./.env.example).

| Variable | Required? | Purpose |
| --- | --- | --- |
| `GITHUB_TOKEN` | No | A server-side GitHub token that increases the public API request limit in production |

The Worker reads `env.GITHUB_TOKEN`. Configure it through the deployment platform's secret/environment settings. Do not put it in client code, a `VITE_` variable, the hosting manifest, or a committed file.

**Local development detail:** the current Vite API middleware invokes the adapter with an empty environment object. Creating `.env.local` alone does not pass `GITHUB_TOKEN` into that adapter. Local development therefore uses unauthenticated GitHub requests unless the middleware is extended to supply a server-only environment value.

No token is required for the bundled account fixtures or demo. Admin storage uses D1. Production requires `APP_SESSION_SECRET` and `ADMIN_OWNER_EMAIL`; see [admin setup](./admin/README.md).

### Hosting identity

[.openai/hosting.json](./.openai/hosting.json) identifies the existing Site. It contains a project identifier, not an API token.

Preserve that identity when updating the existing deployment. If creating a separate hosted project, configure its own Site identity rather than deploying to the original owner's Site.

### Branding and content

| Change | Primary location |
| --- | --- |
| Featured users and descriptions | `src/lib/client.ts` |
| Main landing content | `src/Landing.tsx` |
| Header, footer, entry forms, sponsor strip | `src/Shared.tsx` |
| Palette names, swatches, and card layouts | `src/Cards.tsx` |
| Story timing, screens, and music | `src/Story.tsx` |
| Comparison, guide, sponsor, and archive content | `src/pages.tsx` |
| Design tokens, typography, and responsive rules | `src/style.css` |
| Provider behavior and saved fixture selection | `server/api.mjs` |

## Available commands

| Command | What it does |
| --- | --- |
| `npm ci` | Installs dependencies from the lockfile |
| `npm run dev` | Runs Vite and the development API middleware on port 3000 |
| `npm run check` | Runs TypeScript checks without emitting files |
| `npm run build` | Builds the frontend, embeds its assets, and bundles the production Worker |
| `npm test` | Runs statistics/API tests and tests against the built Worker |

**Build before running the full test suite.** `tests/worker.test.mjs` imports `dist/server/index.js`, so a fresh checkout needs this sequence:

```bash
npm run check
npm run build
npm test
```

For a statistics/API-only check before building:

```bash
node --test tests/stats.test.mjs
```

There is no separate `npm start`, `npm preview`, or lint script in the current package.

## Application routes

| Route | Purpose |
| --- | --- |
| `/` | Current-year landing page |
| `/?u={username}` | Current-year story over the landing page |
| `/?u={username}&s={screen}` | Story entry with a requested screen |
| `/2026` | Alternate current-year entry page |
| `/2026?u={username}` | Current-year story entry |
| `/2026?mock=1&u=demo` | Demo story |
| `/2026/{username}` | Alias for the current-year public profile |
| `/profiles/{username}` | Profile, card downloads, embeds, and detailed statistics |
| `/vs/{username}` | One-user challenge page |
| `/vs/{first}/{second}` | Two-user comparison result |
| `/2025` | 2025 landing page and story entry |
| `/2024` | 2024 landing page and story entry |
| `/profiles/{username}/2025` | Standalone 2025 result |
| `/profiles/{username}/2024` | Standalone 2024 result |
| `/sponsor` | Sponsorship page, inquiry form, and live placement preview |
| `/github-wrapped-2026` | Guide and FAQ |
| `/stats` | Edition/community information page |
| `/og` | Social-preview sample page |
| `/test` | Audio utility page |
| `/sitemap.xml` | Production sitemap |
| `/robots.txt` | Production crawler rules |

Unknown production routes return HTTP 404 while rendering the application's not-found view. The production Worker serves the HTML fallback for recognized application routes. Sitemap, robots, aliases, and profile social metadata are handled by the production Worker; Vite development behavior is not identical to those production handlers.

## API endpoints

The same API implementation is called by Vite's development middleware and the production Worker.

| Endpoint | Response |
| --- | --- |
| `GET /api/github/wrapped?username={username}&year={year}` | Raw profile identity, contribution calendar, stars, and language sizes |
| `GET /api/github/wrapped-card?username={username}&theme={index}` | 1200 × 630 SVG social/embed image |
| `GET /api/github/vs-card?a={first}&b={second}` | SVG comparison preview |
| `GET /api/github/wrapped-recent` | Recent usernames from this Worker instance |
| `GET /api/generated` | Count of distinct usernames seen by this Worker instance |
| `GET /api/live` | Recently active profile count and currently empty aggregate arrays |
| `GET /api/github/avatar?url={avatarUrl}&username={username}` | Same-origin avatar image with initials fallback; only validated GitHub avatar URLs are accepted |
| `GET /api/geo` | Country/city values when the hosting request provides them |

### Profile response shape

```json
{
  "username": "Omatsulijoshua",
  "name": "Omatsuli Joshua Toritseju",
  "avatarUrl": "https://avatars.githubusercontent.com/...",
  "year": 2026,
  "calendar": [
    { "date": "2026-01-01", "count": 0, "weekday": 4 }
  ],
  "stars": 22,
  "languages": [
    { "name": "TypeScript", "size": 112.9 }
  ]
}
```

The example is abbreviated. Derived display statistics are calculated by `src/lib/stats.mjs`; they are not all returned directly by this endpoint.

Supported years are 2024, 2025, and 2026. Invalid usernames/years return an error response. Missing users, upstream failures, and GitHub rate limits produce usable error messages rather than fabricated statistics.

The live data path uses GitHub's public user/repository APIs and public contribution-calendar HTML. It does not call the original git-wrapped.com API at runtime.

## Architecture and project structure

```text
Browser
  ├─ React pages and story player
  ├─ Shared metric calculations
  ├─ Shared card layouts
  └─ Browser PNG export
          │
          ▼
/api/* → server/api.mjs
          ├─ Saved reference fixtures
          ├─ Public GitHub profile/repository/calendar requests
          └─ In-memory caching and activity records

Production request → server/worker.mjs
          ├─ API routing
          ├─ Embedded frontend/font/image/music assets
          ├─ Profile metadata, aliases, sitemap, and robots
          └─ Application HTML fallback / HTTP 404
```

```text
.
├── .env.example                 # Optional server configuration names
├── .openai/hosting.json          # Existing Site identity
├── index.html                   # Vite HTML entry
├── package.json
├── package-lock.json
├── plan.md                      # Detailed phased roadmap and reference findings
├── public/
│   ├── brand/                   # Logo asset
│   ├── featured/                # Reference featured-card images
│   ├── fixtures/                # Saved account/year data
│   ├── fonts/                   # Local font files
│   ├── music/                   # Three 45-second loops
│   └── sponsors/                # Reference sponsor marks
├── scripts/
│   └── build-worker.mjs         # Embeds assets and bundles the Worker
├── server/
│   ├── api.mjs                  # Provider, fixture, cache, and image endpoints
│   ├── avatar.mjs               # Allowlisted same-origin avatar proxy/fallback
│   └── worker.mjs               # Production Fetch handler
├── src/
│   ├── main.tsx                 # Application entry, routes, and error boundary
│   ├── Landing.tsx
│   ├── Story.tsx
│   ├── Cards.tsx
│   ├── YearReview.tsx            # Growth, milestones, and downloadable growth cards
│   ├── Profile.tsx
│   ├── Globe.tsx
│   ├── Shared.tsx
│   ├── pages.tsx                # Comparison, sponsor, guide, archives, utilities
│   ├── style.css
│   └── lib/
│       ├── client.ts           # Client fetching, navigation, and shared helpers
│       ├── stats.mjs           # Pure derivation, ranking, and scoring functions
│       ├── insights.mjs        # Matched periods, deltas, and personal milestones
│       └── export.ts           # Stable image cloning and PNG export
├── tests/
│   ├── growth-card.test.mjs      # Server-rendered growth-card checks for all formats
│   ├── insights.test.mjs         # Growth, milestones, and avatar security/fallback
│   ├── stats.test.mjs
│   └── worker.test.mjs
├── tsconfig.json
└── vite.config.ts
```

`dist/` and `server/assets.generated.mjs` are generated during builds and ignored by Git. `node_modules/`, environment files, and deployment archives are also ignored. The `.env.example` template is intentionally tracked.

## Data sources and metric definitions

### Saved reference accounts

The application includes these reference snapshots:

- `Omatsulijoshua`, 2026.
- `Omatsulijoshua`, 2025.
- `torvalds`, 2026.

They provide deterministic reference matching. The 2024 calendar for `Omatsulijoshua` is reconstructed in the server adapter from the recorded legacy totals and month/weekday evidence. It is **not** a freshly fetched historical calendar.

Fixtures are selected before the live provider. These saved profiles therefore do not automatically update from GitHub. To switch a seeded profile to live data, remove its fixture mapping in `server/api.mjs`; to refresh the reference baseline, replace the saved JSON deliberately and update the corresponding test expectations.

### Live provider

For other usernames, the adapter:

1. Validates the username and edition.
2. Fetches public profile identity from GitHub.
3. Fetches up to 100 recently pushed repositories and the requested contribution calendar.
4. Builds daily calendar entries through the applicable cutoff.
5. Sums repository stars and estimates language sizes from non-fork repositories.
6. Caches the raw result in Worker-instance memory for one hour.

Repository pagination beyond the first 100 entries and contribution-weighted multi-language repository analysis are not implemented in this version. A failed repository request can yield incomplete stars/language data even if the calendar succeeds.

### Calculations

| Metric | Definition |
| --- | --- |
| Displayed “commits” | Sum of public contribution-calendar counts; this is not strictly Git commit-only activity |
| Active days | Number of calendar entries with a count greater than zero |
| Longest streak | Longest consecutive nonzero run; missing dates break a run and the first longest run wins a tie |
| Best month | Month with the highest contribution total; first maximum wins a tie |
| Best weekday | Weekday with the highest total, with Sunday represented as zero |
| Daily average | Total divided by the number of supplied calendar entries, rounded to one decimal |
| Stars | All-time stars across the fetched repositories, not stars earned in the selected year |
| Languages | Positive sizes sorted descending, top five selected, very small entries filtered, and percentages normalized to 100 |

Language percentage rounding distributes remaining percentage points by fractional remainder after flooring, so displayed percentages sum to 100.

Rank labels use fixed contribution thresholds, not a measured percentile across every GitHub user:

| Contributions | Display rank |
| --- | --- |
| 5,000+ | Top 0.5% |
| 2,000+ | Top 1% |
| 1,000+ | Top 2% |
| 500+ | Top 5% |
| 200+ | Top 20% |
| 50+ | Top 50% |
| Below 50 | Top 80% |

Power levels use separate thresholds:

| Contributions | Power level |
| --- | --- |
| 9,000+ | God Mode |
| 4,000+ | Super Saiyan |
| 2,000+ | Sage Mode |
| 1,000+ | Elite Class |
| 500+ | Ninja |
| 100+ | Adventurer |
| Below 100 | Rookie |

Comparisons award one point per higher value across total contributions, longest streak, active days, and stars. Equal values award no points. Best month and top language are informational rows and do not affect the winner.

## Cards, downloads, and sharing

| Format | PNG dimensions | Internal layout |
| --- | --- | --- |
| Story | 1080 × 1920 | 342 × 608 |
| Square | 1080 × 1080 | 540 × 540 |
| Wide | 1440 × 1080 | 720 × 540 |

`src/Cards.tsx` contains the shared card and composition components. The same designs are reused by story summaries, profile galleries, and browser exports.

Downloads use an attached, unscaled clone with animations disabled, wait for fonts and image decoding with bounded timeouts, and rasterize the selected design with `html-to-image`. GitHub avatars use a same-origin allowlisted proxy; failed images fall back to initials. Temporary clones are cleaned up on success or failure. The UI exposes preparing/error states. Actual cross-browser download verification remains outstanding.

The separate social/embed endpoints return **1200 × 630 SVG** compositions. They are not the same renderer as the PNG download layouts. Their current SVG output does not reproduce all card styles/palette combinations, and platforms requiring PNG Open Graph images may not display them. Browser PNG export and social-image rendering should be tested separately.

Share controls prepare links or invoke the browser's sharing capabilities where used. They do not automatically publish a post to an external account.

## Production deployment

### Build output

```bash
npm ci
npm run check
npm run build
npm test
```

The build performs two steps:

1. Vite writes frontend output and public assets into `dist/client/`.
2. `scripts/build-worker.mjs` embeds those files and bundles the API/Fetch handler into `dist/server/index.js`.

The resulting Worker default-exports an object with a `fetch(request, env, ctx)` handler. It serves the application and API together; uploading only the frontend to a static host will not provide the server endpoints.

The current build embeds assets directly, including the local fonts and shortened music loops. Consider external asset storage if future assets increase the Worker bundle beyond the hosting platform's size limits.

### Existing Site

Use the Site identity in `.openai/hosting.json`, push the exact source commit, and publish its matching build through the Sites workflow. Preserve the Site’s current access policy unless an access change is explicitly intended.

For the archive layout used by the current deployment:

```bash
tar -czf /tmp/git-wrapped-deployment.tar.gz .openai dist/server
```

The archive contains `.openai/hosting.json` and `dist/server/index.js` at those exact paths. It is build output, not a substitute for pushing the repository source. Do not commit deployment archives or credentials.

### Another Worker host

Configure a compatible Cloudflare Worker deployment around `dist/server/index.js`, supply server secrets through the host, and verify routes, deep-link fallback, assets, API requests, and error responses on that origin. The repository does not currently include a Wrangler configuration or a general deployment script for other hosts.

There is no database migration, persistent storage binding, or payment-provider setup included in the current deployment.

## Testing and verification

The recorded implementation validation passed:

- TypeScript checks.
- Production frontend/Worker build.
- Eighteen Node tests covering statistics, API responses, and built-Worker behavior.
- A live public GitHub lookup for another account in the managed environment.

The fixture test checks the 2026 reference account against:

| Metric | Expected snapshot |
| --- | --- |
| Contributions | 2,716 |
| Active days | 147 |
| Longest streak | 40 days |
| Streak dates | August 29–October 7 |
| Best month | September, 819 contributions |
| Best weekday | Monday, 474 contributions |
| Daily average | 8.1 |
| Rank / power | Top 1% / Sage Mode |
| Language percentages | 55%, 17%, 16%, 6%, 6% |

Tests also exercise matched date windows, zero baselines, leap years, missing-date comeback detection, strongest weeks, avatar host validation/fallback, language rounding, missing-day/tied streaks, equal-user comparisons, the recorded 4–0 comparison, invalid input, archive selection, SVG image dimensions, production routes, aliases, fonts/audio assets, metadata, sitemap, robots, and 404 responses.

### Browser verification status

Implementation browser QA was blocked by the Cloud environment: the managed preview relay timed out, and the browser tool could not initialize its sandbox. Passing Node tests does **not** establish visual parity, working gestures, or successful browser-generated downloads.

Use the browser journeys in [plan.md](./plan.md) to verify:

- Desktop/mobile typography, spacing, and overflow.
- Story timing, tap/swipe/keyboard navigation, pause, replay, and browser navigation.
- Autoplay restrictions and music switching.
- All four designs, five palettes each, and three PNG formats.
- Actual PNG dimensions, loaded fonts/avatars, and unclipped content.
- Clipboard, share links, embeds, and social previews.
- Missing users, slow connections, empty data, and rate-limit recovery.
- Archive and sponsorship-form behavior.

## Current limitations

| Area | Current boundary / remaining work |
| --- | --- |
| Visual fidelity | Original Rewind redesign; visual browser QA remains pending |
| Browser QA | Blocked during implementation; complete manual/browser regression testing before treating the release as production-verified |
| Saved profiles | Bundled snapshots take precedence over live fetching |
| 2024 reference account | Calendar reconstructed from limited recorded evidence |
| Live GitHub adapter | First 100 repositories only; language estimates differ from the reference's weighted backend; relies on public calendar HTML |
| API credentials | Optional production token supported; local middleware forwards server-only environment configuration |
| Concurrency | No in-flight request deduplication or durable cache |
| Live counters | D1-backed visitor/session and profile counts; tracking begins at this release |
| Globe statistics | Country/source/device aggregates use durable sessions; retention limits apply, and no fabricated live activity feed is shown |
| Sponsor inquiry | Durable server inbox with status and notes; no automatic email delivery |
| Payments | Checkout, reservation, verified payment webhooks, fulfillment, and weekly sponsor reports are not connected |
| Social images | SVG rather than PNG; separate simplified renderer with limited design/palette support |
| Archives | Older visual treatment implemented, but some original transitions and additional legacy summary behavior still need parity checks |
| Assets | Reference branding/sponsor marks/music need usage review or replacement before independent distribution |

The detailed phased work and acceptance criteria remain in [plan.md](./plan.md). Its checkboxes are a roadmap, not a claim that every listed integration is complete.

## Troubleshooting

### `npm test` cannot find `dist/server/index.js`

Build first, then run the full suite:

```bash
npm run build
npm test
```

### Port 3000 is already in use

Use another port for ordinary local development:

```bash
npx vite --host 0.0.0.0 --port 3001
```

On managed Cloud infrastructure, use its supported preview tooling instead of replacing reserved services or ports.

### GitHub cannot be reached or requests are rate-limited

Check network/proxy settings, retry after the rate-limit window, and consider a server-side `GITHUB_TOKEN` in production. A successful fixture/demo run does not prove that live GitHub requests are available. The public calendar HTML parser may need updating if GitHub changes its markup.

### A saved profile does not reflect new activity

Saved fixture mappings intentionally take priority. Update the fixture and tests, or remove that account/year mapping to use live data.

### Music does not start automatically

Browsers can block playback without a user gesture. Use the music control to select a track. Music Off is a valid state and should not prevent the story from playing.

### A PNG is missing an avatar or looks incorrect

Wait for assets/fonts, retry, check the remote image request and browser console, and test a different browser. Confirm the downloaded file itself rather than relying only on the on-screen preview. Visual/export regression testing remains outstanding.

### A shared link has no preview on a social platform

The current social-image endpoint returns SVG. Some social crawlers require a publicly accessible PNG/JPEG, and previews also depend on the Site’s current access policy. A production social-sharing rollout needs compatible server image rendering and an intentional access policy.

### Sponsor information disappears on another device

Inquiry data is stored in browser-local storage. There is no server inbox, shared database, or payment workflow in this version.

## Contributing

1. Read [plan.md](./plan.md) and the limitations above before extending a subsystem.
2. Create a focused branch and preserve existing route/data contracts.
3. Keep shared calculations in `src/lib/stats.mjs`; avoid separate conflicting metrics in cards, profiles, and comparisons.
4. Add meaningful tests for calculation/provider changes.
5. Run `npm run check`, `npm run build`, and `npm test`.
6. For UI changes, record desktop/mobile browser verification and inspect actual exported images when export behavior changes.
7. Document integration requirements and remaining limitations in the pull request.

Good next tasks include browser QA, a production PNG social-image renderer, a durable GitHub cache, better GitHub pagination/language analysis, and payment workflows.

## Credits and asset usage

- Visual/product reference: [git-wrapped.com](https://git-wrapped.com/).
- Original public API reference: [gabriel-pineda/git-wrapped-api](https://github.com/gabriel-pineda/git-wrapped-api). Its API behavior differs from this application's production adapter and it is not the source of the 2026 frontend.
- Public profile and contribution data: GitHub.
- UI and visualization dependencies are listed in [package.json](./package.json); consult their own licenses.

This is an independent recreation and is not an official GitHub product. Reference logos, sponsor marks, featured images, fonts, and music were included for the requested recreation. Their presence does not establish a sponsorship or permission for unrestricted reuse. Review the relevant asset terms and replace deployment-specific sponsor/contact content before independent distribution.

No project-wide license has been added. Do not assume the upstream API repository's license automatically applies to this entire recreation or to third-party media assets.

## Admin dashboard

Open `/admin` and sign in with the configured owner ChatGPT account. The dashboard includes daily/all-time audience metrics, GitHub profile directories, recorded story previews, dynamic ad management, media, team permissions, audit, CSV reports, and inquiries. See [the owner guide](./admin/README.md) for setup, counting definitions, publishing ads, retention, and operational limitations.
