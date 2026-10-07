# Round Tower — Nemi Research 003

Static public presentation of the locked Stage 2 / B — Medium Parity artwork.

## Build

Node 24.x (the pinned Vercel runtime). Run `npm ci`, then `npm run build`. Serve only `dist/`.
Vercel uses the same command and output directory. No API, database, runtime secrets, or export service is required.

## Structure

- `src/`: minimal entry, static fallback, history/navigation and original look gestures.
- `artwork/`: 27 byte-identical locked renderer/adaptive source dependencies.
- `artwork-lock.json`: SHA-256 source guard, checked on every build.
- `tools/build.mjs`: mechanical public packaging; strips the review UI, global studio APIs and export transactions. It preserves the render function, scene/path/material dependencies and adaptive measurement/controller unchanged.
- `static/`: final artwork media, Nemi favicons and 1200 × 630 social image.
- `media-provenance.json`: exact approved media sources; the film retains all 720 frames at 24 fps.
- `.generated/`: temporary private build inputs, ignored by Git and never served.
- `dist/`: static site, fingerprinted JavaScript and media only. No source maps, debug routes or authoring tools.

## Public behavior

Only the lightweight shell downloads before Enter. Small/coarse-pointer/touch viewports and reduced-motion visitors receive the static page, with no renderer import. Enter starts the canonical route at zero. Leave, Escape and browser Back return to entry. Drag/wheel and arrow keys rotate the view only; they never move the route. Returning to a visible tab resumes from the paused artwork time.

Camera look is applied to perspective-camera draws as a local quaternion and immediately restored. All room and seam charts receive the same local look. The locked path, clipping, geometry and material state remain canonical.

## Adaptive quality (unchanged)

Drawing buffer only: 1.00 → 0.85 → 0.70, never upwards in a session. Warm-up requires both 3 seconds and 180 frames. Completed-render probes run at most every 200 ms. The cost includes submission and synchronous one-pixel GPU-completion readback; disjoint-filtered GPU timer queries are reported when supported and provide a fallback if readback is unavailable. RAF interval does not determine quality.

Two consecutive 8-second windows, each with at least 30 samples, must have p95 ≥ 14 ms and at least 20% of samples ≥ 14 ms before a single downward step. Each step has a 1-second/60-frame settling warm-up. Monitoring continues through the entire loop. CSS size, logical projection and world-space mark parameters remain unchanged.

## Deployment

GitHub repository → Vercel static project. The review branch deploys previews; main is the production branch. `tower.nemi.studio` is the canonical address, but DNS is managed separately by the owner after preview approval. Do not publish internal QA/source folders as static assets.

## Physical-device qualification

The retained Apple M5 Pro / Chrome 154 / ANGLE Metal reference covers a real full loop at 1920 × 1080: completed-render mean 9.27 ms, p95 13.50 ms, p99 15.70 ms; GPU mean 5.85 ms, p95 9.34 ms, p99 10.66 ms. Initial and final tier 1.00, no automatic changes. This reports render cost, not a claim about headless presentation cadence. No lower-performance physical GPU is available; qualification remains open and does not block this preview.

## Production verification

The deployed review was compared to the locked renderer at 22 route samples and every frame of a 241-frame seam window. All matched exactly; no seam frame repeated. The exact boundary also passed with a nonzero visitor look offset. The 159 Stage 2 and 12 adaptive baseline files remain unchanged.

The 390 × 844 browser fallback check recorded zero renderer module requests, zero WebGL contexts and zero canvases. Its 30-second muted inline film played successfully. Smaller fine-pointer, touch-tablet and reduced-motion cases passed the same isolation checks. Physical-phone testing is not claimed.

The complete local production review, screenshots, build notes and QA evidence are retained in the parent workspace at `outputs/production/`; they are not included in the public static site.
