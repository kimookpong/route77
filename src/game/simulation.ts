import { GAME_CONFIG } from './config';
import { COURSE, BRANCH_START_Z, TURN_WINDOW_START, PARK_BAY, type RouteId } from './course';
import { evaluateMission, isAtFuelStation, type FailureReason } from './missionRules';
import { getRoadCondition } from './roadConditions';
import { initialTelemetry, type Telemetry } from './telemetry';
import { createVehicleState, stepVehicle, type DrivingControls, type VehicleState } from './vehiclePhysics';

export type TrafficVehicle = { id: number; x: number; z: number; speed: number; color: string };
export type GameState = { vehicle: VehicleState; telemetry: Telemetry; traffic: TrafficVehicle[]; collisionCooldown: number; refueled: boolean; route:RouteId; destination:RouteId; pendingTurn:boolean; junctionPassed:boolean };
export const createGame = (destination:RouteId='highway'): GameState => ({
  route:'highway',destination,pendingTurn:false,junctionPassed:false,
  vehicle: { ...createVehicleState(), x: -3.6 },
  telemetry: {...initialTelemetry(),message:destination==='park'?'ส่งพัสดุที่ทำการอุทยานฯ เขาสก — อ่านป้ายข้างทาง':initialTelemetry().message},
  collisionCooldown: 0,
  refueled: false,
  traffic: [
    { id: 1, x: -3.6, z: -46, speed: 5, color: '#4286ae' },
    { id: 2, x: -3.6, z: -104, speed: 3.3, color: '#e5e7e0' },
    { id: 3, x: -3.6, z: -118, speed: 3.3, color: '#c3a05a' },
    { id: 4, x: -3.6, z: -135, speed: 3.3, color: '#d9564c' },
    { id: 5, x: 3.6, z: -150, speed: -9, color: '#91a4b3' },
  ],
});
const failureMessages: Record<FailureReason, string> = {
  timeout: 'หมดเวลาส่งสินค้า',
  damage: 'มอเตอร์ไซค์เสียหายจนเดินทางต่อไม่ได้',
  fuel: 'น้ำมันหมดก่อนถึงจุดหมาย',
  'wrong-route':'มาผิดเส้นทาง — อ่านป้ายจุดหมายและเริ่มภารกิจใหม่',
  missed: 'ขับเลยจุดส่งพัสดุ — ต้องจอดชิดขวาในเขตส่งสินค้า',
};
/** Single source of truth shared by 3D and Canvas 2D; no renderer dependencies. */
export function stepGame(state: GameState, controls: DrivingControls, seconds: number): GameState {
  if (state.telemetry.delivered || state.telemetry.failed) return state;
  const dt = Math.max(0, Math.min(seconds, 0.05));
  if (!dt) return state;
  const inWindow=!state.junctionPassed&&state.vehicle.z<=TURN_WINDOW_START&&state.vehicle.z>BRANCH_START_Z;
  let pendingTurn=state.pendingTurn;
  if(inWindow&&controls.turn==='right')pendingTurn=true;
  if(inWindow&&controls.turn==='straight')pendingTurn=false;
  const vehicle = stepVehicle(state.vehicle, controls, dt, state.telemetry.fuel > 0,state.route);
  const crossing=!state.junctionPassed&&vehicle.z<=BRANCH_START_Z&&state.vehicle.z>BRANCH_START_Z;
  const route:RouteId=crossing&&pendingTurn?'park':state.route;
  const junctionPassed=state.junctionPassed||crossing;
  if(crossing&&pendingTurn){vehicle.speed=Math.min(vehicle.speed,8);vehicle.heading=0;}

  const telemetry = { ...state.telemetry };
  let refueled = state.refueled;
  let collisionCooldown = Math.max(0, state.collisionCooldown - dt);
  const road = getRoadCondition(vehicle.z,route);
  telemetry.junctionAvailable=!junctionPassed&&vehicle.z<=TURN_WINDOW_START;
  telemetry.turnSelected=telemetry.junctionAvailable&&pendingTurn;
  telemetry.road = road.label;
  telemetry.traffic = road.traffic;
  telemetry.fuel = Math.max(0, telemetry.fuel - Math.hypot((vehicle.x-state.vehicle.x)/COURSE.worldScale, vehicle.z-state.vehicle.z)*road.fuelMultiplier);
  telemetry.remaining = Math.max(0, telemetry.remaining-dt);
  if (road.type === 'rough' && vehicle.speed > 9) telemetry.damage = Math.min(100, telemetry.damage + dt * (vehicle.speed-9)*0.9);
  const traffic = state.traffic.map(car => {
    let z = car.z - car.speed * dt / COURSE.worldScale;
    if (z < -236) z = 22;
    if (z > 24) z = -224;
    return { ...car, z };
  });
  if (route==='highway' && collisionCooldown <= 0 && traffic.some(car => Math.abs(car.z-vehicle.z)*COURSE.worldScale<3.2 && Math.abs(car.x-vehicle.x)<1.6)) {
    vehicle.speed = 0;
    telemetry.damage = Math.min(100, telemetry.damage + GAME_CONFIG.collisionDamage);
    telemetry.remaining = Math.max(0, telemetry.remaining-GAME_CONFIG.collisionPenaltySeconds);
    telemetry.message = 'ชนรถ! สภาพรถลดลงและเสียเวลา 8 วินาที';
    collisionCooldown = GAME_CONFIG.collisionCooldownSeconds;
  }
  if (!refueled && telemetry.fuel < 95 && isAtFuelStation(vehicle)) {
    telemetry.fuel = 100;
    telemetry.money -= GAME_CONFIG.fuelStationPriceBaht;
    telemetry.message = 'เติมน้ำมันเต็มถัง (-฿120) เดินทางต่อได้';
    refueled = true;
  }
  if (telemetry.fuel < 15 && !refueled && telemetry.fuel > 0 && collisionCooldown===0)
    telemetry.message = 'น้ำมันใกล้หมด — มองหาปั๊มด้านซ้าย';
  const bay=route==='park'?PARK_BAY:GAME_CONFIG.delivery;
  if (route===state.destination && refueled && vehicle.z < bay.maxZ+10 && vehicle.z >= bay.minZ && collisionCooldown === 0)
    telemetry.message = 'ถึงเขตส่งพัสดุแล้ว มองหาป้าย DELIVERY และจอดชิดขวา';
  const result = evaluateMission(vehicle, telemetry.remaining, telemetry.damage, telemetry.fuel, route,state.destination);
  if (result.status !== 'running') {
    vehicle.speed = 0;
    telemetry.delivered = result.status === 'delivered';
    telemetry.failed = result.status === 'failed';
    telemetry.money += result.reward;
    telemetry.message = result.status === 'failed' ? failureMessages[result.reason] : 'ส่งพัสดุสำเร็จ!';
  }
  telemetry.speed = Math.round(vehicle.speed * 3.6);
  telemetry.distance = Math.max(0, Math.round((5-vehicle.z)*COURSE.worldScale*10)/10);
  return { vehicle, telemetry, traffic, collisionCooldown, refueled,route,destination:state.destination,pendingTurn,junctionPassed };
}
