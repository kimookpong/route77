import { describe, expect, it } from 'vitest';
import { createVehicleState, stepVehicle } from './vehiclePhysics';

describe('vehicle movement', () => {
  it('accelerates forward along negative Z', () => {
    const state = stepVehicle(createVehicleState(), { accelerate: true, brake: false, steer: 0 }, 0.05, true);
    expect(state.speed).toBeGreaterThan(0);
    expect(state.z).toBeLessThan(5);
  });
  it('does not accelerate without fuel', () => {
    const state = stepVehicle(createVehicleState(), { accelerate: true, brake: false, steer: 0 }, 0.05, false);
    expect(state.speed).toBe(0);
  });
  it('turns when steering and moving', () => {
    let state = createVehicleState();
    for (let i = 0; i < 30; i++) state = stepVehicle(state, { accelerate: true, brake: false, steer: 1 }, 0.05, true);
    expect(state.x).toBeGreaterThan(0);
    expect(state.heading).toBeGreaterThan(0);
  });
  it('never leaves prototype road boundaries', () => {
    let state = createVehicleState();
    for (let i = 0; i < 1000; i++) state = stepVehicle(state, { accelerate: true, brake: false, steer: 1 }, 0.05, true);
    expect(state.x).toBeLessThanOrEqual(5.3);
  });
});
