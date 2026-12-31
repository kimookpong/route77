import {describe,it,expect} from 'vitest';
import data from '../data/route401-park.json';
import elevation from '../data/route401-park-elevation.json';
import highway from '../data/route401.json';
import {BRANCH_START_Z,JUNCTION_Z,PARK_BAY,PARK_END_Z,PARK_REAL_LENGTH_METERS,TURN_WINDOW_START,roadPose,curvatureAt,routeHeight} from './course';
import {createGame,stepGame,type GameState} from './simulation';
const go={accelerate:true,brake:false,steer:0};
const stop={accelerate:false,brake:true,steer:0};
describe('Khao Sok intersection and delivery',()=>{
 it('joins real OSM ways at shared nodes and retains official destination provenance',()=>{
   expect(highway.points.some(p=>p.id===data.junctionNodeId)).toBe(true);
   expect(data.points[0].id).toBe(data.junctionNodeId);
   for(let i=1;i<data.ways.length;i++)expect(data.ways[i-1].nodeIds.at(-1)).toBe(data.ways[i].nodeIds[0]);
   expect(data.destination.name).toContain('อุทยาน');
   expect(data.destination.tambon).toBe('คลองศก');
   expect(data.destination.id).toBe('2599144770');
   expect(elevation.samples.map(p=>p.nodeId)).toEqual(data.points.map(p=>p.id));
   expect(PARK_REAL_LENGTH_METERS).toBeGreaterThan(1800);
   expect(PARK_REAL_LENGTH_METERS).toBeLessThan(2100);
 });
 it('shares the highway prefix and has a continuous rounded branch with playable grade',()=>{
   expect(JUNCTION_Z).toBeLessThan(-105);
   expect(roadPose(BRANCH_START_Z+2,0,'park')).toEqual(roadPose(BRANCH_START_Z+2));
   const a=roadPose(BRANCH_START_Z,0,'park'),b=roadPose(BRANCH_START_Z-.01,0,'park');
   expect(Math.hypot(a.x-b.x,a.z-b.z)).toBeLessThan(.09);
   expect(PARK_END_Z).toBeLessThan(-170);
   for(let z=BRANCH_START_Z;z>PARK_END_Z;z-=.25){
     const p=roadPose(z,0,'park'),q=roadPose(z-.25,0,'park');
     expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeLessThan(.9);
     expect(Math.abs(p.y-q.y)).toBeLessThan(.10);
     expect(Number.isFinite(curvatureAt(z,'park'))).toBe(true);
   }
   expect(Math.abs(routeHeight(BRANCH_START_Z,'park')-routeHeight(BRANCH_START_Z-.01,'park'))).toBeLessThan(.03);
   const p=roadPose(PARK_END_Z,0,'park'),q=roadPose(PARK_END_Z);
   expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeGreaterThan(40);
 });
 it('allows the turn only in the decision zone, with straight as default',()=>{
   let game=createGame('park');
   game=stepGame(game,{...go,turn:'right'},.05);
   expect(game.pendingTurn).toBe(false);
   game={...game, traffic:[],vehicle:{x:0,z:TURN_WINDOW_START-1,speed:3,heading:0}};
   game=stepGame(game,{...go,turn:'right'},.05);
   expect(game.pendingTurn).toBe(true);
   game=stepGame(game,{...go,turn:'straight'},.05);
   expect(game.pendingTurn).toBe(false);
   game=stepGame(game,{...go,turn:'right'},.05);
   game.vehicle.z=BRANCH_START_Z+.02;
   game=stepGame(game,go,.05);
   expect(game.route).toBe('park');
   expect(game.junctionPassed).toBe(true);
   expect(game.telemetry.junctionAvailable).toBe(false);
 });
 it('drives, refuels, chooses the park branch and parks at the real destination without teleporting',()=>{
   let game:GameState={...createGame('park'),traffic:[]};
   const drive=()=>game.vehicle.speed<8?go:stop;
   for(let i=0;i<2400&&game.vehicle.z>-65;i++)game=stepGame(game,drive(),.05);
   for(let i=0;i<80&&!game.refueled;i++)game=stepGame(game,stop,.05);
   expect(game.refueled).toBe(true);
   for(let i=0;i<240&&game.vehicle.x<3.2;i++)game=stepGame(game,{...go,steer:1},.05);
   for(let i=0;i<3600&&game.vehicle.z>PARK_BAY.maxZ-2&&!game.telemetry.failed;i++)game=stepGame(game,{...drive(),turn:'right'},.05);
   for(let i=0;i<80&&!game.telemetry.delivered;i++)game=stepGame(game,stop,.05);
   expect(game.route).toBe('park');
   expect(game.telemetry.delivered).toBe(true);
   expect(game.telemetry.money).toBeGreaterThan(0);
 });
 it('does not reward the wrong delivery bay or allow an immediate turn after the decision',()=>{
   let game=createGame('park');
   game={...game,traffic:[],junctionPassed:true,vehicle:{x:4,z:-175,speed:0,heading:0},telemetry:{...game.telemetry,fuel:80}};
   game=stepGame(game,{...stop,turn:'right'},.05);
   expect(game.route).toBe('highway');
   expect(game.telemetry.delivered).toBe(false);
   game.vehicle.z=-191;
   game=stepGame(game,go,.05);
   expect(game.telemetry.failed).toBe(true);
   expect(game.telemetry.message).toContain('ผิดเส้นทาง');
 });
});
