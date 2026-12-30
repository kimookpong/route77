import { GAME_CONFIG } from './config';
import { calculateDeliveryReward } from './economy';

export type MissionResult = { status: 'running' | 'delivered' | 'failed'; reward: number };
/** Delivery takes precedence when arrival and timeout occur in the same simulation step. */
export function evaluateMission(z: number, secondsRemaining: number, damage: number): MissionResult {
  if (z < GAME_CONFIG.deliveryZ) return { status: 'delivered', reward: calculateDeliveryReward(secondsRemaining, damage) };
  if (secondsRemaining <= 0) return { status: 'failed', reward: 0 };
  return { status: 'running', reward: 0 };
}
