import { getRoadCondition } from './roadConditions';

export type VehicleState = { x: number; z: number; speed: number; heading: number };
export type DrivingControls = { accelerate: boolean; brake: boolean; steer: number };
export const createVehicleState = (): VehicleState => ({ x: 0, z: 5, speed: 0, heading: 0 });
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** A deterministic arcade-style vehicle step. Heading is in radians; forward is negative Z. */
export function stepVehicle(state: VehicleState, controls: DrivingControls, seconds: number, hasFuel: boolean): VehicleState {
  const dt = clamp(seconds, 0, 0.05);
  const road = getRoadCondition(state.z);
  const acceleration = controls.brake ? -24 : controls.accelerate && hasFuel ? road.acceleration : -8;
  const speed = clamp(state.speed + acceleration * dt, 0, road.speedLimit);
  const steer = clamp(controls.steer, -1, 1);
  const heading = clamp(state.heading + steer * Math.min(speed / 9, 1) * dt * 0.85, -0.55, 0.55);
  return {
    x: clamp(state.x + Math.sin(heading) * speed * dt, -5.3, 5.3),
    z: state.z - Math.cos(heading) * speed * dt,
    speed,
    heading: steer === 0 ? heading * Math.max(0, 1 - dt * 2) : heading,
  };
}
