# ROUTE77 — Game Design

ROUTE77 is an open-world delivery driving simulator set in Thailand's 77 provinces.

## Signature features
- Refuel at gas stations; fuel consumption and recovery costs matter.
- Drive on roads inspired by actual Thai road networks, using real route numbers and verified landmarks.
- Navigate via road signs without turn-by-turn GPS.
- Complete deliveries against a countdown timer.
- Experience highways, city streets, mountain grades, curves and rough surfaces.
- Face heavier simulated traffic and congestion in cities and during rush hours.
- Deliver to verified public points of interest at tambon level.

## World and data
Use real geographic coordinates as source data, with separate compressed in-game coordinates. Preserve navigable intersections, road widths and parking spaces. Road data may use OpenStreetMap with proper attribution and ODbL compliance; elevation and traffic require supplemental data and simulation.

## First milestone
Playable regional prototype: one vehicle, road signs, one delivery mission, a fuel station, varying terrain, and urban/rural traffic density.

## Technical direction
Browser-based TypeScript, Three.js and React Three Fiber. This document is a design outline, not a playable build.
