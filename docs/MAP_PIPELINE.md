# Real-road pipeline — preparation (not connected to the game renderer)

ROUTE77 Alpha 0.3 now includes one real Route 401 pilot corridor with simplified dimensions; geometry and provenance are described in [Alpha 0.3](ALPHA_03.md). The goal remains navigating Thailand without GPS, using actual route numbers, signs, and verified public destinations at tambon granularity.

## Process
1. Obtain an authorized OpenStreetMap Overpass JSON extract for a pilot corridor, including road ways, all their referenced nodes, and fuel/place nodes. Record extraction date and geographic coverage; avoid private household destinations.
2. Review attribution and redistribution terms for every input dataset before shipping it. The importer preserves OSM attribution and source details.
3. Convert the extract offline:
   `npm run import:osm -- input.overpass.json output.graph.json 1000`
   Scale 1000 means 1000 real meters per in-game meter. This only scales coordinates and lengths: road widths, junctions, parking bays and playability need separate adaptive geometry tuning. The limited pilot dataset is stored separately with attribution and ODbL terms; national bulk data is not committed.
4. Check missing-node warnings, connectivity, legal motorcycle access, actual highway numbers, and administrative boundaries. Verify fuel stations and destination tambon coordinates against source information. Null/absent place names must not be invented.
5. Split into regional tiles; convert connected segments into driveable road meshes, turns and intersections. Add verified terrain elevation, simulate traffic as gameplay (not live traffic), and place signs by road graph adjacency.
6. Playtest a pilot corridor and expand province by province. Do not call the national map complete until coverage and connectivity checks pass.

## Current tooling
The offline importer retains geographic coordinates, OSM IDs, directed edges (including explicit reverse one-way), route refs, road classification, surface/speed/lanes tags where present, meter lengths, approximate projected coordinates and named place/fuel nodes. It reports missing nodes and rejects invalid input. It does not obtain data, infer missing addresses, implement road routing, guarantee all access restrictions, or construct a playable road mesh. Tests use synthetic fixture data and are not evidence of geographic accuracy.

The next release target is a verified regional route with intersections and destination/fuel stops. Nationwide coverage is a separate data and streaming milestone.
