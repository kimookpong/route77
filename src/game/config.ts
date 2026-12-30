/** Prototype gameplay tuning values; not calibrated against real Thai road data. */
export const GAME_CONFIG = {
  missionSeconds: 180,
  startingFuelPercent: 70,
  maxSpeedMetersPerSecond: 24,
  citySpeedMetersPerSecond: 17,
  roughSpeedMetersPerSecond: 13,
  fuelStationPriceBaht: 120,
  fuelStation: { minZ: -82, maxZ: -61, maxX: -2.8, stopSpeed: 2 },
  deliveryZ: -174,
  collisionPenaltySeconds: 8,
  collisionDamage: 18,
  collisionCooldownSeconds: 3,
} as const;
