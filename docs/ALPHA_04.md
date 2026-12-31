# Alpha 0.4 — Rider HUD & first connected junction

**Status:** development preview; do not merge to main or deploy until explicitly approved.

## HUD
- The default rider view has an original charcoal/amber digital instrument, handlebars, gloved hands and simplified non-reflecting mirror surfaces; optional chase view. Both rendering modes have an equivalent cockpit UI and live telemetry.
- Mission destination, province/district/subdistrict when verified, timer, fuel, bike condition, net income, trip distance, road/traffic status, pause, restart and switches for camera/graphics. No GPS, minimap, turn-by-turn distance or route highlight.
- Compact responsive layout, pointer controls and keyboard, text status, accessible meters. The HUD uses original styling; references are used only for broad scene-first driving presentation.

## First road branch
- Real OSM road 401 with a verified shared node connects five local-road/service way segments toward Khao Sok National Park HQ, Khlong Sok, Phanom, Surat Thani. TAT's official description confirms the right turn and 1.9 km approach. See data provenance.
- Two missions: fictional highway training delivery and real destination park HQ delivery. The road branch is visible and the right-turn choice is accepted only within a decision window; Q selects straight, E selects right. The lane-relative simulation then follows the selected road. No GPS.
- Both routes share their prefix and use a rounded junction transition. Terrain follows resampled OSM/DEM data; compression, smoothing, shoulders, markings, parking, buildings, signs, traffic and cockpit geometry are game simulations. The delivery zone lies near, not exactly atop, the mapped POI.
- Wrong road cannot satisfy the destination. Reaching the end of the wrong road fails the mission; no U-turn, reversing, multiple open-world junctions or dynamic rerouting yet. Refueling and timer rules still apply.

## Verification
- Vitest: existing physics, economy, fuel, gameplay and centerline tests, plus park connection, smooth transition, route selection, wrong-route handling, full drive/refuel/park integration, HUD render and controls markup.
- Node offline OSM importer checks and production TypeScript + Vite build.
- Browser/device visual QA and actual WebGL performance remain pending. A successful build is not a guarantee of playable frame rate or perfect HUD layout on every device.
- GitHub Actions validates feature branches and uploads a preview artifact. The Pages workflow is unchanged.
