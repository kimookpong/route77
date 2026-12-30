# ROUTE77 Development Workflow

## Deployment policy
**Do not merge to `main` or trigger a GitHub Pages deployment without explicit approval from the project owner.** The existing GitHub Actions workflow deploys automatically on pushes to `main`.

## Branches
- `main`: public GitHub Pages deployment branch; owner-approved releases only.
- `develop`: integration and verification branch; no Pages deployment.
- `feature/*`: isolated development work, merged into `develop` after review.

## Phase 1 — Game foundation
- [x] Establish non-deploy branches.
- [x] Extract gameplay tuning, road conditions, and economy calculations into TypeScript modules.
- [ ] Extract vehicle controller and scene rendering from `App.tsx`.
- [ ] Add automated tests and CI checks on feature/develop branches.
- [ ] Review performance and mobile input behavior.

## Future phases
Vehicle physics → real road data pipeline → terrain and signs → traffic simulation → delivery economy and save data → QA and owner-approved release.

## Data quality
The current route, terrain, buildings, and signage are fictional prototype assets. Do not label them geographically accurate until source data has been validated. Future OSM-based data requires attribution and license review.

## Rider motorcycle milestone
- [x] Replace the player car with an original low-poly underbone-style motorcycle and helmeted delivery rider.
- [x] Add insulated parcel box, headlamp and braking tail lamp.
- [x] Animate wheels, steering, leaning and subtle suspension motion.
- [x] Synchronize chase camera and vehicle model with the updated physics state.
- [ ] Validate appearance, handling, and mobile performance in a browser playtest.
- [ ] Replace prototype motorcycle physics with validated two-wheel dynamics and road-specific handling.

**Release gate:** No merge to main or GitHub Pages deployment without owner approval.
