import source from '../data/route401.json';
import { roadHeight } from './roadConditions';

export const COURSE = { startZ:5, endZ:-190, worldScale:3, name:'ทางหลวง 401 • เขาสก',district:'อ.พนม จ.สุราษฎร์ธานี',endpoint:source.points[source.points.length-1], attribution:source.attribution, source:source.source, fuel:source.fuel } as const;
type Vec={x:number;z:number};
type Sample=Vec&{s:number};
const hypot=(a:Vec,b:Vec)=>Math.hypot(b.x-a.x,b.z-a.z);
const lerp=(a:Vec,b:Vec,t:number):Vec=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
function regularize(points:Vec[]):Vec[]{
  // Uneven OSM node spacing can give tiny radii after compression.
  // Resample by arc length first and apply a short symmetric smoothing kernel.
  const distances=[0];
  for(let i=1;i<points.length;i++)distances.push(distances[i-1]+hypot(points[i-1],points[i]));
  const total=distances[distances.length-1],count=294;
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
/** Vehicle z remains a longitudinal course coordinate; world offsets are measured in game metres. */
export function roadPose(z:number,lateral=0){
  const s=(COURSE.startZ-z)*COURSE.worldScale;
  const c=sample(s),a=sample(s-1.4),b=sample(s+1.4);
  const length=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/length,tz=(b.z-a.z)/length;
  return {x:c.x-tz*lateral,y:roadHeight(z),z:c.z+tx*lateral,tx,tz,yaw:Math.atan2(-tx,-tz)};
}
export function curvatureAt(z:number){
  const a=roadPose(z+.75),b=roadPose(z-.75);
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
export function terrainHeight(z:number,lateral:number){
  const d=Math.max(0,Math.abs(lateral)-12);
  const blend=1-Math.exp(-d/12);
  const ridge=(3.2+7*Math.sin((z+21)*.045)**2+4*Math.sin((z-6)*.11+lateral*.025)**2)*(lateral>0?1.25:.7);
  return roadHeight(z)-.35+ridge*blend;
}
/** Nearest centerline samples for terrain alignment and spatial chunks. */
const terrainSamples=Array.from({length:251},(_,i)=>{const z=20-i;return {...roadPose(z),courseZ:z};});
export function nearestRoad(x:number,z:number){
  let nearest=terrainSamples[0],d=Infinity;
  for(const p of terrainSamples){const dd=(x-p.x)**2+(z-p.z)**2;if(dd<d){d=dd;nearest=p;}}
  const lateral=(x-nearest.x)*-nearest.tz+(z-nearest.z)*nearest.tx;
  return {courseZ:nearest.courseZ,lateral,distance:Math.sqrt(d)};
}
export function groundAt(x:number,z:number){const p=nearestRoad(x,z);return terrainHeight(p.courseZ,p.lateral);
}
export function courseBounds(){
  const ps=terrainSamples;return {minX:Math.min(...ps.map(p=>p.x))-75,maxX:Math.max(...ps.map(p=>p.x))+75,minZ:Math.min(...ps.map(p=>p.z))-75,maxZ:Math.max(...ps.map(p=>p.z))+75};
}
