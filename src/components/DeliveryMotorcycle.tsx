import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/** Original low-poly step-through delivery motorcycle, inspired by common Thai commuter bikes.
 * No manufacturer or delivery-platform logos are used. Forward points toward negative Z. */
export function DeliveryMotorcycle({ speed = 0, steer = 0, braking = false }: { speed?: number; steer?: number; braking?: boolean }) {
  const wheels = useRef<THREE.Group[]>([]);
  const handle = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const suspension = useRef(0);
  useFrame((_, delta) => {
    wheels.current.forEach(w => { if (w) w.rotation.x -= Math.min(delta, 0.05) * speed / 0.34; });
    if (handle.current) handle.current.rotation.y = THREE.MathUtils.lerp(handle.current.rotation.y, steer * 0.3, 0.15);
    if (body.current) {
      body.current.rotation.z = THREE.MathUtils.lerp(body.current.rotation.z, -steer * Math.min(speed / 14, 1) * 0.17, 0.12);
      suspension.current += delta * (2 + speed * 0.65);
      body.current.position.y = Math.sin(suspension.current) * Math.min(speed / 80, 0.045);
    }
  });
  return <group ref={body}>
    {/* Two narrow motorcycle wheels, with visible hubs and tires. */}
    {[-0.93, 0.93].map((z, i) => <group key={z} ref={el => { if (el) wheels.current[i] = el; }} position={[0, 0.39, z]}>
      <mesh rotation={[0, Math.PI / 2, 0]} castShadow><torusGeometry args={[0.34, 0.09, 10, 22]}/><meshStandardMaterial color="#191e25" roughness={0.9}/></mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.10, 0.10, 0.17, 16]}/><meshStandardMaterial color="#aab5bd" metalness={0.6}/></mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.27, 0.27, 0.025, 16]}/><meshStandardMaterial color="#5e6973" wireframe/></mesh>
    </group>)}
    {/* Underbone frame and bodywork. */}
    <mesh castShadow position={[0,0.75,0.08]} rotation={[0.2,0,0]}><boxGeometry args={[0.40,0.36,1.45]}/><meshStandardMaterial color="#ecf1f3" metalness={0.15}/></mesh>
    <mesh castShadow position={[0,0.93,-0.38]} rotation={[-0.27,0,0]}><boxGeometry args={[0.47,0.62,0.43]}/><meshStandardMaterial color="#e8edf0"/></mesh>
    <mesh castShadow position={[0,0.94,0.53]}><boxGeometry args={[0.44,0.16,0.75]}/><meshStandardMaterial color="#22262b"/></mesh>
    <mesh position={[0,0.58,0.3]}><boxGeometry args={[0.34,0.33,0.50]}/><meshStandardMaterial color="#454c53"/></mesh>
    <mesh position={[0.20,0.51,0.35]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[0.075,0.075,0.85,10]}/><meshStandardMaterial color="#9ca7ad" metalness={0.7}/></mesh>
    {/* Front fork, handlebars, lights. */}
    <group ref={handle} position={[0,0,-0.72]}>
      <mesh position={[0,0.84,0]} rotation={[0.22,0,0]}><cylinderGeometry args={[0.055,0.055,1.35,10]}/><meshStandardMaterial color="#858e96"/></mesh>
      <mesh position={[0,1.45,-0.03]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[0.065,0.065,0.9,10]}/><meshStandardMaterial color="#2b333a"/></mesh>
      <mesh position={[0,1.02,-0.25]}><boxGeometry args={[0.36,0.28,0.15]}/><meshStandardMaterial color="#f6f1c6" emissive="#ffdf8b" emissiveIntensity={0.35}/></mesh>
    </group>
    <mesh position={[0,0.95,1.02]}><boxGeometry args={[0.34,0.13,0.10]}/><meshStandardMaterial color="#c9313d" emissive="#e71d29" emissiveIntensity={braking ? 2.5 : 0.25}/></mesh>
    {/* Rider: helmet, jacket, gloves, trousers, shoes. */}
    <mesh castShadow position={[0,1.58,0.37]} rotation={[-0.15,0,0]}><capsuleGeometry args={[0.27,0.62,6,10]}/><meshStandardMaterial color="#ee8b22" roughness={0.9}/></mesh>
    <mesh castShadow position={[0,2.15,0.27]}><sphereGeometry args={[0.25,16,12]}/><meshStandardMaterial color="#f8b12e"/></mesh>
    <mesh position={[0,2.13,0.045]}><boxGeometry args={[0.36,0.13,0.09]}/><meshStandardMaterial color="#283846" roughness={0.18}/></mesh>
    <mesh position={[0,1.68,0.66]}><boxGeometry args={[0.48,0.42,0.13]}/><meshStandardMaterial color="#ffcf53"/></mesh>
    {[-1,1].map(side => <group key={side}>
      <mesh position={[side*0.32,1.49,0.13]} rotation={[0.7,0,side*0.22]}><capsuleGeometry args={[0.095,0.59,5,8]}/><meshStandardMaterial color="#ee8b22"/></mesh>
      <mesh position={[side*0.37,1.30,-0.22]}><sphereGeometry args={[0.11,10,8]}/><meshStandardMaterial color="#24292f"/></mesh>
      <mesh position={[side*0.18,1.04,0.67]} rotation={[0.8,0,0]}><capsuleGeometry args={[0.13,0.65,5,8]}/><meshStandardMaterial color="#27374a"/></mesh>
      <mesh position={[side*0.21,0.69,0.25]} rotation={[-0.35,0,0]}><capsuleGeometry args={[0.11,0.51,5,8]}/><meshStandardMaterial color="#27374a"/></mesh>
      <mesh position={[side*0.22,0.47,0.06]}><boxGeometry args={[0.22,0.17,0.36]}/><meshStandardMaterial color="#20262c"/></mesh>
    </group>)}
    {/* Insulated delivery box mounted on the rear rack. */}
    <mesh castShadow position={[0,1.40,1.20]}><boxGeometry args={[0.85,0.72,0.76]}/><meshStandardMaterial color="#f4a31d" roughness={0.8}/></mesh>
    <mesh position={[0,1.78,1.20]}><boxGeometry args={[0.88,0.065,0.78]}/><meshStandardMaterial color="#2d343c"/></mesh>
    <mesh position={[0,1.43,1.59]}><boxGeometry args={[0.56,0.13,0.025]}/><meshStandardMaterial color="#fff1ce"/></mesh>
  </group>;
}
