/** Arcade tuning for the fictional Route 401 training course, not real-world units. */
export const GAME_CONFIG = {
  missionSeconds: 180,
  startingFuelPercent: 42,
  maxSpeedMetersPerSecond: 24,
  citySpeedMetersPerSecond: 17,
  roughSpeedMetersPerSecond: 13,
  fuelStationPriceBaht: 120,
  fuelStation: { minZ: -82, maxZ: -61, maxX: -2.8, stopSpeed: 2 },
  delivery: { minZ: -190, maxZ: -168, minX: 2.8, stopSpeed: 2 },
  collisionPenaltySeconds: 8,
  collisionDamage: 18,
  collisionCooldownSeconds: 3,
} as const;
