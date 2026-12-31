import route from '../data/route401.json';
import elevation from '../data/route401-elevation.json';
/** Traffic and surface challenges are game simulation, not live road conditions. */
export type RoadType = 'highway' | 'city' | 'hill' | 'rough';
export type RoadCondition = { type: RoadType; label: string; traffic: 'เบาบาง' | 'หนาแน่น'; acceleration: number; speedLimit: number; fuelMultiplier: number };
export function getRoadCondition(z: number, route: 'highway'|'park'='highway'): RoadCondition {
  if(route==='park') return {type:'city',label:'ถนนเข้าสู่เขาสก',traffic:'เบาบาง',acceleration:12,speedLimit:13,fuelMultiplier:.49};
  if (z <= -125 && z > -156) return { type: 'rough', label: 'พื้นขรุขระ (จำลอง)', traffic: 'หนาแน่น', acceleration: 12, speedLimit: 13, fuelMultiplier: 0.64 };
  if (z <= -108 && z > -125) return { type: 'hill', label: 'ทางลาดชัน', traffic: 'หนาแน่น', acceleration: 10, speedLimit: 17, fuelMultiplier: 0.72 };
  if (z <= -95) return { type: 'city', label: 'เขตชุมชน (จำลอง)', traffic: 'หนาแน่น', acceleration: 17, speedLimit: 17, fuelMultiplier: 0.53 };
  return { type: 'highway', label: 'ทางหลวง', traffic: 'เบาบาง', acceleration: 17, speedLimit: 24, fuelMultiplier: 0.47 };
}
// Resample the 90 m DEM along the route; smooth noisy terrain observations and
// limit grades for an arcade vehicle. This is not an engineering road survey.
const metersPerDegree=111195;
let length=0;
const distances=route.points.map((p,i)=>{
  if(i){const prev=route.points[i-1];length+=Math.hypot((p.lat-prev.lat)*metersPerDegree,(p.lon-prev.lon)*metersPerDegree*Math.cos(p.lat*Math.PI/180));}
  return length;
});
const elevations=elevation.samples.map(p=>p.elevationMeters);
const scale=length/585;
const profile=Array.from({length:196},(_,i)=>{
  const d=length*i/195;
  let sum=0,weight=0;
  for(let j=0;j<distances.length;j++){const w=Math.exp(-(((distances[j]-d)/135)**2));sum+=elevations[j]*w;weight+=w;}
  return sum/weight/scale;
});
for(let i=1;i<profile.length;i++)profile[i]=Math.max(profile[i-1]-.36,Math.min(profile[i-1]+.36,profile[i]));
const base=profile[0];
export function roadHeight(z:number):number {
  const index=Math.max(0,Math.min(195,5-z)),a=Math.floor(index),b=Math.min(a+1,195);
  return profile[a]+(profile[b]-profile[a])*(index-a)-base;
}
