export const WORLD = { w: 1280, h: 720 }

export const WALL = { x0: 90, x1: 1190, y0: 160, y1: 530 }

export const RULES = {
  maxLives: 5,
  magazine: 6,
  reloadSec: 1.2,
  chargeSec: 1.5,
  roundSec: 30,
  breakSec: 2.2,
  multiplierSec: 5,
  multiplierFactor: 2,
  firstSpawnDelay: 0.4,
  maxTargets: 9
}

export type TargetType = 'normal' | 'fast' | 'small' | 'bonus' | 'penalty' | 'life'

export interface TargetSpec {
  label: string
  points: number
  radius: number
  ttl: number
  fromRound: number
  weight: number
  moveChance: number
  speed: [number, number]
}

export const TARGET_SPECS: Record<TargetType, TargetSpec> = {
  normal:  { label: 'Обычная',     points: 10, radius: 34, ttl: 4,   fromRound: 1, weight: 5,   moveChance: 0.4, speed: [30, 70] },
  fast:    { label: 'Быстрая',     points: 25, radius: 28, ttl: 1.5, fromRound: 2, weight: 3,   moveChance: 1,   speed: [260, 380] },
  small:   { label: 'Уменьшенная', points: 40, radius: 17, ttl: 3,   fromRound: 3, weight: 2.5, moveChance: 0,   speed: [0, 0] },
  bonus:   { label: 'Бонус ×2',    points: 10, radius: 30, ttl: 3,   fromRound: 2, weight: 1.2, moveChance: 0.5, speed: [40, 90] },
  penalty: { label: 'Штрафная',    points: 0,  radius: 32, ttl: 3,   fromRound: 2, weight: 2,   moveChance: 0.3, speed: [30, 60] },
  life:    { label: '+1 жизнь',    points: 0,  radius: 28, ttl: 2.5, fromRound: 3, weight: 0.4, moveChance: 0,   speed: [0, 0] }
}

export function spawnInterval(round: number): number {
  if (round <= 1) return 1.2
  if (round === 2) return 1.0
  if (round === 3) return 0.9
  return Math.max(0.4, 0.9 - 0.05 * (round - 3))
}

export function roundThreshold(round: number): number {
  if (round <= 1) return 50
  if (round === 2) return 75
  return 100 + 25 * (round - 3)
}

export function activeTypes(round: number): TargetType[] {
  return (Object.keys(TARGET_SPECS) as TargetType[]).filter((t) => TARGET_SPECS[t].fromRound <= round)
}

export function depthScale(y: number): number {
  const k = (y - WALL.y0) / (WALL.y1 - WALL.y0)
  return 0.78 + 0.44 * Math.min(1, Math.max(0, k))
}
