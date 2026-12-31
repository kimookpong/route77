import { useFrame, useThree } from '@react-three/fiber';
import { Sky, Text } from '@react-three/drei';
import { Car, Roadside } from './SceneObjects';
import { DeliveryMotorcycle } from './DeliveryMotorcycle';
import { roadHeight } from '../game/roadConditions';
import { pressedKeys as keys } from '../game/input';
import type { GameState } from '../game/simulation';
import { useMemo, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';

function Strip({x=0,width,start=30,end=-260,color,offset=0}:{x?:number;width:number;start?:number;end?:number;color:string;offset?:number}){
  const geometry=useMemo(()=>{
    const vertices:number[]=[],indices:number[]=[];
    const segments=Math.ceil((start-end)/2);
    for(let i=0;i<=segments;i++){
      const z=start+(end-start)*i/segments, y=roadHeight(z)+offset;
      vertices.push(x-width/2,y,z,x+width/2,y,z);
      if(i<segments){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);geo.computeVertexNormals();return geo;
  },[x,width,start,end,offset]);
  return <mesh geometry={geometry} receiveShadow><meshStandardMaterial color={color} roughness={1}/></mesh>;
}
export function World3D({game}:{game:RefObject<GameState>}){
  const player=useRef<THREE.Group>(null);
  const traffic=useRef<(THREE.Group|null)[]>([]);
  const {camera}=useThree();
  const target=useMemo(()=>new THREE.Vector3(),[]);
  const last=useRef(0);
  const [motion,setMotion]=useState({speed:0,steer:0,braking:false});
  useFrame((state,delta)=>{
    const {vehicle:v,traffic:cars}=game.current;
    const dt=Math.min(delta,.05), y=roadHeight(v.z);
    if(player.current){
      player.current.position.set(v.x,y,v.z);
      player.current.rotation.y=THREE.MathUtils.lerp(player.current.rotation.y,-v.heading,Math.min(1,dt*12));
      player.current.rotation.x=Math.atan2(roadHeight(v.z-1)-roadHeight(v.z+1),2);
    }
    target.set(v.x,y+5.4,v.z+11);
    camera.position.lerp(target,Math.min(1,dt*5));
    camera.lookAt(v.x,roadHeight(v.z-8)+1.3,v.z-8);
    cars.forEach((car,i)=>{
      traffic.current[i]?.position.set(car.x,roadHeight(car.z),car.z);
      if(traffic.current[i]) traffic.current[i]!.rotation.y=car.speed<0?Math.PI:0;
    });
    if(state.clock.elapsedTime-last.current>.08){
      last.current=state.clock.elapsedTime;
      setMotion({speed:v.speed,steer:(keys.has('d')||keys.has('arrowright')||keys.has('right')?1:0)-(keys.has('a')||keys.has('arrowleft')||keys.has('left')?1:0),braking:keys.has('s')||keys.has('arrowdown')||keys.has('brake')});
    }
  });
  return <>
    <color attach="background" args={['#a5d9f4']}/>
    <ambientLight intensity={1.4}/>
    <directionalLight position={[20,35,-20]} intensity={2} castShadow shadow-mapSize={[1024,1024]}/>
    <Sky sunPosition={[50,25,-100]}/>
    <mesh rotation={[-Math.PI/2,0,0]} receiveShadow position={[0,-.10,-125]}><planeGeometry args={[800,800]}/><meshStandardMaterial color="#7ca866"/></mesh>
    <Strip width={45} color="#7ca866" offset={-.02}/>
    <Strip width={15} color="#343b43" offset={.01}/>
    {Array.from({length:26},(_,i)=><Strip key={i} width={.18} color="#f4d76c" start={25-i*11} end={19-i*11} offset={.035}/>)}
    {[-7.35,7.35].map(x=><Strip key={x} x={x} width={.14} color="#ffffff" offset={.035}/>)}
    <Strip x={-4.1} width={3.6} start={-61} end={-82} color="#456e61" offset={.045}/>
    <Strip x={4.1} width={3.6} start={-168} end={-190} color="#a37b38" offset={.045}/>
    <Roadside/>
    {Array.from({length:14},(_,i)=><group key={'hill'+i} position={[(i%2===0?-1:1)*(34+i%3*9),-2,-80-i*21]}><mesh><coneGeometry args={[17+(i%4)*3,24+(i%3)*7,8]}/><meshStandardMaterial color={i%2?'#648d68':'#719c73'} roughness={1}/></mesh></group>)}
    {Array.from({length:7},(_,i)=><Strip key={i} width={14} start={-128-i*4} end={-128.75-i*4} color={i%2?'#59616a':'#6e6660'} offset={.06}/>)}
    {Array.from({length:6},(_,i)=><group key={i} position={[(i%2===0?-1:1)*23,0,-105-i*16]}><mesh position={[0,5,0]}><boxGeometry args={[9,10+(i%3)*3,9]}/><meshStandardMaterial color={i%2?'#c2a992':'#c8cdd1'}/></mesh></group>)}
    <group position={[-11,0,-71]}>
      <mesh position={[0,2,0]}><boxGeometry args={[7,4,6]}/><meshStandardMaterial color="#f1f5f5"/></mesh>
      <mesh position={[0,4.4,0]}><boxGeometry args={[8,.8,7]}/><meshStandardMaterial color="#e84b3d"/></mesh>
      <Text position={[0,5.4,3.6]} fontSize={.7} color="#143448">FUEL</Text>
      <mesh position={[5,1.3,1]}><boxGeometry args={[1.2,2.6,1]}/><meshStandardMaterial color="#eb4646"/></mesh>
    </group>
    <group position={[11,0,-178]}>
      <mesh position={[0,1.4,0]}><boxGeometry args={[6,2.8,5]}/><meshStandardMaterial color="#e6b86b"/></mesh>
      <Text position={[0,4,3]} fontSize={.8} color="#123a36">DELIVERY</Text>
    </group>
    {game.current.traffic.map((car,i)=><group key={car.id} ref={el=>{traffic.current[i]=el}}><Car x={0} z={0} color={car.color} scale={.9}/></group>)}
    <group ref={player}><DeliveryMotorcycle speed={motion.speed} steer={motion.steer} braking={motion.braking}/></group>
  </>;
}
