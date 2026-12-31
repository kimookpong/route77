import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { RefObject } from 'react';
import type { GameState } from '../game/simulation';
/** Original cockpit for the rider camera. Geometry is camera-relative; HUD data
 * is the same DOM instrument used by the light-mode renderer. */
export function RiderCockpit({game,visible}:{game:RefObject<GameState>;visible:boolean}){
  const root=useRef<THREE.Group>(null),bars=useRef<THREE.Group>(null);
  const {camera}=useThree();
  useFrame((_,dt)=>{
    if(!root.current||!bars.current)return;
    root.current.position.copy(camera.position);root.current.quaternion.copy(camera.quaternion);
    bars.current.rotation.z=THREE.MathUtils.lerp(bars.current.rotation.z,game.current.vehicle.heading*.16,Math.min(1,dt*8));
  });
  return <group ref={root} visible={visible}>
    <group ref={bars} position={[0,-.67,-1.35]}>
      <mesh position={[0,-.24,0]}><sphereGeometry args={[.46,24,12]}/><meshStandardMaterial color="#374842" roughness={.48} metalness={.2}/></mesh>
      <mesh position={[0,.04,.02]} scale={[1,1,.6]}><boxGeometry args={[.64,.2,.38]}/><meshStandardMaterial color="#24312c" metalness={.35}/></mesh>
      {[-1,1].map(side=><group key={side}>
        <mesh position={[side*.48,.04,0]} rotation={[0,0,Math.PI/2+side*.14]}><cylinderGeometry args={[.031,.031,.65,14]}/><meshStandardMaterial color="#9aafad" metalness={.8} roughness={.28}/></mesh>
        <mesh position={[side*.69,.045,.03]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.078,.078,.28,12]}/><meshStandardMaterial color="#101715" roughness={.95}/></mesh>
        <mesh position={[side*.53,.03,.025]}><boxGeometry args={[.12,.13,.16]}/><meshStandardMaterial color="#252b2a"/></mesh>
        <mesh position={[side*.74,.04,.115]} rotation={[0,0,Math.PI/2]}><capsuleGeometry args={[.086,.13,6,12]}/><meshStandardMaterial color="#242a2a" roughness={.82}/></mesh>
        <mesh position={[side*.79,-.18,.39]} rotation={[.66,0,-side*.18]}><capsuleGeometry args={[.098,.44,6,12]}/><meshStandardMaterial color="#d99538" roughness={.9}/></mesh>
        <mesh position={[side*.48,.23,-.04]} rotation={[0,0,-side*.34]}><cylinderGeometry args={[.014,.018,.4,10]}/><meshStandardMaterial color="#9ba8a3" metalness={.75}/></mesh>
        <mesh position={[side*.57,.43,-.055]}><boxGeometry args={[.3,.14,.055]}/><meshStandardMaterial color="#222e2b" roughness={.7}/></mesh>
        <mesh position={[side*.57,.43,-.02]}><planeGeometry args={[.27,.11]}/><meshBasicMaterial color="#91a7a5"/></mesh>
      </group>)}
    </group>
  </group>;
}
