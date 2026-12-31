import { formatCountdown } from '../game/economy';
import type { Telemetry } from '../game/telemetry';

type Props={data:Telemetry; destination:string; area:string; routeLabel:string; riderView:boolean; onPause:()=>void; onCamera:()=>void; onRestart:()=>void; onGraphics:()=>void; graphicsLabel:string; running:boolean};

function Gauge({label,value,kind}:{label:string;value:number;kind:'fuel'|'condition'}){
  const low=value<25;
  return <div className={'hud-gauge '+kind+(low?' critical':'')}>
    <div><span>{label}</span><b>{Math.ceil(value)}%</b></div>
    <div className="hud-track" role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><i style={{width:Math.max(0,Math.min(100,value))+'%'}}/></div>
  </div>;
}
export function DrivingHud({data,destination,area,routeLabel,riderView,onPause,onCamera,onRestart,onGraphics,graphicsLabel,running}:Props){
  return <div className="driving-hud">
    <div className="hud-mission">
      <span className="hud-route">{routeLabel}</span>
      <div className="hud-destination"><span>จุดหมาย</span><strong>{destination}</strong><small>{area}</small></div>
      <div className="hud-earnings"><span>รายได้สุทธิ</span><b>฿{data.money.toLocaleString('th-TH')}</b></div>
    </div>
    <div className={'hud-clock'+(data.remaining<30?' critical':'')}>
      <span>เวลาส่งพัสดุ</span>
      <strong>{formatCountdown(data.remaining)}</strong>
    </div>
    <div className="hud-right">
      <div className="hud-tools">
        <button className="hud-tool" onClick={onCamera} title={riderView?'มุมตามหลัง':'มุมไรเดอร์'} aria-label={riderView?'เปลี่ยนเป็นมุมตามหลัง':'เปลี่ยนเป็นมุมไรเดอร์'}>{riderView?'ตามหลัง':'ไรเดอร์'}</button>
        <button className="hud-tool" onClick={onGraphics} title="สลับโหมดกราฟิก" aria-label="สลับโหมดกราฟิก">{graphicsLabel}</button>
        <button className="hud-tool" onClick={onRestart} title="เริ่มใหม่" aria-label="เริ่มใหม่">↻</button>
        <button className="hud-tool hud-pause" disabled={!running} onClick={onPause} title="หยุดชั่วคราว" aria-label="หยุดชั่วคราว">Ⅱ</button>
      </div>
      <Gauge label="น้ำมัน" value={data.fuel} kind="fuel"/>
      <Gauge label="สภาพรถ" value={100-data.damage} kind="condition"/>
    </div>
    <div className="hud-road"><span className="hud-road-label">{data.road}</span><small>จราจร{data.traffic}</small></div>
    <div className={'hud-speed'+(riderView?' instrument':'')}>
      <div className="instrument-inner">
        <div className="instrument-brand">R<span>77</span></div>
        <div className="speed-readout"><strong>{data.speed}</strong><span>km/h</span></div>
        <div className="speed-track" aria-hidden="true"><i style={{width:Math.min(100,data.speed/90*100)+'%'}}/></div>
        <div className="instrument-bottom"><span>TRIP</span><b>{data.distance.toFixed(0)} m</b></div>
      </div>
    </div>
    <div className="hud-message" role="status" aria-live="polite">{data.message}</div>
  </div>;
}
