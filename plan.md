# Git Wrapped clone — phased implementation plan

Reference: https://git-wrapped.com/  
Inspected: 3 December 2026  
Primary test account: `omatsulijoshua` (GitHub canonical login: `Omatsulijoshua`)  
Goal: reproduce the reference site's pages, appearance, story playback, data, cards, exports, comparisons, and archive editions.

## 1. How to use this plan

Follow the phases in order. Each phase has implementation tasks, deliverables, and an exit gate. Do not call the clone complete after building only the landing page or a static summary card. The 2026 story, independent profile page, image exports, embeds, comparisons, and legacy editions are all part of the requested scope.

Build against saved fixtures first, connect real GitHub data after the layouts and calculations agree, and finish with reference-versus-clone browser checks. A checkbox below means work to implement; it does not mean that feature has already been built.

### Evidence and limits

- **Observed**: visited in Chromium, read rendered content, exercised the stated interaction, or captured its response. Screenshots and inspection logs are in `research/` beside this file.
- **Source-confirmed**: determined from the reference's publicly served browser JavaScript, route manifest, or its linked public API repository. These are especially useful for exact tokens, durations, and calculation thresholds.
- **To verify**: platform-dependent behavior, interactions that timed out, states not fully exercised, or hidden production internals. These are explicit acceptance tasks rather than invented observations.
- The 2026 flow for `omatsulijoshua` was opened and navigated through `year`, `intro`, `streak`, `commits`, `month`, `day`, `stars`, `languages`, the timed sponsor screen, and the summary. The Share sheet was opened. Both 2024 and 2025 flows were submitted with the same account and stepped through to their summaries.
- The profile's four designs, palette controls, sizes, embed options, and detailed statistics were rendered and inventoried. A final browser pass successfully switched Square/Wide sizes, selected the HTML embed tab and downloaded a Bento Wide PNG. The file was decoded, visually inspected and confirmed to be **1440 × 1080** with the account's correct metrics. Earlier accessible-name selectors timed out; those logs are retained. Other styles/sizes, palette persistence and native sharing still need full verification.
- Mobile landing layout and switching range/tab controls were inspected at 390 × 844. The mobile story capture was still loading; full mobile story, gesture, and export parity remains an implementation verification task.
- Short-delay story captures can show zero during count-up animations or elements before entrance animations. Use settled profile/API values as the data baseline. Some full-page screenshots contain blank lazy-animation areas; they are not the intended final page layout.
- Sponsorship checkout was not submitted. Social links were inspected without publishing posts. No original production service credentials or private infrastructure were accessed.

## 2. Verified scope and route inventory

The public Next.js build manifest exposed the routes below; the sitemap and robots file corroborate the main public versus utility pages. Dynamic routes represent templates, so one implementation handles every username.

| Route | Purpose and observed behavior | Priority |
| --- | --- | --- |
| `/` | 2026 landing page; submit username in place; URL becomes `/?u=omatsulijoshua`, then gains a story `s` value | Core |
| `/?u={username}&s={screen}` | Story player over the landing route; preserves shareable state | Core |
| `/2026` | Same current-year entry experience | Core |
| `/2026?u={username}` | Alternate story entry; updates `s` as screens change | Core |
| `/2026?mock=1&u=demo` | Working demo story without requiring the visitor's username | Core |
| `/2026?u={username}&theme={index}` | Featured/shared story with an initial theme selection | Core |
| `/2026/{username}` | Alias resolves to canonical `/profiles/{CanonicalLogin}`; this is a profile destination, not the query-based story | Core |
| `/profiles/{username}` | Full 2026 public profile, card gallery, exports, embeds, stats, generate-your-own CTA | Core |
| `/vs/{username}` | Challenge page: “Can you beat @Omatsulijoshua?”, comparison input, four stats, copy challenge link | Core |
| `/vs/{a}/{b}` | Two-user comparison, winner, scoreboard, share card, another-pair form | Core |
| `/2025` | Older landing design; username submit launches 2025 story while path stays `/2025` | Full parity |
| `/2024` | Older landing design; username submit launches 2024 story while path stays `/2024` | Full parity |
| `/profiles/{username}/2025` | Standalone glass-style 2025 result with Download and Generate Your Wrapped | Full parity |
| `/profiles/{username}/2024` | Standalone glass-style 2024 result with Download and Generate Your Wrapped | Full parity |
| `/sponsor` | Sponsorship sales page and claim-slot modal | Full parity |
| `/github-wrapped-2026` | SEO guide, explanation, FAQ, featured profile links, entry forms | Full parity |
| `/stats` | Historical site statistics page; disallowed in robots | Utility parity |
| `/og` | Legacy social-preview/sample-card composition; disallowed in robots | Utility parity |
| `/test` | Internal-looking audio demo with `play` and `downlod` buttons; disallowed in robots | Utility parity |
| `/sitemap.xml` | Sitemap with landing, guide, featured profiles, sponsor and archive destinations | Required infrastructure |
| `/robots.txt` | Allows main pages; disallows `/api/`, `/test`, `/og`, `/stats` | Required infrastructure |
| Unknown route | Plain Next.js-style 404, “This page could not be found.” | Required |

`/_error` is also in the framework manifest. Implement proper error rendering rather than treating it as a navigation destination. Do not invent extra product pages such as dashboards, login, accounts, or settings.

### External destinations

The site links to GitHub user profiles, a feature-request board, Context.dev, Creem, PostHog, PullNotifier, social share endpoints, a contact email, and a public source repository. These are outbound links, not pages to recreate locally. Keep destinations configurable. For an independent deployment, configure its own branding/contact/payment details and avoid implying original sponsor relationships.

## 3. Exact 2026 visual foundation

Source-confirmed base tokens:

```css
--ink: #0B0B0B;
--paper: #F6F4EE;
--green: #39D353;
--lime: #D4FF3F;
--pink: #FF4FB0;
--cobalt: #2E3BFF;
--tangerine: #FF6A1F;
--lilac: #C9B3FF;
```

- Display: **Archivo**, weight 900, variable width 125%, letter spacing approximately `-0.05em`.
- Body headings: Archivo, weights 700–800, variable width approximately 105%.
- Paragraphs: **Inter**, weight 500.
- Uppercase labels/code: **JetBrains Mono**, weight 700; base labels 12px/16px with `0.1em` tracking.
- Main desktop content is approximately 1,032px wide at a 1,440px viewport. Measure actual containers at each breakpoint before freezing tokens.
- The design uses large heavy typography, paper backgrounds, ink sections, pill controls, thin black outlines, bright flat tiles, offset black shadows, tilted squares, contribution grids, and rounded avatars.
- Story reference canvas: **390 × 844**, with a shorter reference height of **720**, 24px horizontal gutter, 342px inner width. At 1,440 × 1,000 the tall story frame is centered with approximately 28px corner rounding and arrows outside the frame.
- Transition tokens: 120/240/480/720/1,100ms; ease-out `[0.16, 1, 0.3, 1]`; ease-in-out `[0.65, 0, 0.35, 1]`; spring snap stiffness 520/damping 30; spring bounce stiffness 300/damping 14.
- Keep 2024/2025's older dark gradient/glass presentation separate. Do not apply the new 2026 typography/layout to the archive pages.

## 4. Page and interaction specifications

### 4.1 Landing page

Section order:

1. Narrow dark live-visitor banner with pulse dot, current visitor count, location greeting when available, and PostHog credit.
2. Header: lime logo mark, “GitHub Wrapped”, small year, Sponsor and 2025 links.
3. Two-column hero on paper: “Your year / in code.”, explanation, pill username form, “Watch a demo”, “Missed 2025?”, and sponsor logos. Right side is a contribution-cell illustration with a tilted lime 2026 tile.
4. Ink generation-count section: oversized total, explanation, two animated rows of circular recent-user avatars. Avatar links open GitHub.
5. Ink live analytics section: range pills, visitor statistics, rotating dotted globe, country locations and avatars, feed events, zoom/reset controls, attribution.
6. Paper featured profiles: six card previews linking to query-based stories, username/avatar, description, style label.
7. Head-to-head form with `you` and `a-friend` username fields.
8. Sponsor strip and sponsor CTA.
9. Footer with feature-request, source, sponsor, and previous-edition links.

Behavior:

- Submit by Enter or CTA. Fetch data, show a full-screen story loader, and update query state without an unnecessary page reload.
- Observed loader has “FETCHING 2026 · {progress}%”, username, changing progress copy, branding, and music control. Source specifies a minimum loading presentation of about 2.6 seconds; do not show completed data until fetching succeeds.
- A user-initiated submission activated Techno House in the observed run; a cold direct shared link displayed Music Off. Handle browser autoplay restrictions rather than assuming sound can always start.
- Missing-user request returned to the entry UI, removed `u`/story state, and displayed `GitHub user "…" was not found.` inline.
- Source username validation pattern is `^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}$`. Match reference trimming and optional `@` handling after explicitly checking those cases.
- Range pills: Live, Today, 7 days, 30 days. Preserve loading and failure states instead of substituting invented visitors.
- Desktop globe has a side statistics card/feed; compact layouts expose Countries, Sources, Devices, Feed tabs below the globe. Mobile primary button shortens to “Unwrap →”.
- Source also exposes sponsor hover/focus popovers with name, tagline and Visit CTA. Implement mouse, keyboard and touch behavior deliberately.

### 4.2 2026 story sequence

| Order | `s` value | Background | Content | Source duration |
| --- | --- | --- | --- | --- |
| Before story | loading | Ink | Username, fetching progress, rotating copy | Until data succeeds, minimum presentation ~2.6s |
| 1 | `year` | Lime | Oversized stacked `20` / `26`, “Your year in code is ready”, tap prompt | 4.0s |
| 2 | `intro` | Green | “Hey, Omatsuli.”, avatar/login and personal intro | 5.4s |
| 3 | `streak` | Cobalt | Count-up longest streak, date range, consistency copy | 12s |
| 4 | `commits` | Pink | Repeating `git commit` bands, count-up, supporting copy | 12s |
| 5 | `month` | Tangerine | Best month, commit total, animated 12-month bars | 12s |
| 6 | `day` | Lilac | Animated weekday typography, winning day and its total | 12s |
| 7 | `stars` | Ink | Stars animation, total labelled **all time** | 12s; omitted when stars = 0 |
| 8 | `languages` | Paper | Top-five language presentation with percentages | 12s; omitted when empty |
| 9 | `ad` | White with blue sponsor accents | Context.dev ad, countdown, animated request/response demonstration, CTA, Back | 10s when current sponsor exists |
| 10 | `summary` | Ink | Card carousel, palettes, Share, Save image, Replay, Beat them?, Make yours | No auto-advance |

Source has an alternate 8-second sponsor/fallback screen when the active sponsor is absent. Current Context.dev ad disabled forward navigation during its countdown and advanced to summary after completion. Reproduce the difference between current unskippable ad and fallback once-per-session behavior from the story configuration.

Player requirements:

- Progress segments track the actual included screens; omitted data screens must not leave dead progress entries.
- Previous/next arrow buttons, keyboard Left/Right, touch/swipe navigation, tap zones, and Space pause handling. Source has a 220ms hold threshold for press-to-pause and gesture discrimination.
- Source prevents story navigation from consuming clicks/typing on buttons, links, inputs, radio controls, and no-navigation elements.
- Preserve `u`, compatible `theme`, `mock`, and `s` query state. Refresh and browser navigation must behave predictably.
- Model transition and pause state explicitly. Use one clock so progress, counters, charts, captions and auto-advance stay synchronized.
- Honor document visibility, reduced motion and small-height displays. Verify these in a real run; some reduced-motion inspection attempts remained in loading, so do not copy an unverified broken state.
- Music choices are Techno House, Acoustic Indie, Chill Lofi, Music Off. Only one audio element should play. Confirm cycling order, cleanup, mute and paused-tab behavior.
- Summary has its own Back control; next is disabled. A user can replay, open a challenge, or start again.
- Previous-year data is fetched during the current story. Source includes a year-comparison dialog. Verify its trigger and exact copy before final implementation.

### 4.3 Summary cards, Share and Save image

Carousel order is **Bento → Poster → Headline → OG**. Keep selected palette separately for each style. Include style buttons/dots, swipe affordance, palette swatches, and the source's card transition effects.

| Style | Visual structure | Five named palettes |
| --- | --- | --- |
| Bento | Avatar/title, colorful stat tiles, language bar, power strip, contribution heatmap | Festival on ink; Festival on paper; GitHub greens; Cobalt pop; Sunset |
| Poster | Solid-color poster, compact languages/peak moments, large ruled numeric rows, heatmap | Commit green; Lime; Hot pink; Lilac; Tangerine |
| Headline | Large “This year I shipped …” statement, supporting stat tiles and heatmap | Ink × lime; Ink × green; Ink × pink; Cobalt × lime; Paper × cobalt |
| OG | Dark/light glass panels, subtle grid, contribution calendar, two-column metric tiles | Graphite; Frost; Midnight; Sand; Aurora |

Do not confuse a featured link's numeric `theme` query with card-style order. The source has style-specific palettes and its own query mapping; inspect that mapping before committing URL semantics.

Share sheet, observed:

- Rounded paper bottom sheet inside the story with dimmed backdrop and Close button.
- “Post your link”: X, Facebook, LinkedIn, WhatsApp, Reddit, Threads.
- Copy link with copied feedback; share destinations encode the profile URL and stat summary.
- “Embed on GitHub”: live card preview, Markdown code, Copy button, explanation that the image stays updated.
- Shared summary links use canonical `/profiles/{username}` in the observed sheet.
- Opening a share destination must never itself publish content.

Save-image sheet, source-confirmed; complete its interactive verification during implementation. The standalone profile's Wide download was independently verified:

| Format | Download pixels | Internal layout dimensions | Intended use |
| --- | --- | --- | --- |
| Story | 1080 × 1920 | 342 × 608 | Instagram/TikTok stories |
| Square | 1080 × 1080 | 540 × 540 | Instagram/LinkedIn posts |
| Wide | 1440 × 1080 | 720 × 540 | X/Facebook/slides |

- Preview changes with the format radio control.
- Download button shows preparing state, prevents duplicate work, handles errors, and uses current style/palette.
- Native image sharing is capability-dependent; provide download fallback.
- Browser export waits for fonts and rasterizes the dedicated card layout. Source retries rasterization on Safari; verify whether the chosen renderer needs equivalent handling.
- **The embed/OG image is a separate 1200 × 630 composition.** Do not use the 1440 × 1080 Wide export as the embed image.

### 4.4 Standalone 2026 profile

- Resolve canonical login case. Both `/profiles/omatsulijoshua` and `/2026/omatsulijoshua` resolved to `/profiles/Omatsulijoshua` in inspection.
- Header shared with the 2026 marketing shell.
- Centered avatar, username-specific large heading, rank/power/language subtitle.
- Four accent stat tiles: commits, streak, stars, best month.
- Watch story and GitHub profile actions.
- Download gallery with Story/Square/Wide controls and four simultaneous card previews. Each style has its own five swatches and download button.
- Embed section with image preview, independent palette choices, README (Markdown)/HTML/Image URL tabs, copy feedback and 1200 × 630 image link.
- Detailed table: commits/daily average, streak/date range, best month/total, peak weekday/total, stars, top languages/percentages, rank/power.
- Dark generate-your-own CTA, username form, footer.
- Server-render meaningful text and social metadata so crawlers and messaging previews do not need to run the story.

### 4.5 Comparisons

Single challenge page:

- Challenger avatar/login, `?` opponent, “Can you beat @…?” heading, input and Compare CTA.
- Four baseline stats: commits, longest streak, active days, stars.
- Copy challenge link with feedback.

Two-user result:

- Side-by-side people, winner badge, headline and win count.
- **Four scoring rows** with relative bars: commits, streak, active days, all-time stars.
- Best month and top language are extra rows and do not affect the score.
- Score each row independently; handle equality, overall draw, zero values, and extreme ratios without division by zero.
- Share-card preview and Share the result action; another-pair form and footer.
- `Omatsulijoshua` versus `torvalds` showed torvalds winning **4–0**. Do not hardcode that result.

### 4.6 Legacy editions

- Reproduce their distinct dark, gradient/glass style, headings, input forms and featured profile grids.
- 2025 includes Featured Users with social links; 2024 links forward to 2025.
- Both launch in-place after “Counting your commits… / This might take a moment…” loading text.
- Both have 10 observed story steps: year, intro, streak, commits, best month, best weekday, stars, languages, PullNotifier ad, summary.
- Controls use Previous story, Share story, Pause, Next story. Music Player is separate and offers Acoustic Indie, Techno House, Chill Lofi and mute.
- PullNotifier ad: “Are you using Slack?”, developer-productivity copy, Check it out CTA.
- Summary is a glass-style stat card with rank, streak, commits, month, day, stars, top language and power level; includes Download.
- 2025 summary additionally rendered a 2024-versus-2025 comparison with six metric rows and a View more stats affordance. Verify how that affordance behaves.
- Standalone year-profile routes offer Download and Generate Your Wrapped. Use the requested year consistently; some legacy document titles still say 2025 even on 2024 routes. Treat that as a reference metadata defect, not a desired new feature.

### 4.7 Sponsor, guide, utility and failure pages

Sponsor:

- Hero, metrics, benefits, four slot cards, story-screen preview, questions, second CTA, contact link and shared footer.
- At inspection: three slots sold (Context.dev, Creem, PostHog), slot four open at **$3,000** for 2026. This is reference content, not a price or availability promise for the clone.
- Claim-slot modal opens from either CTA. Fields: company/product name, website, logo URL, one line of copy, contact email. Copy limit is 60 characters with a live counter; form contains a live placement preview.
- Continue to payment leads toward Stripe according to visible copy. Do not implement a successful purchase as just a client redirect; add a server-created checkout and verified webhook in the payments phase.
- Closing, validation, focus trapping, scroll locking, sold-out state, cancelled payment and successful payment need explicit checks.

Guide:

- Explain what Wrapped is, how to generate it, supported metrics, featured profile links, FAQ, top/bottom entry forms.
- FAQ explains public data, optional public private-contribution counts, embeds, independent GitHub affiliation and archive edition.

Utilities:

- `/stats`: historical metrics, Product Hunt result, traffic source ordering, country counts. Use a configurable historical dataset rather than the clone's new traffic.
- `/og`: legacy promotional/card sample page; `/test`: tiny audio prototype. Include late for route completeness and keep out of indexing.
- Return proper HTTP 404/500 responses; supply inline invalid-user, network, rate-limit, export and unavailable-live-data states.

## 5. Data contracts and exact calculation rules

### Reference account baseline

These are inspection snapshots, not permanent expectations for a live account:

| Metric | 2026 | 2025 legacy result | 2024 legacy result |
| --- | --- | --- | --- |
| Contributions displayed as commits | 2,716 | 3 | 4 |
| Longest streak | 40 days, Aug 29–Oct 7 | 2 days | 2 days |
| Best month | September, 819 | September | February |
| Best weekday | Monday, 474 | Sunday | Tuesday |
| Active days | 147 | Derive from year calendar | Derive from year calendar |
| Stars shown | 22 | 22 | 22 |
| Top language | TypeScript | TypeScript | TypeScript |
| Display rank | Top 1% | Top 80% | Top 80% |
| Power level | Sage Mode | Rookie | Rookie |

2026 displayed top-five percentages: TypeScript 55%, JavaScript 17%, Dart 16%, C# 6%, CSS 6%. Average displayed on profile: 8.1 per day.

### Raw and derived models

```ts
type WrappedRaw = {
  username: string;
  name: string | null;
  avatarUrl: string;
  year: number;
  calendar: Array<{ date: string; count: number; weekday: number }>;
  stars: number;
  languages: Array<{ name: string; size: number }>;
};

type WrappedDerived = {
  username: string;
  firstName: string;
  initials: string;
  year: number;
  totalCommits: number;
  commitsPerDay: number;
  activeDays: number;
  longestStreak: number;
  streakStart: string | null;
  streakEnd: string | null;
  monthly: number[];
  weekday: number[];
  bestMonth: { index: number; name: string; commits: number };
  bestDay: { index: number; name: string; commits: number };
  stars: number;
  languages: Array<{ name: string; percent: number }>;
  rank: string;
  rankPercent: number;
  power: string;
};
```

Retain raw calendar/avatar data alongside derived stats for cards and heatmaps.

Source-confirmed 2026 calculations:

- Total displayed “commits” = sum of contribution-calendar counts. This is not necessarily Git's commit-only count. Preserve the reference metric semantics throughout all surfaces.
- Active days = calendar entries with count > 0.
- Longest streak = longest consecutive run of nonzero calendar days. Source keeps the first longest run on ties. Normalize dates and fill missing days before calculation.
- Monthly/weekday totals aggregate the same calendar. Weekdays use Sunday=0 through Saturday=6. First maximum wins on a tie.
- Daily average = total divided by the supplied calendar length, rounded to one decimal, denominator at least one. The profile's 8.1 follows this source rule; do not silently divide every current year by 365.
- Rank thresholds: ≥5,000 → Top 0.5%; ≥2,000 → Top 1%; ≥1,000 → Top 2%; ≥500 → Top 5%; ≥200 → Top 20%; ≥50 → Top 50%; otherwise Top 80%.
- These ranks are threshold-based labels, not a measured percentile from all GitHub users. Do not build an unnecessary global ranking database.
- Power thresholds: ≥9,000 God Mode; ≥4,000 Super Saiyan; ≥2,000 Sage Mode; ≥1,000 Elite Class; ≥500 Ninja; ≥100 Adventurer; otherwise Rookie.
- Languages: discard nonpositive sizes, sort descending, take up to five, drop non-leading entries below 1% of the first top-five sum, renormalize remaining entries, floor percentages, then distribute leftover percentage points by descending fractional remainder. Display sums must equal 100.
- First name = first nonempty name token, falling back to username; derive initials with a robust fallback.
- Stars are shown as all-time and comparison copy says over each user's top repositories. Do not present them as stars earned only in the selected year.

### Important API-source distinction

The footer links to the MIT-licensed [git-wrapped-api repository](https://github.com/gabriel-pineda/git-wrapped-api). It contains an older/smaller Next.js API application, **not the production 2026 frontend**. Its documented `/api/stats` response, top-three language logic and rank strings differ from the observed production wrapped JSON and 2026 UI. Reuse suitable server code after reviewing its license and behavior, but do not assume it can be deployed unchanged to reproduce the site.

Production browser code includes a contribution-repository language query and weighted language behavior; preserve the production adapter's semantics when implementing it. The guide's general description of language sizes is not sufficient to infer every backend weighting rule. Final provider limits, pagination and fallback rules remain a Phase 2 source-comparison task.

### Reference API surfaces

| Endpoint | Observed/source-confirmed role |
| --- | --- |
| `GET /api/github/wrapped?username={u}&year={year}` | Raw user, year calendar, stars, language size values; 2026 and 2025 responses captured |
| `GET /api/github/wrapped-card?username={u}&theme={n}` | Live 1200 × 630 social/embed image |
| `GET /api/github/vs-card?a={a}&b={b}` | Comparison preview image |
| `GET /api/github/wrapped-recent?limit=60` | Recent usernames for avatar displays; observed successful response |
| `GET /api/generated` | `{ total_count }`; observed successful response |
| `GET /api/live` | Live count, country/source/device aggregates; observed successful response |
| `GET /api/geo` | Optional country/city greeting; observed successful response |
| `/api/pulse` | Referenced in sponsor/browser source; method/body and persistence need verification |
| `/api/stats?username={u}&year={year}` | Public repository's legacy API contract; not interchangeable with wrapped JSON |

The clone should own its providers and APIs. Do not make its production functionality depend on indefinitely calling the original site's API.

## 6. Recommended architecture

Implementation recommendation, not a claim about inaccessible original infrastructure:

- Next.js + TypeScript. App Router is suitable for a new codebase; preserve the observed external route behavior even though the reference uses Pages Router.
- CSS variables and CSS Modules for precise design; optional utility classes for layout. Avoid pulling in two full UI frameworks just to recreate archive styles.
- Motion/Framer Motion for synchronized animations, springs, carousel and sheets.
- Server-only GitHub GraphQL/REST adapter with an appropriately scoped token; browser never receives the token. Public-user generation requires no visitor login.
- Shared pure stats functions used by stories, profiles, comparison results and all image renderers.
- Shared card-layout components for browser preview and downloadable images. Dedicated server social-image renderer for the 1200 × 630 embed endpoint.
- A cache abstraction, initially in-process for development; durable KV/Redis or database-backed cache for production.
- Postgres or equivalent only where persistence is useful: unique generation records, recent profiles, sponsor claims and aggregate event data.
- Lazy-loaded globe renderer, isolated from story/player and server-rendered content. Match dotted-landmass/glow appearance with an appropriate canvas/WebGL implementation and provide a fallback.
- Payment integration behind a provider interface and disabled/test-mode configuration until the payment phase.

Suggested structure:

```text
src/
  app/                       # Exact route templates and API handlers
  components/
    shell/                   # Header, footer, entry forms, sponsor strip
    landing/                 # Hero, marquee, featured profiles, globe analytics
    story/                   # Engine, clock, input handling, screens, music
    cards/                   # Bento, Poster, Headline, OG, format layouts
    profile/                 # Gallery, embed controls, detailed stats
    comparison/              # Challenge, score logic, result, share controls
    legacy/                  # 2024/2025 shells, screens and summary cards
    sponsor/                 # Slot list, form, placement preview
  lib/
    github/                  # Server requests, pagination, response adapters
    stats/                   # Pure calculations, rank, languages, comparison
    export/                  # Browser rasterizer and native share fallback
    images/                  # Social/embed image rendering
    analytics/               # Local event contract, aggregation, geolocation
    cache/                   # TTL, deduplication, stale refresh
    config/                  # Seasons, sponsors, links, card palettes
  fixtures/                  # Frozen account/demo/edge-case datasets
  styles/                    # Fonts, exact tokens, responsive rules
tests/
  unit/                      # Calculations and scoring
  integration/               # API/cache/image contracts
  e2e/                       # Real visitor flows and screenshots
public/                      # Licensed/recreated logos, fonts, music, flags
research/                    # Existing reference evidence; not runtime app code
```

## 7. Implementation phases

### Phase 0 — Lock the reference and remove ambiguities

**Depends on:** this document and the saved inspection evidence.

- [ ] Create a route checklist from Section 2 and a state checklist from Section 4.
- [ ] Capture settled screenshots at 390 × 844, 768 × 1024 and 1440 × 1000. Scroll through lazy sections before taking full-page shots.
- [ ] Capture each 2026 story at an agreed timestamp, before auto-advance; record short transition samples for counters, charts and tile morphs.
- [ ] Finish checking Save image, palette switching, size switching, actual PNG downloads, native sharing and clipboard feedback.
- [ ] Verify the previous-year comparison trigger, browser Back/Forward, direct-link resume, selected-theme mapping, music cycling and invalid input variants.
- [ ] Inspect zero-stars/no-language accounts using controlled fixtures or appropriate public accounts; distinguish conditional screens from errors.
- [ ] Record exact breakpoints and font metrics from CSS/computed styles. Inventory source assets and their reuse terms; recreate assets where necessary.
- [ ] Compare the public API code against production browser adapter behavior, especially languages, repository limits and rank labels.
- [ ] Keep a short discrepancy list: stale archive titles, source-guide/backend differences, delayed imagery and fluctuating live counts.

**Deliverables:** route/state matrix, stable fixtures, reference screenshots, motion notes, asset list, resolved query mapping.

**Exit gate:** every requested major page has evidence and any unresolved behavior is explicitly assigned rather than guessed.

### Phase 1 — Project foundation, routes and design tokens

**Depends on:** Phase 0.

- [ ] Initialize Next.js/TypeScript, linting, formatting and the chosen package manager lockfile.
- [ ] Add local fonts/variable axes, exact color tokens, shared typography and motion constants.
- [ ] Build header, footer, buttons, username input, palette swatch, modal/sheet and reusable stat tiles.
- [ ] Scaffold every route, redirects/aliases, canonical login handling, 404 and error boundary.
- [ ] Add fixtures mode and centralized season/sponsor/outbound-link configuration.
- [ ] Make fixture and real-provider selection a server/config choice, not a visible technical option in the visitor flow.

**Deliverables:** navigable shell and token gallery with all route templates.

**Exit gate:** routes render, fonts load, shared UI matches reference at desktop/mobile, no horizontal overflow or hydration errors.

### Phase 2 — GitHub data, calculations and caching

**Depends on:** Phase 1.

- [ ] Implement raw/derived contracts and a server-only GitHub adapter.
- [ ] Fetch profile identity, requested-year contribution calendar, relevant repository/language information and stars with explicit limits/pagination.
- [ ] Normalize full dates, leap years, current-year cutoff and weekdays before derivation.
- [ ] Implement all Section 5 rules as pure functions, including language rounding and first-maximum tie behavior.
- [ ] Preserve legacy API differences through a year/contract adapter instead of duplicating data logic throughout components.
- [ ] Add validation, not-found errors, upstream-rate-limit responses, timeout/retry rules and useful retry UI.
- [ ] Cache by normalized username/year; coalesce simultaneous requests; use stale data during refresh where safe. Make TTLs configurable, with longer archive TTLs.
- [ ] Add server API fixtures and negative cases. Never expose token values in browser responses or error logs.

**Deliverables:** working wrapped API, tested metrics, cache adapter, frozen fixtures.

**Exit gate:** the saved `Omatsulijoshua` fixture produces 2,716 commits, 40-day streak, September/Monday, the exact top-five percentages and correct rank/power on every consumer.

### Phase 3 — Complete landing page

**Depends on:** Phases 1–2; live analytics can use local fixtures until Phase 9.

- [ ] Recreate hero and heatmap illustration, header/banner and sponsor strip.
- [ ] Build generation count and two avatar marquees with fallback images and reduced-motion support.
- [ ] Lay out analytics/globe section and its desktop/mobile variants.
- [ ] Build six featured profile previews, descriptions and correct query links.
- [ ] Add head-to-head form, sponsorship CTA and footer.
- [ ] Connect username submit, loading state, missing-user recovery, Enter handling and demo link.
- [ ] Preserve actual section spacing and responsive ordering. Do not judge the page only above the fold.

**Deliverables:** complete responsive landing page connected to the provider interface.

**Exit gate:** username → loader → story entry works; all visible navigation destinations resolve; screenshots match section by section.

### Phase 4 — Story engine and playback controls

**Depends on:** Phases 1–3.

- [ ] Create a typed screen registry with conditional screens and duration metadata.
- [ ] Implement one pausable clock, progress segments, finite/infinite screens and transition guards.
- [ ] Build centered desktop frame and full mobile presentation using viewport/safe-area measurements.
- [ ] Add arrows, tap zones, keyboard, swipe and hold-to-pause with correct interactive-element exclusions.
- [ ] Synchronize `u`/`s`/`theme`/`mock` URL state without re-fetching on each screen change.
- [ ] Implement loading/error exits, direct-link entry, replay and query cleanup.
- [ ] Add music lifecycle, source selection and browser-autoplay fallback.
- [ ] Add sponsor countdown gates, back behavior and once-per-session fallback handling.

**Deliverables:** working engine with placeholder screen contents and real navigation.

**Exit gate:** a complete playback run, manual navigation, pause/resume, refresh/resume and repeated replay produce no skipped/duplicated screens or overlapping audio.

### Phase 5 — All animated 2026 screens

**Depends on:** Phase 4 and tested Phase 2 metrics.

- [ ] Implement year/intro layouts, avatar greeting and staged text.
- [ ] Build streak count-up and date-range composition.
- [ ] Build repeating commit bands, total counter and captions.
- [ ] Build monthly bar-chart animation and weekday typography choreography.
- [ ] Build star screen and top-language reveal/percentages with conditional omission.
- [ ] Reproduce tile transforms, contrast changes, background transitions and progress timing from Phase 0 evidence.
- [ ] Build the 10-second sponsor screen, countdown, request/response animation and external CTA.
- [ ] Verify reduced-motion rendering reaches complete readable values immediately rather than freezing animations/data flow.

**Deliverables:** visually matched complete current-year story through sponsor.

**Exit gate:** each screen agrees with reference composition and data at the same captured time; omitted-data cases maintain correct progress/navigation.

### Phase 6 — Cards, carousel, palettes and exports

**Depends on:** Phases 2 and 4–5.

- [ ] Implement all four card styles, five palettes per style, and contribution-calendar rendering.
- [ ] Build Story/Square/Wide composition variants; rearrange content for aspect ratio rather than stretching screenshots.
- [ ] Implement carousel selection/swipe, palette persistence per style, transition masks/springs and summary controls.
- [ ] Build Share and Save sheets, accessible focus behavior and close/backdrop handling.
- [ ] Add clipboard feedback and encoded share links for all six observed destinations.
- [ ] Add font/avatar readiness, rasterization, cancellation/error handling and correct filenames for PNG export.
- [ ] Add native file sharing only when supported and usable download fallback everywhere.
- [ ] Implement separate 1200 × 630 embed/social renderer and canonical link/README generation.
- [ ] Reuse the same normalized metrics and palette definitions across preview and export.

**Deliverables:** 60 download combinations (4 styles × 5 palettes × 3 sizes), sharing and dynamic embed image.

**Exit gate:** representative files from every style/size are decoded and checked for exact dimensions, loaded fonts/avatars, no clipped content and matching values. Every palette renders correctly. All 60 combinations pass an automated render smoke check.

### Phase 7 — Public profile pages and SEO guide

**Depends on:** Phases 2 and 6.

- [ ] Implement complete profile hero/stat tiles, story/profile links and four-card gallery.
- [ ] Add independent per-style swatches and global output-size controls.
- [ ] Build embed preview and Markdown/HTML/Image URL tabs; keep copy/download output aligned with selected settings.
- [ ] Build detailed metrics table, generate-your-own CTA and missing-profile state.
- [ ] Implement `/2026/{username}` alias/canonical case behavior.
- [ ] Build `/github-wrapped-2026` with reference sections, FAQs, featured links and entry forms.
- [ ] Server-render metadata, canonical URLs, social images and appropriate structured data.

**Deliverables:** shareable indexable profiles and complete guide page.

**Exit gate:** opening a shared profile directly works without story history; crawlers receive meaningful content and the correct 1200 × 630 preview.

### Phase 8 — Challenges and comparison results

**Depends on:** Phases 2, 6 and 7.

- [ ] Implement `/vs/{username}` challenge and copy-link action.
- [ ] Implement two-person route/form, parallel provider requests and per-person failure handling.
- [ ] Add deterministic scoring and tie handling for the four scored metrics.
- [ ] Reproduce avatars/winner badge, relative bars, explanatory copy and two non-scoring rows.
- [ ] Implement comparison social-image endpoint and Share the result behavior with clipboard/native-share fallback.
- [ ] Make initial landing comparison and summary “Beat them?” links use the same route helpers.

**Deliverables:** end-to-end challenge and comparison flows.

**Exit gate:** challenge → enter opponent → score → share works; frozen baseline gives torvalds 4–0; equal-user/zero/tie cases remain readable and correct.

### Phase 9 — Live globe, recent profiles and analytics

**Depends on:** Phase 3; can begin after the core story/card path works.

- [ ] Create local event schema for generation, story start/completion, card save/share, sponsor view/click.
- [ ] Persist deduplicated generation records and recent-profile updates; prevent ordinary retries/refreshes from inflating the total.
- [ ] Implement live and range-based aggregate endpoints with explicit time boundaries and configurable retention.
- [ ] Add coarse country/city lookup/fallback for the greeting without requiring browser-location permission.
- [ ] Build dotted globe, country intensity/glow, rotation/drag, zoom/reset, country focus and recent-profile markers/popovers.
- [ ] Populate range pills, desktop statistics card, mobile tabs, feed, relative timestamps and provider credit.
- [ ] Lazy-load graphics; suspend offscreen rendering and polling, honor reduced motion, dispose of graphics resources.
- [ ] Add honest loading/empty/unavailable states. Keep development demo traffic clearly separate from production measurements.

**Deliverables:** interactive reference-like globe backed by the clone's own events.

**Exit gate:** tabs/ranges show consistent aggregates, globe controls work on mouse/touch, and analytics failure does not block username generation or story playback.

### Phase 10 — 2024 and 2025 archive parity

**Depends on:** Phases 2, 4 and 6. Reuse reliable engine/calculations where suitable but preserve older visuals.

- [ ] Build each older landing page, featured sections, edition navigation and footer differences.
- [ ] Implement in-place generation and legacy loading UI.
- [ ] Recreate all ten older story screens, archive timing/copy, progress/playback controls and separate music player.
- [ ] Recreate PullNotifier ad and legacy glass summary/download.
- [ ] Implement 2025's 2024-versus-2025 comparison and View more stats behavior.
- [ ] Build both standalone year-profile pages and their generate/download actions.
- [ ] Verify requested-year data and metadata rather than inheriting accidental reference title bugs.

**Deliverables:** both complete archives and standalone results.

**Exit gate:** `omatsulijoshua` can complete each archive and download a year-correct summary; the recorded legacy fixture totals/streaks/months/days agree.

### Phase 11 — Sponsorship page and payment integration

**Depends on:** Phases 1, 5 and 9.

- [ ] Build exact page sections, slots, benefits, preview, questions and both modal-opening CTAs.
- [ ] Implement accessible modal, five visible fields, character counter, validation and live placement preview.
- [ ] Model slots and claims server-side; guard against two people purchasing the final available slot.
- [ ] Add checkout-session creation using this project's own Stripe account in test mode.
- [ ] Verify signed webhooks; make fulfillment idempotent and handle paid, failed, cancelled and expired sessions.
- [ ] Only mark a slot sold from verified payment state; keep sponsor activation and moderation separate from checkout return URLs.
- [ ] Configure sponsor name, assets, URLs and copy once for landing, story, cards and sales page.
- [ ] If offering the promised weekly report, implement a scheduled report/job using the clone's own aggregate data and an explicitly configured recipient/workflow.

**Deliverables:** sales-page parity and a tested payment flow or a clearly documented disabled checkout configuration.

**Exit gate:** validation and modal behavior pass; test payment/webhook creates one claim exactly once; no real checkout is enabled merely to finish UI work.

### Phase 12 — Utility pages, failure states and full QA

**Depends on:** Phases 3–11.

- [ ] Implement `/stats`, `/og`, `/test` utility parity, robots and sitemap.
- [ ] Finalize missing-user, invalid-year, upstream timeout/rate-limit, image failure, empty-data, unsupported-share and offline recovery states.
- [ ] Verify keyboard focus, modal focus return, labels, contrast, reduced motion and screen-reader announcements.
- [ ] Run Chromium, Firefox and WebKit checks; separately verify real iOS Safari and Android Chrome for viewport, audio, gestures and file sharing.
- [ ] Compare reference and clone screenshots at the same viewport with frozen data and controlled animation time.
- [ ] Audit every route and internal link; check HTTP statuses, canonical URLs, image headers/cache behavior and share metadata.
- [ ] Test slow network, repeat visits, refresh during loading, direct story/profile links, replay, and Back/Forward.
- [ ] Fix differences in typography, spacing, palette contrast, image crop, progress and motion before broadening features.

**Deliverables:** route-by-route acceptance report, visual differences list resolved or explicitly accepted, passing relevant tests.

**Exit gate:** no broken core action, wrong metric, clipped card, empty completed export, navigation trap or unhandled loading state remains.

### Phase 13 — Production setup and release verification

**Depends on:** Phase 12.

- [ ] Document runtime/dependency versions and required environment variable names in `.env.example` without secrets.
- [ ] Configure server credentials, cache/database, image rendering runtime, error reporting and optional test/live payment settings.
- [ ] Verify production build, database migrations and health checks.
- [ ] Configure application origin, canonical/share URLs, domain/TLS and cache/CDN rules. Avoid caching personalized errors or leaking credentials through public variables.
- [ ] Run production smoke checks for generation, story completion, profile links, image export, README image and comparisons.
- [ ] Record rollback procedure and dependency/service failure recovery.
- [ ] Deliver source, deployment instructions, known limitations and the acceptance report.

**Deliverables:** reproducible production build and release-ready deployment configuration.

**Exit gate:** the same baseline journey succeeds on the deployed origin with production-mode assets and its own backend services.

## 8. Dependency order and milestones

```text
0 Reference lock
  → 1 Foundation
  → 2 Data/calculations
  → 3 Landing
  → 4 Story engine
  → 5 Story screens
  → 6 Cards/exports
  → 7 Profiles/guide
  → 8 Comparisons
  → 9 Live analytics
  → 10 Archives
  → 11 Sponsorship
  → 12 Full QA
  → 13 Production readiness
```

Phases 9–11 are separate subsystems and may be scheduled around each other after their dependencies are met. This does not remove them from full-clone scope.

Milestones:

- **M1 — Design and data baseline:** Phases 0–2 complete.
- **M2 — Core visitor journey:** Phases 3–6 complete; username → full story → customized downloadable card.
- **M3 — Shareable product:** Phases 7–8 complete; profiles, embeds and challenges work directly from links.
- **M4 — Entire-site parity:** Phases 9–11 complete, including archives and sponsorship UI.
- **M5 — Release candidate:** Phases 12–13 complete.

Provisional single-developer planning allowance: roughly **5–8 working weeks** for close full-site parity, depending on animation precision, export/browser issues and integration readiness. This is a planning estimate, not an observed fact or delivery commitment. Re-estimate after Phase 0. Prioritize correct data and the full visitor journey before polishing the globe or utilities, while keeping those on the completion checklist.

## 9. Test strategy and final definition of done

### Meaningful unit/integration tests

- Streak across a month/year boundary, leap day, tied streaks, missing days and zero activity.
- Monthly/weekday tie selection, average denominator, active-day count and current-year cutoff.
- All rank/power threshold boundaries and percentage rounding to exactly 100.
- Comparison ties, total draws, zero denominators, very large stars and same-user comparisons.
- API validation, canonical case, request deduplication, stale cache, upstream failure and archive-year selection.
- Social-image dimensions/content, palette mapping, URL encoding and checkout webhook idempotency.

### Browser acceptance journeys

1. Fresh desktop visit → enter `omatsulijoshua` → loading → every included 2026 screen → sponsor countdown → summary.
2. Switch four card styles and five palettes → open Save image → export Story, Square and Wide → inspect actual files.
3. Open Share → copy profile link and README snippet → open the copied link in a fresh context → confirm matching metadata/image.
4. Open profile directly → switch sizes/palettes → copy Markdown/HTML/Image URL → verify the 1200 × 630 endpoint separately.
5. Open challenge → enter an opponent → verify score/bars → share result → try another pair.
6. Generate 2024 and 2025 → navigate to summary → download → open standalone year profile.
7. Use landing globe ranges/tabs, country focus, zoom/reset and feed; repeat with unavailable analytics.
8. Open sponsor modal → validate fields/live preview → close/reopen → complete a test-only checkout/webhook cycle.
9. Repeat core flows on small/tall mobile viewports, landscape, reduced motion, slow network and missing-user inputs.
10. Visit guide, utility routes, sitemap, robots, unknown route and all header/footer destinations.

### Completion checklist

- [ ] Every route in Section 2 has an implemented behavior or documented framework equivalent.
- [ ] Current-year and legacy data agree across story, profile, image, embed and comparison.
- [ ] All 2026 screens exist with the right order, duration, conditional inclusion and navigation.
- [ ] All four styles, twenty named palettes, three export sizes and separate social-image composition work.
- [ ] Share/clipboard controls report success or a usable fallback; they do not silently fail.
- [ ] Direct links, aliases, canonical case, refresh, replay and browser navigation work.
- [ ] Mobile layouts, gestures, audio restrictions and safe areas are verified.
- [ ] Sponsor/analytics failures do not break Wrapped generation.
- [ ] Core product does not depend on the original site's API, traffic database or payment account.
- [ ] Source/asset license notices are preserved where reused; deployment-specific sponsor/contact details are configured deliberately.
- [ ] No secrets in client bundles, no false checkout success and no fabricated production activity.
- [ ] Build and relevant automated/browser checks pass; actual exported files were inspected.

## 10. Reference evidence index

The `research/` folder contains inspection artifacts and scripts, not application implementation. Useful starting points:

- `page-0.json` / `page-0.png`: initial desktop landing content and capture.
- `page-1.json` / `page-1.png`: actual user's 2026 story entry.
- `page-2.json`: demo entry.
- `page-3.json`, `page-4.json`, `page-5.json`: 2025 landing, 2024 landing and sponsor page.
- `story.json`, `story-0.png` through `story-8.png`: manually advanced 2026 screens through ad; early animation snapshots.
- `interactions.json`, `ad-complete.png`, `share.png`, `sponsor-form.png`: settled summary, opened Share sheet and sponsor claim form; also legacy generation entries.
- `route-0.json` through `route-9.json`: alias, profile, archive profiles, comparison result, guide, OG sample, stats, test and 404.
- `2024-details.json`, `2025-details.json` and corresponding screenshots: both complete archive screen sequences.
- `mobile.json` and `mobile-*.png`: compact landing, range/tab changes and a still-loading mobile story capture.
- `vs-single.json`: one-user challenge page.
- `errors.json`: missing-user recovery and bare `/2026` behavior.
- `fixture-2026.json`, `fixture-2025.json`: captured raw wrapped data for the requested account.
- `network.json`, `story-network.json`: captured same-site API responses.
- `manifest.js`, `sitemap.txt`, `robots.txt`: route/SEO discovery.
- `static_chunks_*.js`, `static_css_*.css`: public reference bundles used for token, duration, palette and calculation verification.
- `repo-readme.txt`, `repo-tree.txt`, `public-api-stats.ts`: public API repository evidence; review its MIT license before reuse.
- `profile-controls.json`, `summary-details.json`: follow-up inspection outcomes, including timeouts where applicable. Do not count a timed-out interaction as verified.
- `export-verification.json`, `profile-controls-verified.png`, `profile-wide.png`: successful final Square/Wide switch, HTML embed selection and downloaded 1440 × 1080 Bento image. The exported image was decoded and visually checked.
- `public-api-LICENSE.txt`: preserved MIT license for the saved public API source.

The reference can change after this inspection. Preserve these fixtures for deterministic clone checks and recheck live reference behavior when resolving a documented gap.
