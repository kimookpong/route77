import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { WorldLite } from './components/WorldLite';
import { RenderGuard, supportsWebGL2 } from './components/RenderGuard';
import { DrivingHud } from './components/DrivingHud';
import { pressedKeys as keys, useDrivingInput } from './game/input';
import { createGame, stepGame } from './game/simulation';
import { COURSE, REAL_LENGTH_METERS, WORLD_LENGTH, PARK_DESTINATION, PARK_REAL_LENGTH_METERS, type RouteId } from './game/course';

const Scene3D=lazy(()=>import('./components/Scene3D'));

type Phase='ready'|'running'|'paused'|'ended';
type Mode='3d'|'lite';
type RecordData={deliveries:number;best:number};
const recordKey='route77.training.records.v1';
function readRecord():RecordData{
  try{
    const value=JSON.parse(localStorage.getItem(recordKey)||'null');
    if(value&&Number.isFinite(value.deliveries)&&Number.isFinite(value.best)) return {deliveries:Math.max(0,Math.floor(value.deliveries)),best:Math.max(0,Math.round(value.best))};
  }catch{/* Storage can be unavailable in private browsing. */}
  return {deliveries:0,best:0};
}

export default function App(){
  const game=useRef(createGame('park'));
  const [destination,setDestination]=useState<RouteId>('park');
  const [data,setData]=useState(game.current.telemetry);
  const [phase,setPhase]=useState<Phase>('ready');
  const [cameraMode,setCameraMode]=useState<'chase'|'rider'>('rider');
  const [mode,setMode]=useState<Mode>(()=>supportsWebGL2()?'3d':'lite');
  const [record,setRecord]=useState(readRecord);
  const recordRef=useRef(record);
  const [renderNotice,setRenderNotice]=useState('');
  useDrivingInput();

  const useLite=useCallback(()=>{
    setMode('lite');
    setRenderNotice('อุปกรณ์ไม่รองรับการเรนเดอร์ 3D — ใช้โหมดกราฟิกเบาแทน');
  },[]);
  const reset=()=>{
    keys.clear();game.current=createGame(destination);setData(game.current.telemetry);setPhase('ready');
  };
  const start=()=>{keys.clear();setPhase('running');};
  const pause=useCallback(()=>{keys.clear();setPhase(p=>p==='running'?'paused':p);},[]);
  useEffect(()=>{
    const visibility=()=>{if(document.hidden)pause();};
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')pause();};
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('blur',pause);
    window.addEventListener('keydown',escape);
    return ()=>{
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('blur',pause);
      window.removeEventListener('keydown',escape);
    };
  },[pause]);

  useEffect(()=>{
    if(phase!=='running')return;
    let frame=0,last=0,lastUi=0,accumulator=0;
    const tick=(now:number)=>{
      if(!last)last=now;
      // Fixed 60 Hz simulation; a tab suspended by the browser does not drain the timer.
      accumulator+=Math.min(.25,(now-last)/1000);
      last=now;
      const controls={
        accelerate:keys.has('w')||keys.has('arrowup')||keys.has('go'),
        brake:keys.has('s')||keys.has('arrowdown')||keys.has('brake'),
        turn:keys.has('e')||keys.has('turn-right')?'right' as const:keys.has('q')||keys.has('turn-straight')?'straight' as const:undefined,
        steer:Number(keys.has('d')||keys.has('arrowright')||keys.has('right'))-Number(keys.has('a')||keys.has('arrowleft')||keys.has('left')),
      };
      while(accumulator>=1/60){
        game.current=stepGame(game.current,controls,1/60);accumulator-=1/60;
      }
      const t=game.current.telemetry;
      if(t.delivered||t.failed){
        keys.clear();setData(t);setPhase('ended');
        if(t.delivered){
          const next={deliveries:recordRef.current.deliveries+1,best:Math.max(recordRef.current.best,t.money)};
          recordRef.current=next;setRecord(next);
          try{localStorage.setItem(recordKey,JSON.stringify(next));}catch{/* optional persistence */}
        }
        return;
      }
      if(now-lastUi>=100){setData(t);lastUi=now;}
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return()=>cancelAnimationFrame(frame);
  },[phase]);

  const hold=(key:string,label:string)=><button className="drive" disabled={phase!=='running'} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);keys.add(key)}} onPointerUp={()=>keys.delete(key)} onPointerCancel={()=>keys.delete(key)} onLostPointerCapture={()=>keys.delete(key)}>{label}</button>;

  return <main>
    <header>
      <div><b className="logo">ROUTE<span>77</span></b><small>THAILAND RIDER DELIVERY SIMULATOR</small></div>
      <div className="record">ส่งสำเร็จ {record.deliveries} ครั้ง · สถิติ ฿{record.best.toLocaleString('th-TH')}</div>
    </header>
    <div className="viewport">
      {mode==='3d'?<RenderGuard onError={useLite}><Suspense fallback={<WorldLite game={game} cameraMode={cameraMode}/>}><Scene3D game={game} onUnavailable={useLite} cameraMode={cameraMode}/></Suspense></RenderGuard>:<WorldLite game={game} cameraMode={cameraMode}/>}
      <DrivingHud data={data} destination={destination==='park'?PARK_DESTINATION.name:'จุดส่งพัสดุเขาสก (ฝึกขับ)'} area={destination==='park'?'ต.คลองศก อ.พนม จ.สุราษฎร์ธานี':COURSE.district} routeLabel={game.current.route==='park'?'ถนนเข้าอุทยานฯ':'ทล. 401'}
        riderView={cameraMode==='rider'} running={phase==='running'} onPause={pause} onRestart={reset}
        onCamera={()=>setCameraMode(c=>c==='chase'?'rider':'chase')}
        graphicsLabel={mode==='3d'?'3D':'LITE'} onGraphics={()=>{if(mode==='3d'){setMode('lite');setRenderNotice('');}else if(supportsWebGL2()){setMode('3d');setRenderNotice('');}else useLite();}}/>
      {phase==='running'&&data.junctionAvailable&&<div className="junction-actions" aria-label="เลือกทางแยก">
        <span>ทางแยก</span>{hold('turn-straight','↑ ตรง (Q)')}{hold('turn-right','→ ขวา (E)')}<small>{data.turnSelected?'เลือกเลี้ยวขวา':'เลือกขับตรง'}</small>
      </div>}
      <div className="map-credit"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a> · Copernicus DEM / Open-Meteo</div>
      {phase!=='running'&&<div className="end">
        <div className="briefing">
          <span className="eyebrow">{phase==='ready'?'เลือกงานส่งพัสดุ':phase==='paused'?'หยุดชั่วคราว':data.delivered?'MISSION COMPLETE':'MISSION FAILED'}</span>
          <h2>{phase==='ready'?'พร้อมออกส่งพัสดุ?':phase==='paused'?'พักการเดินทาง':data.delivered?'ส่งพัสดุสำเร็จ!':'ส่งพัสดุไม่สำเร็จ'}</h2>
          {phase==='ready'?<><div className="mission-choice" aria-label="เลือกจุดหมาย">
            <button aria-pressed={destination==='park'} onClick={()=>{setDestination('park');game.current=createGame('park');setData(game.current.telemetry)}}>ที่ทำการอุทยานฯ เขาสก <small>ต.คลองศก · จุดหมายจริง</small></button>
            <button aria-pressed={destination==='highway'} onClick={()=>{setDestination('highway');game.current=createGame('highway');setData(game.current.telemetry)}}>ฝึกขับบนทางหลวง 401 <small>จุดส่งพัสดุจำลอง</small></button>
          </div><p>อ่านป้ายริมถนน แวะเติมน้ำมัน แล้วเลือกทางแยกด้วย Q / E ตามป้าย จอดในเขตส่งพัสดุก่อนหมดเวลา</p></>:phase==='paused'?<p>เวลาและน้ำมันหยุดชั่วคราว กดเล่นต่อเมื่อพร้อม</p>:<p>{data.message} {data.delivered?'รายได้สุทธิ ฿'+data.money.toLocaleString('th-TH'):''}</p>}
          <button onClick={phase==='ended'?reset:start}>{phase==='ready'?'เริ่มภารกิจ':phase==='paused'?'เล่นต่อ':'เล่นอีกครั้ง'}</button>
        </div>
      </div>}
    </div>
    {renderNotice&&<p className="render-notice" role="status">{renderNotice}</p>}
    <footer>
      <div className="instructions"><b>ควบคุม</b> W / ↑ เร่ง · S / ↓ เบรก · A,D / ←,→ บังคับรถ · Q / E เลือกทางแยก · Esc หยุด<br/>จอดในแถบสีเขียวด้านซ้ายเพื่อเติมน้ำมัน ฿120 และแถบสีทองด้านขวาเพื่อส่งพัสดุ</div>
      <div className="controls"><div>{hold('left','◀')}{hold('right','▶')}</div><div>{hold('go','▲ เร่ง')}{hold('brake','▼ เบรก')}</div></div>
    </footer>
    <p className="disclaimer">ROUTE77 Alpha 0.4 • แนวถนนจริง {(REAL_LENGTH_METERS/1000).toFixed(1)} กม. ย่อเป็น {WORLD_LENGTH} ม. • ทางแยกเข้าอุทยานฯ {(PARK_REAL_LENGTH_METERS/1000).toFixed(1)} กม. • เขตจอดส่ง ป้าย อาคาร และจราจรจำลอง • <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors (ODbL)</a> · <a href="https://open-meteo.com/en/docs/elevation-api" target="_blank" rel="noreferrer">Copernicus DEM / Open-Meteo</a></p>
  </main>;
}
