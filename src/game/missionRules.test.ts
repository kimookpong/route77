import { describe, expect, it } from 'vitest';
import { evaluateMission } from './missionRules';
import { formatCountdown, calculateDeliveryReward } from './economy';

describe('mission and economy', () => {
  it('finishes at destination', () => expect(evaluateMission(-175, 12, 0).status).toBe('delivered'));
  it('fails when the timer expires before delivery', () => expect(evaluateMission(-100, 0, 0).status).toBe('failed'));
  it('awards delivery on simultaneous arrival and timeout', () => expect(evaluateMission(-175, 0, 0).status).toBe('delivered'));
  it('penalizes damaged cargo vehicle', () => expect(calculateDeliveryReward(30, 30)).toBeLessThan(calculateDeliveryReward(30, 0)));
  it('formats countdown', () => expect(formatCountdown(125.9)).toBe('02:05'));
});
