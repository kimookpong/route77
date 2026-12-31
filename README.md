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
- Q / E: straight / right at the signed intersection (touch buttons appear at the junction).
- Switch rider and chase views, and 3D / LITE rendering, using the HUD.
- Touch controls are shown below the game on mobile.
- Start the mission when ready; Esc pauses it. Stop in the green bay on the left side of the road to refuel.
- Brake to a stop in the gold delivery bay on the right before the countdown reaches zero. The prototype supports both WebGL 2 (3D) and a lightweight perspective Canvas 2D renderer.

## Current status

Alpha 0.4 is an **early playable prototype**: a real Highway 401 corridor and a connected OSM road branch toward Khao Sok National Park HQ in Khlong Sok subdistrict. Select a mission, follow physical road signs, refuel, choose the intersection and stop at the correct bay; no GPS navigation or minimap. The scene-first rider HUD and cockpit share live telemetry in both WebGL and Canvas 2D. The original highway training mission remains available. The national road graph, free-form junction navigation/U-turns, surveyed building/road assets, verified live traffic and complete tambon coverage are future stages. See [Alpha 0.4 notes](docs/ALPHA_04.md).

## Game design

See [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md).

## Map licensing

Future use of OpenStreetMap data requires attribution and compliance with ODbL. A limited, attributed OSM pilot dataset is included; see [data provenance](src/data/README.md) and [Alpha 0.3](docs/ALPHA_03.md). An offline importer and synthetic tests are described in [docs/MAP_PIPELINE.md](docs/MAP_PIPELINE.md).

## License

No license selected; all rights reserved.
