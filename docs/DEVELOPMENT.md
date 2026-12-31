# ROUTE77 Development Workflow

## Deployment policy
**Do not merge to `main` or trigger a GitHub Pages deployment without explicit approval from the project owner.** The existing GitHub Actions workflow deploys automatically on pushes to `main`.

## Branches
- `main`: public GitHub Pages deployment branch; owner-approved releases only.
- `develop`: integration and verification branch; no Pages deployment.
- `feature/*`: isolated development work and validation.

## Training prototype
- [x] Extract gameplay tuning, road conditions, economy, mission rules, and vehicle controls.
- [x] Separate renderers from a shared fixed-step simulation.
- [x] Add original low-poly motorcycle, helmeted delivery rider, box, brake light, wheel motion, lean and chase camera.
- [x] Implement a Canvas 2D perspective fallback for devices without WebGL 2.
- [x] Require reaching a fuel bay and stopping on the delivery side before timeout.
- [x] Add pause/reset, touch/keyboard controls, deterministic simulated traffic, damage and net earnings.
- [x] Add basic procedural grade and rough-road segments.
- [x] Add unit tests and non-deploy GitHub Actions checks.
- [ ] Complete interactive browser playtest on a WebGL-capable device and mobile touch-test.

## Real data milestones
See [MAP_PIPELINE.md](MAP_PIPELINE.md). Offline source importer and synthetic validation fixture are present. A single real road corridor and DEM sample profile are now included; see [Alpha 0.3](ALPHA_03.md). Verified tambon-level destinations, surveyed signs, intersections, road streaming and nationwide coverage remain pending.

**Release gate:** No merge to main or GitHub Pages deployment without owner approval.
