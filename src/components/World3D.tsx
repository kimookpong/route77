import { useFrame, useThree } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import { Car } from './SceneObjects';
import { DeliveryMotorcycle } from './DeliveryMotorcycle';
import { RiderCockpit } from './RiderCockpit';
import { roadPose, groundAt, projectedFuel, BRANCH_START_Z, TURN_WINDOW_START, PARK_BAY, PARK_END_Z, type RouteId } from '../game/course';
import { pressedKeys as keys } from '../game/input';
import type { GameState } from '../game/simulation';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import { Forest, RoadProps, Terrain, TropicalDetails, useSurfaceTexture } from './Environment';

function Strip({x=0,width,start=25,end=-226,color,offset=.075,map,dashed=false,route='highway'}:{x?:number;width:number;start?:number;end?:number;color:string;offset?:number;map?:THREE.Texture;dashed?:boolean;route?:RouteId}){
  const geometry=useMemo(()=>{
    const vertices:number[]=[],indices:number[]=[],uv:number[]=[];
    const segments=Math.max(1,Math.ceil((start-end)*2));
    for(let i=0;i<=segments;i++){
      const z=start+(end-start)*i/segments, a=roadPose(z,x-width/2,route),b=roadPose(z,x+width/2,route);
      vertices.push(a.x,a.y+offset,a.z,b.x,b.y+offset,b.z);
      uv.push(0,z*.75,width/4,z*.75);
      if(i<segments&&(!dashed||Math.floor((start-z)/1.1)%2===0)){const v=i*2;indices.push(v,v+1,v+2,v+1,v+3,v+2);}
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);geo.computeVertexNormals();return geo;
  },[x,width,start,end,offset,dashed,route]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh geometry={geometry} receiveShadow><meshStandardMaterial color={color} map={map} roughness={.95} side={THREE.DoubleSide}/></mesh>;
}
function RoadSign({z,side=-1,title,sub,warning=false,route='highway'}:{z:number;side?:number;title:string;sub:string;warning?:boolean;route?:RouteId}){
  const texture=useMemo(()=>{
    const c=document.createElement('canvas');c.width=512;c.height=192;
    const g=c.getContext('2d')!;
    g.fillStyle=warning?'#dcae36':'#18583d';g.fillRect(0,0,512,192);
    g.strokeStyle=warning?'#352a11':'#f3f4dd';g.lineWidth=8;g.strokeRect(12,12,488,168);
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=warning?'#292515':'#fff';
    g.font='bold 50px system-ui, sans-serif';g.fillText(title,256,73,460);
    g.font='bold 34px system-ui, sans-serif';g.fillText(sub,256,134,470);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
  },[title,sub,warning]);
  useEffect(()=>()=>texture.dispose(),[texture]);
  const p=roadPose(z,side*10.5,route);
  return <group position={[p.x,p.y,p.z]} rotation={[0,p.yaw,0]}>
    <mesh position={[0,1.8,0]}><cylinderGeometry args={[.07,.09,3.6,8]}/><meshStandardMaterial color="#b8bcb8" metalness={.3}/></mesh>
    <mesh position={[0,3.7,.05]}><planeGeometry args={[4.8,1.8]}/><meshBasicMaterial map={texture} side={THREE.DoubleSide}/></mesh>
  </group>;
}
function Place({z,offset,fuel=false,route='highway'}:{z:number;offset:number;fuel?:boolean;route?:RouteId}){
  const p=roadPose(z,offset,route);
  return <group position={[p.x,groundAt(p.x,p.z),p.z]} rotation={[0,p.yaw,0]}>
    <mesh position={[0,.05,0]} receiveShadow><boxGeometry args={[6.5,.12,10]}/><meshStandardMaterial color="#959a91" roughness={1}/></mesh>
    <mesh position={[0,1.8,-1.5]} castShadow><boxGeometry args={[5.8,3.6,4.2]}/><meshStandardMaterial color={fuel?'#e3e7dd':'#efdbb8'}/></mesh>
    <mesh position={[0,3.7,0]} castShadow><boxGeometry args={[6.8,.45,7.4]}/><meshStandardMaterial color={fuel?'#c65c2c':'#276252'}/></mesh>
    {[-2.6,2.6].map(x=><mesh key={x} position={[x,1.7,2.7]}><boxGeometry args={[.18,3.4,.18]}/><meshStandardMaterial color="#adb4b3"/></mesh>)}
    <mesh position={[0,1.5,.65]}><boxGeometry args={[3.4,1.85,.06]}/><meshStandardMaterial color="#28414b" roughness={.35}/></mesh>
    {fuel&&[-1.1,1.1].map(x=><group key={x} position={[x,0,2]}><mesh position={[0,.85,0]}><boxGeometry args={[.65,1.7,.5]}/><meshStandardMaterial color="#f2e6d3"/></mesh><mesh position={[0,1.22,.26]}><boxGeometry args={[.38,.35,.04]}/><meshStandardMaterial color="#293837"/></mesh></group>)}
  </group>;
}
export function World3D({game,cameraMode}:{game:RefObject<GameState>;cameraMode:'chase'|'rider'}){
  const player=useRef<THREE.Group>(null),traffic=useRef<(THREE.Group|null)[]>([]);
  const sun=useRef<THREE.DirectionalLight>(null);
  const {camera}=useThree(),target=useMemo(()=>new THREE.Vector3(),[]),look=useMemo(()=>new THREE.Vector3(),[]);
  const last=useRef(0),lastZ=useRef(5),[motion,setMotion]=useState({speed:0,steer:0,braking:false});
  const asphalt=useSurfaceTexture('asphalt');
  useFrame((state,delta)=>{
    const {vehicle:v,traffic:cars,route}=game.current,dt=Math.min(delta,.05),p=roadPose(v.z,v.x,route);
    const rear=roadPose(v.z+3.7,v.x,route),ahead=roadPose(v.z-4,v.x,route),front=roadPose(v.z-.55,v.x,route);
    if(player.current){
      player.current.visible=cameraMode==='chase';
      player.current.position.set(p.x,p.y+.09,p.z);
      player.current.rotation.y=THREE.MathUtils.lerp(player.current.rotation.y,p.yaw-v.heading,Math.min(1,dt*10));
      player.current.rotation.x=Math.atan2(front.y-p.y,.55*3);
    }
    if(cameraMode==='rider')target.set(p.x,p.y+2.25,p.z);
    else target.set(rear.x,p.y+5.6,rear.z);
    const snap=Math.abs(v.z-lastZ.current)>25;
    if(snap)camera.position.copy(target);else camera.position.lerp(target,1-Math.exp(-dt*7));
    look.set(ahead.x,ahead.y+(cameraMode==='rider'?2.1:1.2),ahead.z);
    camera.lookAt(look);lastZ.current=v.z;
    if(sun.current){
      sun.current.position.set(p.x-38,p.y+62,p.z+22);
      sun.current.target.position.set(p.x,p.y,p.z);
      sun.current.target.updateMatrixWorld();
    }
    cars.forEach((c,i)=>{
      const q=roadPose(c.z,c.x),obj=traffic.current[i];
      if(obj){obj.position.set(q.x,q.y+.075,q.z);obj.rotation.y=q.yaw+(c.speed<0?Math.PI:0);}
    });
    if(state.clock.elapsedTime-last.current>.08){last.current=state.clock.elapsedTime;setMotion({speed:v.speed,steer:(keys.has('d')||keys.has('arrowright')||keys.has('right')?1:0)-(keys.has('a')||keys.has('arrowleft')||keys.has('left')?1:0),braking:keys.has('s')||keys.has('arrowdown')||keys.has('brake')});}
  });
  return <>
    <color attach="background" args={['#bbcfd4']}/><fog attach="fog" args={['#bcced0',95,310]}/>
    <hemisphereLight args={['#d7ebff','#81915d',2.0]}/>
    <directionalLight ref={sun} position={[-38,62,22]} intensity={2.4} castShadow shadow-mapSize={[1024,1024]} shadow-camera-left={-44} shadow-camera-right={44} shadow-camera-top={44} shadow-camera-bottom={-44} shadow-camera-far={155} shadow-bias={-.0004}/>
    <Sky sunPosition={[-70,35,30]} turbidity={6} rayleigh={1.6}/>
    <Terrain/>
    <Strip width={17} color="#c0b4a3" offset={.095}/>
    <Strip width={15} color="#efeded" map={asphalt} offset={.15}/>
    <Strip width={.15} color="#f1d680" dashed offset={.18}/>
    {[-7.25,7.25].map(x=><Strip key={x} x={x} width={.13} color="#ecebe3" offset={.18}/>)}
    <Strip route="park" width={14} start={BRANCH_START_Z} end={PARK_END_Z-3} color="#c0b4a3" offset={.105}/>
    <Strip route="park" width={12.8} start={BRANCH_START_Z} end={PARK_END_Z-3} color="#efeded" map={asphalt} offset={.16}/>
    <Strip route="park" width={.13} start={BRANCH_START_Z-5} end={PARK_END_Z} color="#f3d486" dashed offset={.19}/>
    {[-6.15,6.15].map(x=><Strip key={x} route="park" x={x} width={.13} start={BRANCH_START_Z-5} end={PARK_END_Z} color="#ecebe3" offset={.19}/>)}
    <Strip route="park" x={4.1} width={3.2} start={PARK_BAY.maxZ} end={PARK_BAY.minZ} color="#ad8953" offset={.20}/>
    <Strip x={-4.1} width={3.2} start={-61} end={-82} color="#547b69" offset={.18}/>
    <Strip x={4.1} width={3.2} start={-168} end={-190} color="#ad8953" offset={.18}/>
    <Forest/><TropicalDetails/><RoadProps/>
    <RoadSign z={-9} title="เขาสก" sub="ทางหลวง 401"/>
    <RoadSign z={-51} title="ปั๊มน้ำมัน" sub="FUEL • LEFT"/>
    <RoadSign z={TURN_WINDOW_START+2} side={1} title="อุทยานฯ เขาสก" sub="→   401 ↑"/>
    <RoadSign route="park" z={PARK_BAY.maxZ+8} side={1} title="ที่ทำการอุทยานฯ" sub="จุดรับพัสดุ →"/>
    <Place route="park" z={PARK_BAY.minZ+3} offset={12}/>

    <RoadSign z={-152} side={1} title="จุดส่งพัสดุ" sub="DELIVERY • RIGHT"/>
    <Place z={projectedFuel().courseZ} offset={-12} fuel/><Place z={-178} offset={12}/>
    {game.current.traffic.map((c,i)=><group key={c.id} ref={el=>{traffic.current[i]=el}}><Car x={0} z={0} color={c.color} scale={.9}/></group>)}
    <RiderCockpit game={game} visible={cameraMode==='rider'}/>
    <group ref={player}><DeliveryMotorcycle speed={motion.speed} steer={motion.steer} braking={motion.braking}/></group>
  </>;
}
