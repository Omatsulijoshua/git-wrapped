# Public design selection

**Classic is the default public design.** The original layout, colours, and logo have been restored. The Rewind redesign remains available as a complete alternative. The owner can preview and publish either option from `/admin/appearance` without deploying code.

Variant components live in `src/designs/classic/` and `src/designs/rewind/`. Component facades select the server-declared design before React renders. The Worker reads the durable `landingDesign` setting and injects an allowlisted identifier into HTML. Local development reads `/api/site-config`. Rewind CSS loads only when selected; mobile usability styles are shared. All public pages and share renders use the chosen identity, while the admin dashboard remains consistent.

No data migration is required: the selection uses the existing settings table. With no setting, unavailable storage, or an invalid stored value, public pages fall back to Classic. Admin publishing still requires working durable storage.

## Rewind visual identity

The redesign replaces the original festival/neo-brutalist presentation with a clear editorial interface: cool white backgrounds, midnight typography, electric indigo, and soft ice/peach accents. The brand name remains Git Wrapped.

## Brand assets

- `public/brand/logo.svg`: original folded-code mark, combining mirrored code brackets and the idea of wrapping a year into one object. Used in navigation, favicon, story chrome, admin sign-in, and exported cards.
- `public/brand/wordmark.svg`: portable horizontal brand lockup.
- Inter is the principal interface and display typeface. Mono is used for edition labels and supporting data.
- Core palette: midnight `#171C35`, cloud `#F7F8FC`, indigo `#4C56F5`, ice `#A8EFE8`, peach `#FFB4A0`, lilac `#D4C8FF`, apricot `#FFC993`.

## Experience

The homepage leads with a concrete example of a real profile, then introduces story playback, growth insights, four interactive card previews, featured public profiles, comparisons, the live globe, archives, and a final generation form. Sample cards use the existing read-only profile endpoint and do not create story runs.

Shared navigation, responsive menus, footer, forms, profile downloads, embeds, comparison results, guide, sponsorship inquiry form, 2024/2025 archives, story player, growth cards, and admin controls use the new identity. Stored data, permissions, tracking, snapshots, campaign publishing, and routes are preserved. Recorded stories continue to show the renderer fidelity label when viewed after a renderer change.

The public globe now renders the actual available country, source, and device segments returned by the existing API. No third-party analytics attribution or invented traffic feed is shown.

## Maintenance

- Existing component geometry remains in `src/style.css`; the new design layer and responsive layouts live in `src/redesign.css`.
- Fixed export canvases remain 342 × 608 for stories, with the existing square/wide output formats. Keep export styling separate from responsive page layouts.
- Admin styles remain scoped in `src/admin/admin.css` so public presentation does not change authorization or workspace behavior.
- The server SVG share renderer uses the same palette and logo geometry.
- Public placement creatives retain the colors entered by the advertiser.

Validation: TypeScript, production build, and the existing full test suite. Interactive visual/browser QA remains unverified while the managed preview relay cannot open its browser port.

## Mobile ergonomics

`src/mobile.css` applies phone and touch refinements without resizing export canvases. Public and admin inputs use 16px text to prevent automatic iOS zoom; key touch targets use 44–50px hit areas. Phone forms and dense insights stack, admin tables scroll in their own labeled regions, and all dashboard statistics remain accessible. Menus support Escape and outside dismissal, with focus containment and inert hidden navigation in the admin drawer.

Story playback observes its actual content box after safe-area padding, uses a reserved toolbar for close controls, and fits both narrow phones and short landscape screens. Bottom sheets scroll independently and respect device insets. Fixed output dimensions and all four card styles remain unchanged. The story layout test covers phone, tablet, desktop, and landscape content boxes.
