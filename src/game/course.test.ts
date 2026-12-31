import {describe,it,expect} from 'vitest';
import data from '../data/route401.json';
import elevation from '../data/route401-elevation.json';
import { roadHeight } from './roadConditions';
import {COURSE,REAL_LENGTH_METERS,WORLD_LENGTH,roadPose,groundAt,projectedFuel,curvatureAt} from './course';
describe('Route 401 OSM pilot',()=>{
 it('retains an actual connected road centerline and OSM provenance',()=>{
  expect(data.ways.every(w=>w.ref==='401')).toBe(true);
  for(let i=1;i<data.ways.length;i++)expect(data.ways[i-1].nodeIds.at(-1)).toBe(data.ways[i].nodeIds[0]);
  expect(data.points.length).toBeGreaterThan(50);
  expect(REAL_LENGTH_METERS).toBeGreaterThan(4500);
  expect(REAL_LENGTH_METERS).toBeLessThan(5500);
  expect(WORLD_LENGTH).toBe(585);
  expect(data.license).toBe('ODbL-1.0');
 });
 it('uses sampled terrain elevation with bounded playable grades',()=>{
   expect(elevation.samples.length).toBe(data.points.length);
   expect(Math.max(...elevation.samples.map(p=>p.elevationMeters))).toBeGreaterThan(200);
   expect(Math.abs(roadHeight(-190)-roadHeight(5))).toBeGreaterThan(5);
   for(let z=5;z>-190;z--)expect(Math.abs(roadHeight(z)-roadHeight(z-1))).toBeLessThanOrEqual(.361);
 });
 it('places the real mapped fuel POI near the left-side training bay',()=>{
   const station=projectedFuel();
   expect(station.courseZ).toBeGreaterThan(-82);
   expect(station.courseZ).toBeLessThan(-61);
   expect(station.lateral).toBeLessThan(0);
   expect(Number.isFinite(curvatureAt(-120))).toBe(true);
   for(let z=5;z>-190;z-=.5)expect(Math.abs(curvatureAt(z))).toBeLessThan(.13);
 });
 it('preserves smooth road travel and perpendicular lane spacing',()=>{
  let prev=roadPose(COURSE.startZ);
  let headings:number[]=[];
  for(let z=4;z>=COURSE.endZ;z--){
   const p=roadPose(z),right=roadPose(z,3.6);
   expect(Math.hypot(p.x-prev.x,p.z-prev.z)).toBeGreaterThan(1.5);
   expect(Math.hypot(p.x-prev.x,p.z-prev.z)).toBeLessThan(3.1);
   expect(Math.hypot(p.x-right.x,p.z-right.z)).toBeCloseTo(3.6);
   expect(Number.isFinite(groundAt(right.x,right.z))).toBe(true);
   prev=p;headings.push(p.yaw);
  }
  expect(Math.max(...headings)-Math.min(...headings)).toBeGreaterThan(.8);
 });
});
