/** Road condition segments in the fictional prototype scene. */
export type RoadType = 'highway' | 'city' | 'hill' | 'rough';
export type RoadCondition = { type: RoadType; label: string; traffic: 'เบาบาง' | 'หนาแน่น'; acceleration: number; speedLimit: number; fuelMultiplier: number };
export function getRoadCondition(z: number): RoadCondition {
  if (z <= -125 && z > -156) return { type: 'rough', label: 'ถนนขรุขระ', traffic: 'หนาแน่น', acceleration: 12, speedLimit: 13, fuelMultiplier: 0.64 };
  if (z <= -108 && z > -125) return { type: 'hill', label: 'ทางลาดชัน', traffic: 'หนาแน่น', acceleration: 10, speedLimit: 17, fuelMultiplier: 0.72 };
  if (z <= -95) return { type: 'city', label: 'ถนนเขตเมือง', traffic: 'หนาแน่น', acceleration: 17, speedLimit: 17, fuelMultiplier: 0.53 };
  return { type: 'highway', label: 'ทางหลวง', traffic: 'เบาบาง', acceleration: 17, speedLimit: 24, fuelMultiplier: 0.47 };
}
/** A procedural grade on the training course, with continuous joins. */
export function roadHeight(z: number): number {
  const d = -z;
  if (d < 105 || d > 160) return 0;
  return 4 * Math.sin(Math.PI * (d - 105) / 55) ** 2;
}
