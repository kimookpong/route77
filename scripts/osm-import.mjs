// Offline importer for user-provided OpenStreetMap Overpass JSON extracts.
// No network requests; the operator controls the source, licensing and region.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const ROAD_TYPES = new Set(['motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street','service','motorway_link','trunk_link','primary_link','secondary_link','tertiary_link']);
const PLACE_TYPES = new Set(['city','town','village','suburb','hamlet','neighbourhood','quarter']);
const rad = n => n*Math.PI/180;
const EARTH=6371008.8;
export function distanceMeters(a,b) {
  const x=rad(b.lon-a.lon),y=rad(b.lat-a.lat);
  const h=Math.sin(y/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(x/2)**2;
  return 2*EARTH*Math.asin(Math.sqrt(Math.max(0,Math.min(h,1))));
}
function validPoint(node) {
  return Number.isFinite(node?.lat)&&Number.isFinite(node?.lon)&&Math.abs(node.lat)<=90&&Math.abs(node.lon)<=180;
}
function references(raw) {return typeof raw==='string'?[...new Set(raw.split(';').map(v=>v.trim()).filter(Boolean))]:[];}
export function importOsm(extract, {scale=1000,origin,source='OpenStreetMap contributor data',sourceDate=null}={}) {
  if(!Array.isArray(extract?.elements)||!extract.elements.length) throw new Error('Expected an Overpass JSON extract with elements.');
  if(!Number.isFinite(scale)||scale<=0) throw new Error('Scale must be positive.');
  const rawNodes=new Map(extract.elements.filter(e=>e.type==='node'&&validPoint(e)).map(e=>[e.id,e]));
  const first=rawNodes.values().next().value;
  if(!first)throw new Error('No valid OSM nodes.');
  const center=origin??{lat:first.lat,lon:first.lon};
  if(!validPoint(center))throw new Error('Invalid projection origin.');
  const project=n=>({x:EARTH*rad(n.lon-center.lon)*Math.cos(rad(center.lat))/scale,z:-EARTH*rad(n.lat-center.lat)/scale});
  const nodes=new Map(),edges=[],places=[],warnings=[];
  const ways=extract.elements.filter(e=>e.type==='way'&&ROAD_TYPES.has(e.tags?.highway));
  for(const way of ways){
    const ids=way.nodes??[],tags=way.tags??{};
    if(tags.access==='private'||tags.access==='no'||tags.motorcycle==='no'||tags.motor_vehicle==='no')continue;
    const direction=tags.oneway==='-1'?'reverse':(['yes','1','true'].includes(tags.oneway)||tags.junction==='roundabout'||tags.highway==='motorway')?'forward':'both';
    for(let i=1;i<ids.length;i++){
      const a=rawNodes.get(ids[i-1]),b=rawNodes.get(ids[i]);
      if(!a||!b){warnings.push({wayId:way.id,missing:[ids[i-1],ids[i]].filter(id=>!rawNodes.has(id))});continue;}
      const length=distanceMeters(a,b);
      if(length<.01||a.id===b.id)continue;
      for(const n of [a,b])nodes.set(n.id,{id:n.id,lat:n.lat,lon:n.lon,...project(n)});
      const add=(from,to,suffix)=>edges.push({id:way.id+':'+i+':'+suffix,wayId:way.id,from:from.id,to:to.id,refs:references(tags.ref),name:tags['name:th']??tags.name??null,highway:tags.highway,surface:tags.surface??null,lanes:tags.lanes??null,maxspeed:tags.maxspeed??null,lengthMeters:length,gameLengthMeters:length/scale});
      if(direction!=='reverse')add(a,b,'f');
      if(direction!=='forward')add(b,a,'r');
    }
  }
  for(const n of rawNodes.values()){
    const tags=n.tags??{},name=tags['name:th']??tags.name??null;
    if(tags.amenity==='fuel'||(name&&PLACE_TYPES.has(tags.place))){
      places.push({id:n.id,kind:tags.amenity==='fuel'?'fuel':tags.place,name,lat:n.lat,lon:n.lon,...project(n),province:tags['addr:province']??null,district:tags['addr:district']??null,tambon:tags['addr:subdistrict']??null});
    }
  }
  return {schemaVersion:1,source,sourceDate,attribution:'© OpenStreetMap contributors',license:'ODbL',origin:center,scale,projection:'local equirectangular approximation',nodes:[...nodes.values()],edges,places,warnings,
    limitations:['Source tags are retained; missing references and administrative names stay null.','Not a verified nationwide dataset. Motorcycle restrictions, boundaries, grade, and parking geometry require additional validation.','Coordinate scaling alone does not preserve road width, junction radius or safe gameplay stopping distances.']};
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [input,output,scaleArg='1000']=process.argv.slice(2);
  if(!input||!output){console.error('Usage: node scripts/osm-import.mjs INPUT.overpass.json OUTPUT.graph.json [scale=1000]');process.exitCode=1;}
  else {
    try {
      const raw=JSON.parse(await readFile(input,'utf8'));
      const result=importOsm(raw,{scale:Number(scaleArg),sourceDate:raw.osm3s?.timestamp_osm_base??null});
      if(!result.edges.length)throw new Error('No eligible connected road segments found.');
      await writeFile(output,JSON.stringify(result,null,2)+'\n');
      console.log('Graph exported:',result.nodes.length,'nodes,',result.edges.length,'directed edges,',result.places.length,'places,',result.warnings.length,'missing-node warnings');
    }catch(error){console.error(error.message);process.exitCode=1;}
  }
}
