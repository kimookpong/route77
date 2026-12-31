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

This is an **early playable prototype** with a real Highway 401 pilot centerline, arcade motorcycle and simulated traffic, meaningful fuel consumption, timed delivery, damage and locally saved delivery records. The pilot uses a real OSM Route 401 corridor and sampled Copernicus DEM heights; signs, station structure, terrain away from the centerline, delivery point and traffic are procedural. The complete national road network, official signs, tambon-level destinations and detailed steering physics remain future stages.

## Game design

See [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md).

## Map licensing

Future use of OpenStreetMap data requires attribution and compliance with ODbL. A limited, attributed OSM pilot dataset is included; see [data provenance](src/data/README.md) and [Alpha 0.3](docs/ALPHA_03.md). An offline importer and synthetic tests are described in [docs/MAP_PIPELINE.md](docs/MAP_PIPELINE.md).

## License

No license selected; all rights reserved.
