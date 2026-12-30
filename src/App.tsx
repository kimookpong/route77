import { GAME_CONFIG } from './game/config';
import { getRoadCondition } from './game/roadConditions';
import { calculateDeliveryReward, formatCountdown } from './game/economy';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sky, Text } from '@react-three/drei';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

type Telemetry = { fuel:number; speed:number; distance:number; remaining:number; money:number; damage:number; road:string; traffic:string; message:string; delivered:boolean; failed:boolean };
const initial:Telemetry = {fuel:GAME_CONFIG.startingFuelPercent,speed:0,distance:0,remaining:GAME_CONFIG.missionSeconds,money:0,damage:0,road:'ทางหลวง',traffic:'เบาบาง',message:'มุ่งหน้าไปยังจุดส่งสินค้า ตามป้าย ROUTE 401',delivered:false,failed:false};
const keys = new Set<string>();
function Car({x,z,color='#f4f7f8',scale=1}:{x:number;z:number;color?:string;scale?:number}) {
  return <group position={[x,0.5,z]} scale={scale}>
    <mesh castShadow position={[0,.5,0]}><boxGeometry args={[2.1,1.1,4.3]}/><meshStandardMaterial color={color}/></mesh>
    <mesh castShadow position={[0,1.25,.35]}><boxGeometry args={[1.85,.8,2.25]}/><meshStandardMaterial color={color}/></mesh>
    <mesh position={[0,1.32,-.81]}><boxGeometry args={[1.65,.55,.07]}/><meshStandardMaterial color="#24435c" roughness={0.15}/></mesh>
    {[-1.1,1.1].map(a=>[-1.45,1.45].map(b=><mesh key={a+':'+b} position={[a,.1,b]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.47,.47,.24,16]}/><meshStandardMaterial color="#171b22"/></mesh>))}
    {[-.75,.75].map(a=><mesh key={a} position={[a,.5,-2.17]}><boxGeometry args={[.38,.25,.08]}/><meshStandardMaterial color="#fce7a1" emissive="#c8a45b" emissiveIntensity={.35}/></mesh>)}
  </group>;
}
function Sign({z,label,number}:{z:number;label:string;number:string}){
 return <group position={[-10,0,z]}>
   <mesh position={[0,3,0]}><boxGeometry args={[.14,6,.14]}/><meshStandardMaterial color="#b8c2ca"/></mesh>
   <mesh position={[0,5.5,0]}><boxGeometry args={[5,1.8,.2]}/><meshStandardMaterial color="#16734d"/></mesh>
   <Text position={[0,5.7,.14]} fontSize={.44} color="white" anchorX="center">{label}</Text>
   <Text position={[0,5.1,.14]} fontSize={.38} color="#f9e17d" anchorX="center">ROUTE {number}</Text>
 </group>
}
function Roadside(){
 const items = Array.from({length:40},(_,i)=>i);
 return <>{items.map(i=><group key={i}>
   {[-1,1].map(side=><group key={side} position={[side*(16+(i%3)*4),0,16-i*14]}>
      <mesh position={[0,1.5,0]} castShadow><cylinderGeometry args={[.24,.38,3,7]}/><meshStandardMaterial color="#765339"/></mesh>
      <mesh position={[0,4,0]} castShadow><coneGeometry args={[2.4,5.5,7]}/><meshStandardMaterial color={i%4===0?'#3c854c':'#2c6e43'}/></mesh>
   </group>)}
 </group>)}
 <Sign z={-24} label="NAKHON SI THAMMARAT" number="401"/>
 <Sign z={-112} label="DELIVERY AHEAD" number="401"/>
 </>;
}
function World({onUpdate,reset}:{onUpdate:(v:Telemetry)=>void;reset:number}){
 const car=useRef<THREE.Group>(null);
 const {camera}=useThree();
 const game=useRef({...initial});
 const pos=useRef({x:0,z:5,speed:0});
 const lastUI=useRef(0);
 const collisionCooldown=useRef(0);
 const fuelPaid=useRef(false);
 const traffic=useRef<THREE.Group>(null);
 useEffect(()=>{game.current={...initial};pos.current={x:0,z:5,speed:0};collisionCooldown.current=0;fuelPaid.current=false;onUpdate({...initial})},[reset,onUpdate]);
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
     const accel=forward&&g.fuel>0?road.acceleration:back?-24:-8;
     p.speed=THREE.MathUtils.clamp(p.speed+accel*dt,0,road.speedLimit);
     p.z-=p.speed*dt;
     if(p.speed>1) p.x=THREE.MathUtils.clamp(p.x+((right?1:0)-(left?1:0))*dt*7,-5.3,5.3);
     g.fuel=Math.max(0,g.fuel-p.speed*dt*road.fuelMultiplier);
     if(rough&&p.speed>9){g.damage=Math.min(100,g.damage+dt*.45)}
     if(traffic.current && collisionCooldown.current<=0 && Math.abs(p.z-traffic.current.position.z)<3.5 && Math.abs(p.x-3.6)<2.2){p.speed=0;g.damage=Math.min(100,g.damage+18);g.remaining=Math.max(0,g.remaining-8);g.message='ชนรถคันหน้า! รถเสียหายและเสียเวลา 8 วินาที';collisionCooldown.current=3}
     collisionCooldown.current=Math.max(0,collisionCooldown.current-dt);
     g.speed=Math.round(p.speed*3.6);
     g.distance=Math.max(0,Math.round((-p.z+5)*10)/10);
     g.remaining=Math.max(0,g.remaining-dt);
     if(g.fuel===0){p.speed=0;g.message='น้ำมันหมด! กดเริ่มใหม่เพื่อทดลองอีกครั้ง'}
     if(p.z< -61 && p.z> -82 && p.x< -2.8 && p.speed<2 && g.fuel<100 && !fuelPaid.current){g.fuel=100;g.money-=GAME_CONFIG.fuelStationPriceBaht;fuelPaid.current=true;g.message='เติมน้ำมันเต็มถัง (-฿120) เดินทางต่อได้'}
     if(p.z< GAME_CONFIG.deliveryZ){g.delivered=true;p.speed=0;g.money+=calculateDeliveryReward(g.remaining,g.damage);g.message='ส่งของสำเร็จ!'}
     if(g.remaining<=0&&!g.delivered){g.failed=true;p.speed=0;g.message='หมดเวลาส่งสินค้า'}
   }
   if(car.current){car.current.position.set(p.x,0,p.z);car.current.rotation.y=THREE.MathUtils.lerp(car.current.rotation.y,((keys.has('a')||keys.has('left')) ? 0.12 : 0)-((keys.has('d')||keys.has('right')) ? 0.12 : 0),.08)}
   const target=new THREE.Vector3(p.x,8,p.z+17);
   camera.position.lerp(target,Math.min(1,dt*3));
   camera.lookAt(p.x,1.5,p.z-11);
   if(traffic.current)traffic.current.position.z=-45-(state.clock.elapsedTime*4)%110;
   if(state.clock.elapsedTime-lastUI.current>.15){lastUI.current=state.clock.elapsedTime;onUpdate({...g})}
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
   <group ref={car}><Car x={0} z={0}/></group>
 </>;
}
export default function App(){
 const [data,setData]=useState<Telemetry>(initial);
 const [reset,setReset]=useState(0);
 useEffect(()=>{
   const down=(e:KeyboardEvent)=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys.add(k)};
   const up=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase());
   window.addEventListener('keydown',down);window.addEventListener('keyup',up);
   const blur=()=>keys.clear();window.addEventListener('blur',blur);
   return ()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur)}
 },[]);
 const hold=(key:string,label:string)=><button className="drive" onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);keys.add(key)}} onPointerUp={()=>keys.delete(key)} onPointerCancel={()=>keys.delete(key)} onLostPointerCapture={()=>keys.delete(key)}>{label}</button>;
 return <main>
   <header><div><b className="logo">ROUTE<span>77</span></b><small>THAILAND DELIVERY SIMULATOR • PROTOTYPE</small></div><button className="restart" onClick={()=>{keys.clear();setReset(x=>x+1)}}>↻ เริ่มใหม่</button></header>
   <section className="dashboard">
     <div><span>ภารกิจ</span><strong>ส่งพัสดุ • นครศรีธรรมราช</strong></div>
     <div><span>เวลาคงเหลือ</span><strong className={data.remaining<30?'danger':''}>{formatCountdown(data.remaining)}</strong></div>
     <div><span>ความเร็ว</span><strong>{data.speed} <em>km/h</em></strong></div>
     <div><span>น้ำมัน</span><strong className={data.fuel<15?'danger':''}>{Math.round(data.fuel)}%</strong></div>
     <div><span>ระยะทางที่ขับ</span><strong>{data.distance.toFixed(1)} <em>หน่วยเกม</em></strong></div>
     <div><span>สภาพรถ</span><strong className={data.damage>50?'danger':''}>{Math.round(100-data.damage)}%</strong></div>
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
