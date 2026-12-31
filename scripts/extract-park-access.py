"""Extract the connected public OSM access route to the Khao Sok park HQ.
The listed ways are traversed in their road direction, stopping at the nearest
mapped road node to the public HQ POI. Only OSM geographic data is retained.
"""
import argparse,json,math,xml.etree.ElementTree as ET
from pathlib import Path

def extract(source,target):
    root=ET.parse(source).getroot()
    nodes={n.get('id'):n for n in root.findall('node')}
    ways={w.get('id'):w for w in root.findall('way')}
    tags=lambda e:{t.get('k'):t.get('v') for t in e.findall('tag')}
    point=lambda id:{'id':id,'lat':float(nodes[id].get('lat')),'lon':float(nodes[id].get('lon'))}
    junction='608188203'
    # Exact shared OSM node IDs, not nearby but disconnected roads.
    selected=['52085288','52085287','254127427','681992975','254126236']
    end='1427081969'; current=junction; route=[current]; summaries=[]
    for i,wayid in enumerate(selected):
        way=ways[wayid]; t=tags(way); ns=[p.get('ref') for p in way.findall('nd')]
        if t.get('access') in ('no','private') or t.get('motor_vehicle')=='no' or t.get('motorcycle')=='no': raise ValueError('Access restricted')
        if current not in ns: raise ValueError('Disconnected road')
        if i==len(selected)-1: dest=end
        else:
            following={p.get('ref') for p in ways[selected[i+1]].findall('nd')}
            candidates=[x for x in ns if x in following and x!=current]
            if len(candidates)!=1: raise ValueError('Ambiguous connection')
            dest=candidates[0]
        a,b=ns.index(current),ns.index(dest)
        if (a>b and t.get('oneway')=='yes') or (a<b and t.get('oneway')=='-1'): raise ValueError('Wrong direction')
        ids=ns[a:b+1] if a<b else ns[b:a+1][::-1]
        route.extend(ids[1:]);current=dest
        summaries.append({'id':wayid,'highway':t.get('highway'),'surface':t.get('surface'),'oneway':t.get('oneway'),'bridge':t.get('bridge'),'nodeIds':ids})
    poi='2599144770'
    assert tags(nodes[poi]).get('name')=='Khao Sok National Park HQ'
    data={'schemaVersion':1,'title':'Khao Sok National Park HQ access','source':'https://api.openstreetmap.org/api/0.6/map?bbox=98.50,8.87,98.57,8.92','retrieved':'2026-12-31','attribution':'© OpenStreetMap contributors','license':'ODbL-1.0','junctionNodeId':junction,'points':[point(id) for id in route],'ways':summaries,'destination':{**point(poi),'name':'ที่ทำการอุทยานแห่งชาติเขาสก','tambon':'คลองศก','district':'พนม','province':'สุราษฎร์ธานี','addressSource':'https://thai.tourismthailand.org/attraction/อุทยานแห่งชาติเขาสก'},'notes':'Actual OSM centerline from route 401; delivery bay is a simulated parking location near the mapped HQ, not a verified real loading point.'}
    Path(target).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('target');a=p.parse_args();extract(a.source,a.target)
