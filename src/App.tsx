import { getRoadCondition } from './game/roadConditions';
import { formatCountdown } from './game/economy';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sky, Text } from '@react-three/drei';
import { Car, Roadside } from './components/SceneObjects';
import { DeliveryMotorcycle } from './components/DeliveryMotorcycle';
import { GAME_CONFIG } from './game/config';
import { pressedKeys as keys, useDrivingInput } from './game/input';
import { initialTelemetry, type Telemetry } from './game/telemetry';
import { createVehicleState, stepVehicle } from './game/vehiclePhysics';
import { evaluateMission } from './game/missionRules';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const initial = initialTelemetry();
function World({onUpdate,reset}:{onUpdate:(v:Telemetry)=>void;reset:number}){
 const car=useRef<THREE.Group>(null);
 const {camera}=useThree();
 const game=useRef({...initial});
 const pos=useRef(createVehicleState());
 const lastUI=useRef(0);
 const collisionCooldown=useRef(0);
 const fuelPaid=useRef(false);
 const traffic=useRef<THREE.Group>(null);
 const [riderMotion,setRiderMotion]=useState({speed:0,steer:0,braking:false});
 useEffect(()=>{game.current={...initial};pos.current=createVehicleState();collisionCooldown.current=0;fuelPaid.current=false;onUpdate({...initial})},[reset,onUpdate]);
 useFrame((state,delta)=>{
   const dt=Math.min(delta,.05);const p=pos.current;const g=game.current;
   if(!g.delivered&&!g.failed){
     const forward=keys.has('w')||keys.has('arrowup')||keys.has('go');
     const back=keys.has('s')||keys.has('arrowdown')||keys.has('brake');
     const left=keys.has('a')||keys.has('arrowleft')||keys.has('left');
     const right=keys.has('d')||keys.has('arrowright')||keys.has('right');
     const road=getRoadCondition(p.z);
     const rough=road.type==='rough';
     g.road=road.label;
     g.traffic=road.traffic;
     pos.current=stepVehicle(p,{accelerate:forward,brake:back,steer:(right?1:0)-(left?1:0)},dt,g.fuel>0);
     const next=pos.current;
     g.fuel=Math.max(0,g.fuel-next.speed*dt*road.fuelMultiplier);
     if(rough&&next.speed>9){g.damage=Math.min(100,g.damage+dt*.45)}
     if(traffic.current && collisionCooldown.current<=0 && Math.abs(next.z-traffic.current.position.z)<3.5 && Math.abs(next.x-3.6)<2.2){next.speed=0;g.damage=Math.min(100,g.damage+18);g.remaining=Math.max(0,g.remaining-8);g.message='ชนรถคันหน้า! มอเตอร์ไซค์เสียหายและเสียเวลา 8 วินาที';collisionCooldown.current=3}
     collisionCooldown.current=Math.max(0,collisionCooldown.current-dt);
     g.speed=Math.round(next.speed*3.6);
     g.distance=Math.max(0,Math.round((-next.z+5)*10)/10);
     g.remaining=Math.max(0,g.remaining-dt);
     if(g.fuel===0){next.speed=0;g.message='น้ำมันหมด! กดเริ่มใหม่เพื่อทดลองอีกครั้ง'}
     if(next.z< -61 && next.z> -82 && next.x< -2.8 && next.speed<2 && g.fuel<100 && !fuelPaid.current){g.fuel=100;g.money-=GAME_CONFIG.fuelStationPriceBaht;fuelPaid.current=true;g.message='เติมน้ำมันเต็มถัง (-฿120) เดินทางต่อได้'}
     const mission=evaluateMission(next.z,g.remaining,g.damage);
     if(mission.status==='delivered'){g.delivered=true;next.speed=0;g.money+=mission.reward;g.message='ส่งของสำเร็จ!'}
     if(mission.status==='failed'){g.failed=true;next.speed=0;g.message='หมดเวลาส่งสินค้า'}
   }
   if(car.current){car.current.position.set(pos.current.x,0,pos.current.z);car.current.rotation.y=THREE.MathUtils.lerp(car.current.rotation.y,pos.current.heading,.08)}
   const target=new THREE.Vector3(pos.current.x,5.4,pos.current.z+11);
   camera.position.lerp(target,Math.min(1,dt*3));
   camera.lookAt(pos.current.x,1.3,pos.current.z-8);
   if(traffic.current)traffic.current.position.z=-45-(state.clock.elapsedTime*4)%110;
   if(state.clock.elapsedTime-lastUI.current>.15){lastUI.current=state.clock.elapsedTime;onUpdate({...g});setRiderMotion({speed:pos.current.speed,steer:(keys.has('d')||keys.has('right')?1:0)-(keys.has('a')||keys.has('left')?1:0),braking:keys.has('s')||keys.has('arrowdown')||keys.has('brake')})}
 });
 return <>
   <color attach="background" args={['#a5d9f4']}/>
   <ambientLight intensity={1.4}/>
   <directionalLight position={[20,35,-20]} intensity={2} castShadow shadow-mapSize={[1024,1024]}/>
   <Sky sunPosition={[50,25,-100]}/>
   <mesh rotation={[-Math.PI/2,0,0]} receiveShadow position={[0,-.04,-125]}><planeGeometry args={[800,800]}/><meshStandardMaterial color="#7ca866"/></mesh>
   <mesh rotation={[-Math.PI/2,0,0]} receiveShadow position={[0,.01,-130]}><planeGeometry args={[15,650]}/><meshStandardMaterial color="#343b43"/></mesh>
   <mesh rotation={[-Math.PI/2,0,0]} position={[0,.025,-130]}><planeGeometry args={[.18,650]}/><meshBasicMaterial color="#f4d76c"/></mesh>
   {Array.from({length:30},(_,i)=><mesh key={i} rotation={[-Math.PI/2,0,0]} position={[0,.03,12-i*18]}><planeGeometry args={[.15,7]}/><meshBasicMaterial color="#fff0a0"/></mesh>)}
   {[-7.35,7.35].map(x=><mesh key={x} rotation={[-Math.PI/2,0,0]} position={[x,.03,-130]}><planeGeometry args={[.14,650]}/><meshBasicMaterial color="white"/></mesh>)}
   <Roadside/>
   {Array.from({length:14},(_,i)=><group key={'hill'+i} position={[(i%2===0?-1:1)*(34+i%3*9),-2,-80-i*21]}><mesh><coneGeometry args={[17+(i%4)*3,24+(i%3)*7,8]}/><meshStandardMaterial color={i%2?'#648d68':'#719c73'} roughness={1}/></mesh></group>)}
   {Array.from({length:7},(_,i)=><mesh key={'bump'+i} rotation={[-Math.PI/2,0,0]} position={[0,.055,-128-i*4]}><planeGeometry args={[14,.75]}/><meshStandardMaterial color={i%2?'#59616a':'#6e6660'}/></mesh>)}
   {Array.from({length:6},(_,i)=><group key={'building'+i} position={[(i%2===0?-1:1)*23,0,-105-i*16]}><mesh position={[0,5,0]}><boxGeometry args={[9,10+(i%3)*3,9]}/><meshStandardMaterial color={i%2?'#c2a992':'#c8cdd1'}/></mesh></group>)}
   <group position={[-11,0,-71]}>
     <mesh position={[0,2,0]}><boxGeometry args={[7,4,6]}/><meshStandardMaterial color="#f1f5f5"/></mesh>
     <mesh position={[0,4.4,0]}><boxGeometry args={[8,.8,7]}/><meshStandardMaterial color="#e84b3d"/></mesh>
     <Text position={[0,5.4,3.6]} fontSize={.7} color="#143448">FUEL</Text>
     <mesh position={[5,1.3,1]}><boxGeometry args={[1.2,2.6,1]}/><meshStandardMaterial color="#eb4646"/></mesh>
   </group>
   <group position={[11,0,-178]}>
     <mesh position={[0,1.4,0]}><boxGeometry args={[6,2.8,5]}/><meshStandardMaterial color="#e6b86b"/></mesh>
     <Text position={[0,4,0]} fontSize={.8} color="#123a36">DELIVERY</Text>
   </group>
   <group ref={traffic}><Car x={3.6} z={0} color="#d9564c" scale={.9}/></group>
   <group ref={car}><DeliveryMotorcycle speed={riderMotion.speed} steer={riderMotion.steer} braking={riderMotion.braking}/></group>
 </>;
}
export default function App(){
 const [data,setData]=useState<Telemetry>(initial);
 const [reset,setReset]=useState(0);
 useDrivingInput();
 const hold=(key:string,label:string)=><button className="drive" onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);keys.add(key)}} onPointerUp={()=>keys.delete(key)} onPointerCancel={()=>keys.delete(key)} onLostPointerCapture={()=>keys.delete(key)}>{label}</button>;
 return <main>
   <header><div><b className="logo">ROUTE<span>77</span></b><small>THAILAND RIDER DELIVERY SIMULATOR • PROTOTYPE</small></div><button className="restart" onClick={()=>{keys.clear();setReset(x=>x+1)}}>↻ เริ่มใหม่</button></header>
   <section className="dashboard">
     <div><span>ภารกิจ</span><strong>ไรเดอร์ส่งพัสดุ • นครศรีธรรมราช</strong></div>
     <div><span>เวลาคงเหลือ</span><strong className={data.remaining<30?'danger':''}>{formatCountdown(data.remaining)}</strong></div>
     <div><span>ความเร็ว</span><strong>{data.speed} <em>km/h</em></strong></div>
     <div><span>น้ำมัน</span><strong className={data.fuel<15?'danger':''}>{Math.round(data.fuel)}%</strong></div>
     <div><span>ระยะทางที่ขับ</span><strong>{data.distance.toFixed(1)} <em>หน่วยเกม</em></strong></div>
     <div><span>สภาพมอเตอร์ไซค์</span><strong className={data.damage>50?'danger':''}>{Math.round(100-data.damage)}%</strong></div>
   </section>
   <div className="viewport"><Canvas shadows camera={{position:[0,8,22],fov:62}}><World onUpdate={setData} reset={reset}/></Canvas>
     <div className="hint">ROUTE 401 • สนามทดลอง (ไม่ใช่แผนที่ถนนจริง)</div>
     <div className="status">{data.message} · {data.road} · จราจร{data.traffic}</div>
     {(data.delivered||data.failed)&&<div className="end"><h2>{data.delivered?'ส่งของสำเร็จ!':'หมดเวลา!'}</h2><p>{data.message} {data.delivered?'รายได้สุทธิ ฿'+data.money:''}</p><button onClick={()=>setReset(x=>x+1)}>เล่นอีกครั้ง</button></div>}
   </div>
   <footer><div className="instructions"><b>วิธีเล่น</b> W / ↑ เร่ง • S / ↓ เบรก • A,D / ←,→ เลี้ยว • จอดชิดขอบซ้ายบริเวณปั๊มเพื่อเติมน้ำมัน (-฿120) • ขับไปยังจุดส่งก่อนหมดเวลา</div>
   <div className="controls"><div>{hold('left','◀')}{hold('right','▶')}</div><div>{hold('go','▲ เร่ง')}{hold('brake','▼ เบรก')}</div></div></footer>
   <p className="disclaimer">ROUTE77 Alpha • เส้นทาง ภูมิประเทศ และจราจรในเวอร์ชันนี้เป็นฉากจำลองเพื่อทดสอบเกมเพลย์ ยังไม่ได้เชื่อมข้อมูลถนนจริง</p>
 </main>
}
