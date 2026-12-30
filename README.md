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
npm run build
```

## Prototype controls

- W / Up: accelerate
- S / Down: brake
- A / Left and D / Right: steer
- Touch controls are shown below the game on mobile.
- Stop near the fuel station on the left side of the road to refuel.
- Reach the delivery point before the countdown reaches zero.

## Current status

This is an **early playable prototype** with a fictional test track, simple vehicle and traffic models, fuel, timer, and delivery reward. The displayed ROUTE 401 is a thematic reference, **not a geographically accurate reconstruction**. The road network, real signage, verified places, elevation and realistic traffic are planned for later iterations.

## Game design

See [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md).

## Map licensing

Future use of OpenStreetMap data requires attribution and compliance with ODbL. No real OSM road dataset is included in this prototype.

## License

No license selected; all rights reserved.
