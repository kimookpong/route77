import { GAME_CONFIG } from './config';
import { PARK_BAY, type RouteId } from './course';
import { calculateDeliveryReward } from './economy';
import type { VehicleState } from './vehiclePhysics';

export type FailureReason = 'timeout' | 'damage' | 'fuel' | 'missed' | 'wrong-route';
export type MissionResult =
  | { status: 'running'; reward: 0 }
  | { status: 'delivered'; reward: number }
  | { status: 'failed'; reward: 0; reason: FailureReason };

export function isAtFuelStation(vehicle: VehicleState): boolean {
  const s = GAME_CONFIG.fuelStation;
  return vehicle.z >= s.minZ && vehicle.z <= s.maxZ && vehicle.x <= s.maxX && vehicle.speed < s.stopSpeed;
}

export function evaluateMission(vehicle: VehicleState, secondsRemaining: number, damage: number, fuel: number, route: RouteId='highway', destination: RouteId='highway'): MissionResult {
  const d = route==='park'?PARK_BAY:GAME_CONFIG.delivery;
  if (secondsRemaining <= 0) return { status: 'failed', reward: 0, reason: 'timeout' };
  if (damage >= 100) return { status: 'failed', reward: 0, reason: 'damage' };
  if (route===destination && vehicle.z >= d.minZ && vehicle.z <= d.maxZ && vehicle.x >= d.minX && vehicle.speed < d.stopSpeed)
    return { status: 'delivered', reward: calculateDeliveryReward(secondsRemaining, damage) };
  if (fuel <= 0) return { status: 'failed', reward: 0, reason: 'fuel' };
  if (vehicle.z < d.minZ) return { status: 'failed', reward: 0, reason: route===destination?'missed':'wrong-route' };
  return { status: 'running', reward: 0 };
}
