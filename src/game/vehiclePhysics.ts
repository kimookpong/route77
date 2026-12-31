import { getRoadCondition } from './roadConditions';
import { COURSE, curvatureAt, type RouteId } from './course';

export type VehicleState = { x: number; z: number; speed: number; heading: number };
export type DrivingControls = { accelerate: boolean; brake: boolean; steer: number; turn?: 'straight'|'right' };
export const createVehicleState = (): VehicleState => ({ x: 0, z: 5, speed: 0, heading: 0 });
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** A deterministic arcade-style vehicle step. Heading is in radians; forward is negative Z. */
export function stepVehicle(state: VehicleState, controls: DrivingControls, seconds: number, hasFuel: boolean, route: RouteId='highway'): VehicleState {
  const dt = clamp(seconds, 0, 0.05);
  const road = getRoadCondition(state.z,route);
  const acceleration = controls.brake ? -24 : controls.accelerate && hasFuel ? road.acceleration : -8;
  const curveSpeed = Math.max(8, Math.sqrt(5.0 / Math.max(.001, Math.abs(curvatureAt(state.z,route)))));
  const speed = clamp(state.speed + acceleration * dt, 0, Math.min(road.speedLimit, curveSpeed));
  const steer = clamp(controls.steer, -1, 1);
  const heading = clamp(state.heading + steer * Math.min(speed / 9, 1) * dt * 0.85, -0.55, 0.55);
  return {
    x: clamp(state.x + Math.sin(heading) * speed * dt, -5.3, 5.3),
    z: state.z - Math.cos(heading) * speed * dt / COURSE.worldScale,
    speed,
    heading: steer === 0 ? heading * Math.max(0, 1 - dt * 2) : heading,
  };
}
