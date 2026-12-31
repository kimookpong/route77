import { Text } from '@react-three/drei';
import { roadHeight } from '../game/roadConditions';
export function Car({x,z,color='#f4f7f8',scale=1}:{x:number;z:number;color?:string;scale?:number}) {
  return <group position={[x,0.5,z]} scale={scale}>
    <mesh castShadow position={[0,.5,0]}><boxGeometry args={[2.1,1.1,4.3]}/><meshStandardMaterial color={color}/></mesh>
    <mesh castShadow position={[0,1.25,.35]}><boxGeometry args={[1.85,.8,2.25]}/><meshStandardMaterial color={color}/></mesh>
    <mesh position={[0,1.32,-.81]}><boxGeometry args={[1.65,.55,.07]}/><meshStandardMaterial color="#24435c" roughness={0.15}/></mesh>
    {[-1.1,1.1].map(a=>[-1.45,1.45].map(b=><mesh key={a+':'+b} position={[a,.1,b]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.47,.47,.24,16]}/><meshStandardMaterial color="#171b22"/></mesh>))}
    {[-.75,.75].map(a=><mesh key={a} position={[a,.5,-2.17]}><boxGeometry args={[.38,.25,.08]}/><meshStandardMaterial color="#fce7a1" emissive="#c8a45b" emissiveIntensity={.35}/></mesh>)}
  </group>;
}
function Sign({z,label,number}:{z:number;label:string;number:string}){
 return <group position={[-10,roadHeight(z),z]}>
   <mesh position={[0,3,0]}><boxGeometry args={[.14,6,.14]}/><meshStandardMaterial color="#b8c2ca"/></mesh>
   <mesh position={[0,5.5,0]}><boxGeometry args={[5,1.8,.2]}/><meshStandardMaterial color="#16734d"/></mesh>
   <Text position={[0,5.7,.14]} fontSize={.44} color="white" anchorX="center">{label}</Text>
   <Text position={[0,5.1,.14]} fontSize={.38} color="#f9e17d" anchorX="center">ROUTE {number}</Text>
 </group>
}
export function Roadside(){
 const items = Array.from({length:40},(_,i)=>i);
 return <>{items.map(i=><group key={i}>
   {[-1,1].map(side=><group key={side} position={[side*(16+(i%3)*4),0,16-i*14]}>
      <mesh position={[0,1.5,0]} castShadow><cylinderGeometry args={[.24,.38,3,7]}/><meshStandardMaterial color="#765339"/></mesh>
      <mesh position={[0,4,0]} castShadow><coneGeometry args={[2.4,5.5,7]}/><meshStandardMaterial color={i%4===0?'#3c854c':'#2c6e43'}/></mesh>
   </group>)}
 </group>)}
 <Sign z={-24} label="NAKHON SI THAMMARAT" number="401"/>
 <Sign z={-50} label="FUEL • LEFT" number="401"/>
 <Sign z={-153} label="DELIVERY • RIGHT" number="401"/>
 </>;
}
