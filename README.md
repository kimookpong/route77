# ROUTE77

**Every Road. Every Delivery.**

Browser-based 3D delivery driving game prototype set in Thailand. The long-term vision covers 77 provinces with real road references, verified destinations and no GPS turn-by-turn navigation.

## Play

Once GitHub Pages is configured for **GitHub Actions**, the expected URL is:

https://kimookpong.github.io/route77/

GitHub → Repository **Settings → Pages → Build and deployment → Source: GitHub Actions**. The workflow at `.github/workflows/deploy.yml` builds and deploys automatically on pushes to `main`.

## Local development

Requires Node.js 22+.

```bash
npm install
npm run dev
npm run test
npm run build
```

## Prototype controls

- W / Up: accelerate
- S / Down: brake
- A / Left and D / Right: steer
- Touch controls are shown below the game on mobile.
- Start the mission when ready; Esc pauses it. Stop in the green bay on the left side of the road to refuel.
- Brake to a stop in the gold delivery bay on the right before the countdown reaches zero. The prototype supports both WebGL 2 (3D) and a lightweight perspective Canvas 2D renderer.

## Current status

This is an **early playable prototype** with a fictional test track, arcade motorcycle and simulated traffic, meaningful fuel consumption, timed delivery, damage and locally saved delivery records. The displayed ROUTE 401 is a thematic reference, **not a geographically accurate reconstruction**. The road network, real signage, verified places, elevation and realistic traffic are planned for later iterations.

## Game design

See [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md).

## Map licensing

Future use of OpenStreetMap data requires attribution and compliance with ODbL. No real OSM road dataset is included in this prototype. An offline importer and synthetic tests are described in [docs/MAP_PIPELINE.md](docs/MAP_PIPELINE.md).

## License

No license selected; all rights reserved.
