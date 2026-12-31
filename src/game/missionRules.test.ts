import { describe, expect, it } from 'vitest';
import { evaluateMission, isAtFuelStation } from './missionRules';
import { formatCountdown, calculateDeliveryReward } from './economy';
const at = (x: number, z: number, speed=0) => ({ x, z, speed, heading: 0 });
describe('mission and economy', () => {
  it('requires a stop within the delivery bay', () => {
    expect(evaluateMission(at(4,-175),12,0,25).status).toBe('delivered');
    expect(evaluateMission(at(0,-175),12,0,25).status).toBe('running');
    expect(evaluateMission(at(4,-175,5),12,0,25).status).toBe('running');
  });
  it('rejects late arrivals and missed destinations', () => {
    expect(evaluateMission(at(4,-175),0,0,25)).toMatchObject({status:'failed',reason:'timeout'});
    expect(evaluateMission(at(4,-191),20,0,25)).toMatchObject({status:'failed',reason:'missed'});
  });
  it('fails on damage and empty fuel', () => {
    expect(evaluateMission(at(0,-100),10,100,25)).toMatchObject({status:'failed',reason:'damage'});
    expect(evaluateMission(at(0,-100),10,0,0)).toMatchObject({status:'failed',reason:'fuel'});
  });
  it('only allows refueling when stopped at the left fuel bay', () => {
    expect(isAtFuelStation(at(-4,-70))).toBe(true);
    expect(isAtFuelStation(at(4,-70))).toBe(false);
    expect(isAtFuelStation(at(-4,-70,5))).toBe(false);
  });
  it('penalizes damaged cargo vehicle', () => expect(calculateDeliveryReward(30, 30)).toBeLessThan(calculateDeliveryReward(30, 0)));
  it('formats countdown', () => expect(formatCountdown(125.9)).toBe('02:05'));
});
