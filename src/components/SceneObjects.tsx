export function Car({x,z,color='#f4f7f8',scale=1}:{x:number;z:number;color?:string;scale?:number}) {
  return <group position={[x,0.5,z]} scale={scale}>
    <mesh castShadow position={[0,.5,0]}><boxGeometry args={[2.1,1.1,4.3]}/><meshStandardMaterial color={color}/></mesh>
    <mesh castShadow position={[0,1.25,.35]}><boxGeometry args={[1.85,.8,2.25]}/><meshStandardMaterial color={color}/></mesh>
    <mesh position={[0,1.32,-.81]}><boxGeometry args={[1.65,.55,.07]}/><meshStandardMaterial color="#24435c" roughness={0.15}/></mesh>
    {[-1.1,1.1].map(a=>[-1.45,1.45].map(b=><mesh key={a+':'+b} position={[a,.1,b]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.47,.47,.24,16]}/><meshStandardMaterial color="#171b22"/></mesh>))}
    {[-.75,.75].map(a=><mesh key={a} position={[a,.5,-2.17]}><boxGeometry args={[.38,.25,.08]}/><meshStandardMaterial color="#fce7a1" emissive="#c8a45b" emissiveIntensity={.35}/></mesh>)}
  </group>;
}
