Round Tower / approved Round 2 / P1.5 integration study

PRIVATE STUDY ONLY. No production artwork source or public build is changed.

Preparation
Run prepare.py with Python 3. It copies the frozen artwork modules into runtime and changes only the two Tower factory imports and the shared helical underside selection. Serve the repository's parent workspace over HTTP and open study/integration/index.html. The ASSET-MANIFEST.json lists the exact fixed lighting assets in assets/. The assets and generated runtime are excluded from Git and included in the private candidate archive.

Architecture
study/architecture.js, proposal.js and circulation.js remain the approved Round 2 version. Positions and normals match its exported buffers exactly. The closed Tower, exit Tower and visible overlap fragment all derive from the same factory. 2A, 3B, the return architecture, path, pace and seam mapping are unchanged.

Lighting
P1.5 uses fixed surface-space physical illumination baked with the selected pale matte material, the three approved broad lights and six diffuse bounces. This is the same real-time adaptation used in the preceding P1.5 motion study; it does not perform live global illumination. There is no hatch, outline, noise material or temporal accumulation in the Tower. The existing authored value field is retained. Revised architectural surfaces use the approved plate's physical-only treatment.

All copies of the Tower share one illumination map and original-corner UV correspondence. This includes the helical underside visible before the final reveal. The adjoining existing threshold and exit have fixed lighting; their geometry does not change. The previous P1.5 Long Hall maps are reused byte-for-byte. Stepped Hall and Return Range retain their existing treatment.

The temporary light-bake mesh orients the exterior of inward-wound double-sided landing sectors toward the bake rays. This is a lighting-transfer correction only: live geometry, triangle order, normals and collision surfaces remain unchanged. The map uses protected chart gutters and a fixed surface-space denoise/filter; no per-frame blur or screen-space effect is introduced.

Adaptive quality
The original policy and RenderMeter are imported unchanged. Only the drawing buffer changes at tiers 1.00, 0.85 and 0.70. Review recordings at 0.70 keep a 1920 x 1080 presentation with a 1344 x 756 drawing buffer. Determinism is tested independently of this performance state.

Review and gate
See the accompanying review page, QA note, exact-frame hashes, numerical boundary comparison and performance report. No production promotion is authorized by the existence of this study. Final visual acceptance remains with the user.
