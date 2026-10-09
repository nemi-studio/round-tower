Round Tower / final Round 2 / P1.5 candidate

PRIVATE CANDIDATE. The public artwork remains the engraving renderer.
The shared @nemi/ui promotion is a separate commit and production deployment.

Build
npm ci
npm run build:candidate

The ordinary npm run build retains the original production artwork. Candidate
packaging requires --candidate or NEMI_CANDIDATE=1. Both paths verify the 27
frozen artwork sources. Candidate packaging additionally verifies the approved
Round 2 geometry and every fixed illumination asset against SHA-256 manifests.
The browser bundle contains no private harness, time controls or author API.

Private harness
Run prepare.py with Python 3 to populate ignored runtime/ from the locked
artwork. Serve the parent workspace and open study/integration/index.html.
The harness and public candidate call the same material and antialias modules.

Architecture
Approved Round 2 positions, normals, triangle order and camera are unchanged.
The closed Tower, exit Tower and overlap subset use one source-corner mapping.
Long Hall, Stepped Hall, Return Range, route, physical speed and seam are locked.

Lighting cleanup
P1.5 remains fixed physical illumination baked with the approved pale matte
material, three broad lights, six diffuse bounces and exposure. It is not live
path-traced GI. The bake uses 256 samples, chart coverage padding and spatial
OpenImageDenoise cleanup. Narrow charts have a minimum four-texel short axis.
The Tower atlas does not blend unrelated charts through mip levels.

The stair/guard atlas gives long narrow faces consistent higher texel density.
Its bake-only union removes internal/coincident tread/body shadow casters.
Live geometry remains exact. A fixed 2e-7 NDC depth priority resolves coincident
continuous stair-body side faces without moving their silhouettes. Original
helical-rail lighting is retained with exact pixel copies and translated UVs.
Connector and Long Hall illumination assets are unchanged byte-for-byte.

Edge stability
Stateless spatial SMAA follows the original MSAA canvas resolve. There is no
jitter, accumulation, history, sharpening, animated dither or material change
between quality tiers. The original stencil/portal render remains intact.

Candidate adaptive policy
Tiers 1.00 -> 0.85 -> 0.80. Only the floor differs from the approved controller;
all measurement, warm-up, sustained-cost and downward-only rules are retained.
0.70 remains available only in the private test harness for comparison.
A lower-performance physical machine has not been qualified.

Review gate
See FINAL-CANDIDATE-QA.txt and the accompanying review package. This candidate
must not be promoted to tower.nemi.studio until the user approves it.
