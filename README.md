# GitHub Wrapped recreation

A website to show your Git Wrapped for the year.

A responsive recreation of git-wrapped.com, based on the inspection and phased plan in `plan.md`.

## Run

```sh
npm install
npm run dev
```

The dev server listens on port 3000. `NODE_USE_ENV_PROXY=1` is set in the dev command for managed network environments. Use a current Node 24 release.

```sh
npm run check
npm test
npm run build
```

The production build creates a self-contained Cloudflare Worker at `dist/server/index.js`, including application assets, local fonts, three 45-second music loops, and the API. `.openai/hosting.json` holds the private Sites project identity.

## Implemented

- Responsive landing page, featured examples, avatar marquees, interactive dotted globe and range/tab controls.
- 2026 timed stories: year, intro, streak, commits, month, weekday, stars, languages, sponsor and summary.
- Keyboard/tap/swipe navigation, pause/hold, music choices, URL state and replay.
- Four card styles, twenty palettes, three PNG sizes, share sheets and README/HTML/image embeds.
- Public profile pages, challenge/comparison routes and deterministic scoring.
- 2024 and 2025 edition entry/story/profile routes with older visual styling.
- Guide, sponsor form with placement preview, utility pages, sitemap, robots and 404 responses.
- Live GitHub profile/repository/calendar adapter, cached requests, input validation and failure handling.
- Shared calculations with baseline/edge-case tests.

## Data and integration boundaries

- The requested account's saved 2026/2025 snapshots and a torvalds 2026 snapshot are included for deterministic reference matching. The 2024 account calendar is reconstructed from the recorded legacy totals, dates and weekday/month evidence; it is not a fresh API capture. Other users use GitHub's public endpoints.
- Public calendar counts are displayed as “commits,” matching the reference. Stars use up to 100 recently pushed repositories; live language estimates use non-fork repository sizes and primary languages. Those provider details can differ from the original site's weighted language backend.
- Optionally configure `GITHUB_TOKEN` on the server to increase GitHub's public API limit. Never use a browser-exposed token. No token is required for the seeded account/demo flow.
- Generation/recent/live counters currently use Worker-instance memory. They are real requests to this deployment, not the original site's traffic, and reset when the instance restarts. Durable analytics/country/source/device aggregates require a database integration. Range controls and mobile tabs have honest empty/fallback states.
- Sponsor inquiry fields and preview work; inquiry saving is browser-local. Checkout, payment processing, slot reservation, fulfillment and weekly reports are not connected. The form clearly says that no payment is taken.
- Social/embed endpoints currently return 1200 × 630 SVG images. README embeds and direct previews work, but platforms requiring PNG Open Graph images need a server-side PNG renderer. Browser-downloaded Story/Square/Wide images are PNG.
- Archive visual treatments and story behaviors are implemented, but have not been certified as pixel-identical to every original animation.

## Verification

`npm run check`, the statistics/API tests and the production build passed. The recorded account fixture yields 2,716 contributions, 147 active days, a 40-day streak, September/Monday peaks, and the exact displayed language percentages. A public GitHub lookup for another account was also exercised.

Browser QA was blocked in this Cloud environment: the managed preview relay timed out and the browser tool reported that its sandbox could not be disabled. This is an unverified area, not a successful visual/export test. Re-run the browser journeys in `plan.md` when browser access is available.

## Reference and assets

The visual reference is the independent Git Wrapped project. The original API source is linked from the footer; this implementation does not call the original production API at runtime. Reference brand/sponsor marks and music are included for the requested recreation. Review third-party asset rights and replace deployment-specific branding/sponsorship before distributing independently. Source and image copies in the adjacent research folder remain reference evidence, not implementation dependencies.
