import { GAME_CONFIG } from './config';
export type Telemetry = { fuel:number; speed:number; distance:number; remaining:number; money:number; damage:number; road:string; traffic:string; message:string; delivered:boolean; failed:boolean; junctionAvailable:boolean; turnSelected:boolean };
export function initialTelemetry(): Telemetry {
  return { fuel:GAME_CONFIG.startingFuelPercent,speed:0,distance:0,remaining:GAME_CONFIG.missionSeconds,money:0,damage:0,road:'ทางหลวง',traffic:'เบาบาง',message:'ตามป้ายทางหลวง 401 • แวะปั๊มด้านซ้ายก่อนส่งพัสดุ',delivered:false,failed:false,junctionAvailable:false,turnSelected:false };
}
