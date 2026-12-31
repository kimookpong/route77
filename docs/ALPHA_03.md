# Alpha 0.3 — real road pilot

## Scope
A single connected OSM corridor of Highway 401 near Khao Sok, Phanom District, Surat Thani. ~4.9 km source route; 585 m playable geometry. Preserve route reference and source lat/lon; dynamically orient both representations of the road, traffic, fuel location and motorcycle on the same centerline. The first 76 terrain samples use Copernicus DEM via Open-Meteo; apply grade smoothing and max grade 12%, preserving geographic elevation trends without interpreting DEM as surveyed road height.

## Rendering
- Textured asphalt, shoulders, markings, guardrail, original procedural tropical foliage and continuous terrain surface.
- 3D chase camera and rider-height view. Canvas perspective fallback remains available when WebGL fails.
- Dense forest, grass and palms are instanced for render performance; centerline marking is a combined mesh.
- No GPS or minimap. Signs are readable original simulated assets; official surveyed sign positions have not been imported.
- Driving remains an arcade lane-relative controller, now with curve-sensitive speed limits. It is not full free-roaming two-wheel physics. Traffic, rough segments and delivery bay are fictional.
- Real OSM fuel POI is projected onto the road, with the enlarged left-side bay kept for gameplay.

## Verification gate
- Unit tests for source connectivity and attribution, DEM sample coverage and bounded grade, fuel placement, lane offsets, curved road motion and refuel/delivery loop.
- Test and Vite build via feature-branch Actions. Interactive 3D/device QA requires a WebGL-capable browser.
- Do not deploy or merge to main without owner approval.

## Next
1. Validate tambon-level administrative polygons against a permitted boundary dataset and verify a public delivery destination.
2. Convert road graph to multiple connected, independently loaded segments with intersections and alternate routes; add motorcycle access and turn restrictions.
3. Replace procedural side terrain with terrain tile samples and world LOD; add realistic collision, parking and steering.
4. Validate on target devices, expand province by province, retain OSM and DEM attribution.
