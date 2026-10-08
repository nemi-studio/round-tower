# Shared Nemi presentation · @nemi/ui 0.1.0

Tower consumes the reviewed `vendor/nemi-ui-0.1.0.tgz` archive and npm lockfile. All 21
archive files match the canonical shared package. Archive SHA-256:
`c49c47da9bd343da81d55728ec9e42ac907b310ac59c0b42f3161c45bbabf3df`.

The archive is a pinned release transport, not an editable copy of the kit. A clean
checkout installs without a sibling project, registry credentials, unpublished workspace
or absolute machine path. The shared package has no runtime dependencies. Future shared
changes require a version bump, a newly generated archive and an explicit consumer update.
Do not replace the bytes of this release. No package repository or private npm service is
needed for this distribution.

## Audit and adoption

The existing local migration already used NemiEntry, NemiProjectMark, NemiButton and
NemiLeave's documented static HTML/CSS contracts, plus the shared Lucide arrow factory.
That approach is retained: the entry exists before JavaScript and needs no UI framework.
The package exports its components, icons, aggregate stylesheet, tokens, font declarations,
base typography, button CSS and panel CSS. Tower imports only documented exports.

Removed local furniture: Arial/Georgia font choices, independent grey palette, custom
entry labels/title/button styling, duplicated button/focus presentation and broad resets.
The kit supplies Hanken Grotesk, JetBrains Mono, paper/ink, type roles, spacing tokens,
borders, control targets, focus rings and quiet motion.

Retained local styles: full-page placement and overflow; canvas dimensions, pointer/touch
behaviour, cursor and its existing focus outline; Leave's bottom-right placement; the look
hint; responsive fallback layout/media; and the no-script screen. Safe-area margins are
applied locally. The shared root is attached to UI regions, never the canvas or body.
The experience container does not intercept pointer input; canvas and Leave explicitly do.
The kit's only global rules are font declarations and semantic root tokens. Its element
reset is class-scoped. No shared panel, border or typography rule targets the artwork.

## Behaviour and build

The existing fallback predicate, dynamic renderer import, start/stop/history handling,
look gestures and adaptive controller are unchanged. Direct `/passage` visits now resolve
to the same intentional entry gate; the previous static deployment returned 404 there.
Enter continues to start the artwork, and the existing `#passage` history flow is retained.
There are no new controls, author tools or export features.

The build bundles package CSS and self-hosted WOFF2 assets. Only the two Latin fonts are
preloaded/requested by the tested Tower pages; extended subsets remain available through
the package's font contract. No font CDN or manually copied font file is used.

Metadata retains the Tower title, canonical production URL, favicons and original social
image. Description: “A continuous architectural passage through an impossible, looping
building.” No Garden-specific content is included in the public site.

## Verification and preview

Run `npm ci`, `npm run build`, `npm run verify`, and `npm run test:contract`.
Browser checks use the pinned development-only Playwright dependency:

```
npm run test:ui -- --url http://127.0.0.1:4321 --out /tmp/tower-ui-review
npm run test:ui -- --url http://127.0.0.1:4321 --browser webkit --out /tmp/tower-webkit
```

Install the desired Playwright browser separately, or use installed Chrome as the default
runner does. These tools do not enter the static build. `--adaptive-probe` injects slow
completion samples in the test browser only; it verifies buffer-only downshifts and is
explicitly not a lower-performance physical-device qualification. WebKit uses macOS
Option-Tab traversal for all native controls. Viewport screenshots avoid Playwright's
full-page mobile capture temporarily changing touch capability.

For strict WebKit CSP/console checks, add `--no-screenshots`: its screenshot engine
injects a temporary inline `body {}` rule. Capture review images separately; keep all
console assertions enabled. `NEMI_QA_AUTH_HELPER` optionally supplies authenticated
test request headers from an external local helper, never from the deployed build.

The existing shared package check runs unchanged against its development reference and
Tower's development server. Its screenshot-freeze CSS requires that environment. Separate
Tower and hosted-preview tests retain the production CSP without adding `unsafe-inline`.

The UI-only comparison is against production baseline
`bd31237d25b0926c4c25d45e23154a2e751c7249`. All 39 protected artwork/media/interaction files
and all 11 renderer JavaScript bundles are byte-identical. The renderer lock still checks
all 27 original sources. Pixel comparisons and hosted evidence are reported in UI-QA.txt.
No P1.5 study geometry, lighting map or research module is included in this migration.

Deploy this branch as a Vercel preview only. Production promotion requires the owner's
approval. Garden and the private architectural study are separate changes.
