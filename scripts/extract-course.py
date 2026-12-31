"""Extract the public road geometry and public fuel nodes from an OSM XML map response.
No mapper names, user IDs, versions, or changeset IDs are copied.
"""
import argparse, json, math, xml.etree.ElementTree as ET
from pathlib import Path

def tags(element):
    return {x.get('k'):x.get('v') for x in element.findall('tag')}

def run(source, target):
    root=ET.parse(source).getroot()
    nodes={n.get('id'):n for n in root.findall('node')}
    ways={w.get('id'):w for w in root.findall('way')}
    selected=[('138392936',46),('1025530488',0),('1368430415',0),('1368430414',0),('1025530489',0)]
    route=[]
    summaries=[]
    for way_id,start in selected:
        way=ways[way_id]
        ids=[p.get('ref') for p in way.findall('nd')][start:]
        t=tags(way)
        if t.get('ref')!='401' or t.get('oneway')=='-1': raise ValueError('Wrong road or orientation')
        if route and route[-1]!=ids[0]: raise ValueError('Nonconnected road ways')
        route.extend(ids if not route else ids[1:])
        summaries.append({'id':way_id,'ref':t['ref'],'highway':t.get('highway'),'surface':t.get('surface'),'lanes':t.get('lanes'),'oneway':t.get('oneway'),'nodeIds':ids})
    def point(n):
        return {'id':n.get('id'),'lat':float(n.get('lat')),'lon':float(n.get('lon'))}
    fuel=nodes['4021653436']
    assert tags(fuel).get('amenity')=='fuel'
    data={'schemaVersion':1,'title':'Route 401 — Khao Sok pilot','source':'https://api.openstreetmap.org/api/0.6/map?bbox=98.50,8.87,98.57,8.92','retrieved':'2026-12-31','attribution':'© OpenStreetMap contributors','license':'ODbL-1.0','licenseUrl':'https://www.openstreetmap.org/copyright','ref':'401','points':[point(nodes[n]) for n in route],'ways':summaries,'fuel':point(fuel),'notes':'Actual OSM road centerline and fuel POI. Separate elevation file contains sampled DEM terrain; in-game elevation is smoothed and grade-limited. Road widths, parking, traffic, buildings and delivery stop are simulations.'}
    assert all(math.isfinite(p['lat']) and math.isfinite(p['lon']) for p in data['points'])
    Path(target).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('source')
    parser.add_argument('target')
    args=parser.parse_args()
    run(args.source,args.target)
