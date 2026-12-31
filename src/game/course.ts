import source from '../data/route401.json';
import park from '../data/route401-park.json';
import parkElevation from '../data/route401-park-elevation.json';
import { roadHeight } from './roadConditions';

export const COURSE = { startZ:5, endZ:-190, worldScale:3, name:'ทางหลวง 401 • เขาสก',district:'อ.พนม จ.สุราษฎร์ธานี',endpoint:source.points[source.points.length-1], attribution:source.attribution, source:source.source, fuel:source.fuel } as const;
type Vec={x:number;z:number};
type Sample=Vec&{s:number};
const hypot=(a:Vec,b:Vec)=>Math.hypot(b.x-a.x,b.z-a.z);
const lerp=(a:Vec,b:Vec,t:number):Vec=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
function regularize(points:Vec[],count=294):Vec[]{
  // Uneven OSM node spacing can give tiny radii after compression.
  // Resample by arc length first and apply a short symmetric smoothing kernel.
  const distances=[0];
  for(let i=1;i<points.length;i++)distances.push(distances[i-1]+hypot(points[i-1],points[i]));
  const total=distances[distances.length-1];
  let cursor=0;
  const samples=Array.from({length:count},(_,i)=>{
    const d=total*i/(count-1);
    while(cursor<points.length-2&&distances[cursor+1]<d)cursor++;
    return lerp(points[cursor],points[cursor+1],(d-distances[cursor])/Math.max(.001,distances[cursor+1]-distances[cursor]));
  });
  const weights=[1,4,7,10,12,10,7,4,1],weightSum=56;
  return samples.map((p,i)=>{
    if(i===0||i===count-1)return p;
    const result={x:0,z:0};
    weights.forEach((w,k)=>{const q=samples[Math.max(0,Math.min(count-1,i+k-4))];result.x+=q.x*w/weightSum;result.z+=q.z*w/weightSum;});
    return result;
  });
}
const origin=source.points[0], latScale=111195, lonScale=latScale*Math.cos(origin.lat*Math.PI/180);
const real=source.points.map(p=>({x:(p.lon-origin.lon)*lonScale,z:-(p.lat-origin.lat)*latScale}));
export const REAL_LENGTH_METERS=real.slice(1).reduce((sum,p,i)=>sum+hypot(real[i],p),0);
const direction=Math.atan2(real[1].x,-real[1].z);
const cos=Math.cos(direction),sin=Math.sin(direction);
const rotated=real.map(p=>({x:p.x*cos+p.z*sin,z:-p.x*sin+p.z*cos}));
const softened=regularize(rotated);
const length=softened.slice(1).reduce((sum,p,i)=>sum+hypot(softened[i],p),0);
export const WORLD_LENGTH=(COURSE.startZ-COURSE.endZ)*COURSE.worldScale;
let accumulated=0;
const path:Sample[]=softened.map((p,i)=>{
  if(i)accumulated+=hypot(softened[i-1],p);
  return {x:p.x*WORLD_LENGTH/length,z:p.z*WORLD_LENGTH/length,s:accumulated*WORLD_LENGTH/length};
});
const sample=(s:number):Vec=>{
  if(s<=0){const a=path[0],b=path[1],d=b.s-a.s;return {x:a.x+(b.x-a.x)*s/d,z:a.z+(b.z-a.z)*s/d};}
  if(s>=WORLD_LENGTH){const a=path[path.length-2],b=path[path.length-1],d=b.s-a.s;return {x:b.x+(b.x-a.x)*(s-WORLD_LENGTH)/d,z:b.z+(b.z-a.z)*(s-WORLD_LENGTH)/d};}
  let lo=0,hi=path.length-1;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(path[mid].s<=s)lo=mid;else hi=mid;}
  const a=path[lo],b=path[hi];return lerp(a,b,(s-a.s)/Math.max(.00001,b.s-a.s));
};
export type RouteId='highway'|'park';
export const PARK_DESTINATION=park.destination;
const worldFactor=WORLD_LENGTH/length;
const projectPoint=(p:{lat:number;lon:number}):Vec=>{
  const e=(p.lon-origin.lon)*lonScale,n=-(p.lat-origin.lat)*latScale;
  return {x:(e*cos+n*sin)*worldFactor,z:(-e*sin+n*cos)*worldFactor};
};
const junctionPoint=projectPoint(park.points[0]);
let junctionIndex=0;
for(let i=1;i<path.length;i++)if(hypot(path[i],junctionPoint)<hypot(path[junctionIndex],junctionPoint))junctionIndex=i;
const junctionS=path[junctionIndex].s;
export const JUNCTION_Z=COURSE.startZ-junctionS/COURSE.worldScale;
// A short rounded connector starts before the OSM intersection to avoid an
// instantaneous 90-degree rotation after geographic compression.
const branchStartS=junctionS-9;
export const BRANCH_START_Z=COURSE.startZ-branchStartS/COURSE.worldScale;
export const TURN_WINDOW_START=BRANCH_START_Z+11;
const branchRaw=park.points.map(projectPoint);
const shift={x:path[junctionIndex].x-branchRaw[0].x,z:path[junctionIndex].z-branchRaw[0].z};
const branchShifted=branchRaw.map(p=>({x:p.x+shift.x,z:p.z+shift.z}));
const branchSoft=regularize(branchShifted,Math.max(80,Math.ceil(branchShifted.slice(1).reduce((sum,p,i)=>sum+hypot(branchShifted[i],p),0)/1.5)));
const branchOrigin=sample(branchStartS);
let cut=1;while(cut<branchSoft.length-2&&hypot(branchSoft[cut],branchSoft[0])<9)cut++;
const b=branchSoft[cut],next=branchSoft[cut+1],before=sample(branchStartS-1);
const mainLen=hypot(before,branchOrigin)||1,branchLen=hypot(b,next)||1;
const c1={x:branchOrigin.x+(branchOrigin.x-before.x)*5/mainLen,z:branchOrigin.z+(branchOrigin.z-before.z)*5/mainLen};
const c2={x:b.x-(next.x-b.x)*4/branchLen,z:b.z-(next.z-b.z)*4/branchLen};
const connector=Array.from({length:17},(_,i)=>{
  const t=i/16,u=1-t;
  return {x:u**3*branchOrigin.x+3*u*u*t*c1.x+3*u*t*t*c2.x+t**3*b.x,z:u**3*branchOrigin.z+3*u*u*t*c1.z+3*u*t*t*c2.z+t**3*b.z};
});
const branchPoints=[...connector,...branchSoft.slice(cut+1)];
let branchLength=0;
const branchPath:Sample[]=branchPoints.map((p,i)=>{if(i)branchLength+=hypot(branchPoints[i-1],p);return {...p,s:branchLength};});
export const PARK_END_Z=BRANCH_START_Z-branchLength/COURSE.worldScale;
export const PARK_BAY={minZ:PARK_END_Z,maxZ:PARK_END_Z+10,minX:2.8,stopSpeed:2} as const;
export const PARK_REAL_LENGTH_METERS=branchRaw.slice(1).reduce((sum,p,i)=>sum+hypot(branchRaw[i],p)/worldFactor,0);
const branchSample=(s:number)=>{
  if(s<=branchStartS)return sample(s);
  const d=s-branchStartS;
  if(d>=branchLength){const a=branchPath.at(-2)!,b=branchPath.at(-1)!;return lerp(a,b,(d-a.s)/Math.max(.01,b.s-a.s));}
  let lo=0,hi=branchPath.length-1;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(branchPath[mid].s<=d)lo=mid;else hi=mid;}
  const a=branchPath[lo],b=branchPath[hi];return lerp(a,b,(d-a.s)/Math.max(.00001,b.s-a.s));
};
// DEM-derived relative elevations; align both routes at the same turn entry,
// smoothing and grade-limiting to prevent seams or implausibly steep ramps.
const distances=[0];for(let i=1;i<branchRaw.length;i++)distances.push(distances[i-1]+hypot(branchRaw[i-1],branchRaw[i]));
const branchElevationProfile=Array.from({length:Math.ceil(branchLength)+1},(_,i)=>{
  const d=distances.at(-1)!*i/Math.max(1,Math.ceil(branchLength));
  let sum=0,weight=0;
  distances.forEach((s,j)=>{const w=Math.exp(-(((s-d)/16)**2));sum+=parkElevation.samples[j].elevationMeters*w;weight+=w});
  return sum/weight*worldFactor;
});
const offsetY=roadHeight(BRANCH_START_Z)-branchElevationProfile[0];
for(let i=1;i<branchElevationProfile.length;i++)branchElevationProfile[i]=Math.max(branchElevationProfile[i-1]-.12,Math.min(branchElevationProfile[i-1]+.12,branchElevationProfile[i]));
export function routeHeight(z:number,route:RouteId='highway'){
  if(route==='highway'||z>=BRANCH_START_Z)return roadHeight(z);
  const d=Math.min(branchElevationProfile.length-1,(BRANCH_START_Z-z)*COURSE.worldScale);
  const i=Math.floor(d),j=Math.min(i+1,branchElevationProfile.length-1);
  return branchElevationProfile[i]+(branchElevationProfile[j]-branchElevationProfile[i])*(d-i)+offsetY;
}
/** Vehicle z remains a longitudinal course coordinate; world offsets are measured in game metres. */
export function roadPose(z:number,lateral=0,route:RouteId='highway'){
  const s=(COURSE.startZ-z)*COURSE.worldScale;
  const f=route==='park'?branchSample:sample;
  const c=f(s),a=f(s-1.4),b=f(s+1.4);
  const length=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/length,tz=(b.z-a.z)/length;
  return {x:c.x-tz*lateral,y:routeHeight(z,route),z:c.z+tx*lateral,tx,tz,yaw:Math.atan2(-tx,-tz)};
}
export function curvatureAt(z:number,route:RouteId='highway'){
  const a=roadPose(z+.75,0,route),b=roadPose(z-.75,0,route);
  return Math.atan2(a.tx*b.tz-a.tz*b.tx,a.tx*b.tx+a.tz*b.tz)/(1.5*COURSE.worldScale);
}
export function projectedFuel(){
  const e=(source.fuel.lon-origin.lon)*lonScale,n=-(source.fuel.lat-origin.lat)*latScale;
  const x=(e*cos+n*sin)*WORLD_LENGTH/length,z=(-e*sin+n*cos)*WORLD_LENGTH/length;
  let best={d:Infinity,courseZ:0,lateral:0};
  for(let i=0;i<path.length-1;i++){
    const a=path[i],b=path[i+1],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
    if(l<.0001)continue;
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/l**2));
    const px=x-a.x-t*dx,pz=z-a.z-t*dz,d=Math.hypot(px,pz);
    if(d<best.d)best={d,courseZ:COURSE.startZ-(a.s+t*(b.s-a.s))/COURSE.worldScale,lateral:(-px*dz+pz*dx)/l};
  }
  return best;
}
export function terrainHeight(z:number,lateral:number,route:RouteId='highway'){
  const d=Math.max(0,Math.abs(lateral)-12);
  const blend=1-Math.exp(-d/12);
  const ridge=(3.2+7*Math.sin((z+21)*.045)**2+4*Math.sin((z-6)*.11+lateral*.025)**2)*(lateral>0?1.25:.7);
  return routeHeight(z,route)-.35+ridge*blend;
}
/** Nearest centerline samples for terrain alignment and spatial chunks. */
const terrainSamples=[...Array.from({length:251},(_,i)=>{const z=20-i;return {...roadPose(z),courseZ:z,route:'highway' as RouteId};}),...Array.from({length:Math.ceil(BRANCH_START_Z-PARK_END_Z)+15},(_,i)=>{const z=BRANCH_START_Z-i;return {...roadPose(z,0,'park'),courseZ:z,route:'park' as RouteId};})];
export function nearestRoad(x:number,z:number){
  let nearest=terrainSamples[0],d=Infinity;
  for(const p of terrainSamples){const dd=(x-p.x)**2+(z-p.z)**2;if(dd<d){d=dd;nearest=p;}}
  const lateral=(x-nearest.x)*-nearest.tz+(z-nearest.z)*nearest.tx;
  return {courseZ:nearest.courseZ,lateral,distance:Math.sqrt(d),route:nearest.route};
}
export function groundAt(x:number,z:number){const p=nearestRoad(x,z);return terrainHeight(p.courseZ,p.lateral,p.route);
}
export function courseBounds(){
  const ps=terrainSamples;return {minX:Math.min(...ps.map(p=>p.x))-75,maxX:Math.max(...ps.map(p=>p.x))+75,minZ:Math.min(...ps.map(p=>p.z))-75,maxZ:Math.max(...ps.map(p=>p.z))+75};
}
