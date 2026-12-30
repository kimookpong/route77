export function calculateDeliveryReward(remainingSeconds: number, damagePercent: number): number {
  return Math.round(600 + Math.max(0, remainingSeconds) * 4 - Math.min(100, Math.max(0, damagePercent)) * 3);
}
export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60).toString().padStart(2, '0')}:${(safe % 60).toString().padStart(2, '0')}`;
}
