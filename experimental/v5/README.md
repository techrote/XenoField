# XenoField V5 — Spectral Worlds (experimental milestone 005)
 
**Draft/HOLD.** Run the unchanged repository server (`npm start`) and open http://127.0.0.1:8080/experimental/v5/; on Windows use `experimental/v5/Play-V5.cmd`. Node 20+ and a native WebGPU browser are required. The V4.4b standalone, assets, store, controls, presets, and source are not modified. The V5 instrument is a separate experimental schema; do not import legacy projects into it.

## Implemented
- 12 authored worlds with twelve distinct WGSL field equations, up to four independently positioned axis-aligned volumes. Local normalized field domains, nested modulation and density erosion.
- Componentwise RGB extinction and emission with a piecewise-constant exponential integrator; overlapping media sum extinction/source before integration. Directional scattering and a single local self-shadow probe are approximate. Film colour and depth-prism modulation are artistic, not wavelength-resolved simulation.
- Bounded 16–160 midpoint samples per pixel over the union envelope; optional gap skipping retains the original sample lattice, conservatively backs off one sample at boundaries. Sparse *internal* occupancy is not implemented. Thin features can be undersampled in both modes.
- Independent field/effect clocks, orbit/target pan/dolly, one-click composition gallery, editable volume placement and optical parameters, direct numeric entry, strict schema-1 JSON round-trip.
- Explicit two-pass renderer: HDR RGB + extinction-weighted depth moment in alpha, ordered tone/prism pass. Alpha is not coverage and is not scene geometry depth. No artistic or conservative history; no mesh/FFT/SkySynth integration yet.
- Persistent RGBA16Float intermediate, single in-flight submission, bounded render extent (2,073,600 pixels), nominal 12 B/pixel texture accounting (intermediate and one presentation surface; excludes driver/swapchain overhead). Budget ceiling 768 MiB; actual device allocation and residency unknown. Submission completion metrics are CPU wall time, not per-pass GPU timestamps.

## Reusable interfaces
`model.js`: validated volume/scene schema, 448-byte aligned uniform layout (8 vec4 header + 4 × 5 vec4 records), ray/AABB reference and RGB optical integrator. `shaders.js`: common field/transport functions and ordered postprocessing. `renderer.js`: independent device lifecycle, persistent target ownership, metrics and HDR readback. No cyclic resources.

## Qualification
Run `node experimental/v5/contracts.mjs`. The 39 CPU contracts were executed in the V8 tool isolate before publication; see `evidence/cpu-contracts.json`. They cover only the CPU model, not GPU execution. The browser qualification page at `/experimental/v5/qualify.html` runs actual WGSL pipeline creation, 12 HDR readbacks, fixed-clock sparse skip comparison, empty scene, 120-frame camera/clock campaign, resize and device recreation; exports JSON containing PNGs generated from HDR readback using a fixed CPU display transform (not final compositor screenshots). The local environment blocked localhost browser navigation; GPU compilation, rendered pixels, browser and target hardware are **NOT RUN**. No measured frame-rate claim. Legacy qualification counts are historical, not rerun.

## Remaining admission
Integrate V5 into the V4.4b graph only after shader/browser verification and owner review. The existing renderer is preserved; full compatibility, spectral LUT/mesh/surface integration, transition interpolation, modulation routing, spatial masks, feedback, hierarchical occupancy and cache scheduling, per-pass GPU timestamps, long-duration/owner Firefox qualification, complete portable packaging, and comparative graphical evidence remain outstanding.
