import {
  RULES, TARGET_SPECS, WALL, activeTypes, depthScale, roundThreshold, spawnInterval,
  type TargetType
} from './config'

export type Phase = 'idle' | 'charging' | 'playing' | 'break' | 'over'

export interface Target {
  id: number
  type: TargetType
  x: number
  y: number
  vx: number
  age: number
  ttl: number
}

export type GameEvent =
  | { kind: 'charge' }
  | { kind: 'roundStart'; round: number; threshold: number }
  | { kind: 'shot' }
  | { kind: 'miss'; x: number; y: number }
  | { kind: 'hit'; target: Target; points: number; multiplied: boolean }
  | { kind: 'penalty'; target: Target }
  | { kind: 'lifeGain'; target: Target }
  | { kind: 'multiplier' }
  | { kind: 'expired'; target: Target }
  | { kind: 'reloadStart' }
  | { kind: 'reloadEnd' }
  | { kind: 'shortfall'; round: number; roundScore: number; threshold: number }
  | { kind: 'roundEnd'; round: number; roundScore: number; threshold: number; passed: boolean }
  | { kind: 'gameOver'; score: number; round: number }

export interface EngineState {
  phase: Phase
  round: number
  score: number
  roundScore: number
  threshold: number
  lives: number
  ammo: number
  reloading: boolean
  reloadLeft: number
  roundLeft: number
  chargeLeft: number
  breakLeft: number
  multLeft: number
  targets: Target[]
}

export type Rng = () => number

export class GameEngine {
  state: EngineState = GameEngine.initial()
  paused = false
  private spawnTimer = 0
  private nextId = 1
  private listeners: Array<(e: GameEvent) => void> = []

  constructor(private rng: Rng = Math.random) {}

  static initial(): EngineState {
    return {
      phase: 'idle', round: 0, score: 0, roundScore: 0, threshold: 0,
      lives: RULES.maxLives, ammo: RULES.magazine, reloading: false, reloadLeft: 0,
      roundLeft: 0, chargeLeft: 0, breakLeft: 0, multLeft: 0, targets: []
    }
  }

  on(fn: (e: GameEvent) => void): () => void {
    this.listeners.push(fn)
    return () => { this.listeners = this.listeners.filter((l) => l !== fn) }
  }

  private emit(e: GameEvent) {
    for (const l of this.listeners) l(e)
  }

  reset() {
    this.state = GameEngine.initial()
    this.spawnTimer = 0
  }

  start() {
    if (this.state.phase !== 'idle') return
    this.state = GameEngine.initial()
    this.state.phase = 'charging'
    this.state.chargeLeft = RULES.chargeSec
    this.emit({ kind: 'charge' })
  }

  update(rawDt: number) {
    if (this.paused) return
    const dt = Math.min(rawDt, 0.1)
    const s = this.state
    switch (s.phase) {
      case 'charging':
        s.chargeLeft -= dt
        if (s.chargeLeft <= 0) {
          s.chargeLeft = 0
          this.beginRound(1)
        }
        break
      case 'playing':
        this.tickPlaying(dt)
        break
      case 'break':
        s.breakLeft -= dt
        if (s.breakLeft <= 0) this.beginRound(s.round + 1)
        break
      default:
        break
    }
  }

  private beginRound(round: number) {
    const s = this.state
    s.phase = 'playing'
    s.round = round
    s.roundScore = 0
    s.threshold = roundThreshold(round)
    s.roundLeft = RULES.roundSec
    s.targets = []
    this.spawnTimer = RULES.firstSpawnDelay
    this.emit({ kind: 'roundStart', round, threshold: s.threshold })
  }

  private tickPlaying(dt: number) {
    const s = this.state

    s.roundLeft -= dt
    if (s.multLeft > 0) s.multLeft = Math.max(0, s.multLeft - dt)

    if (s.reloading) {
      s.reloadLeft -= dt
      if (s.reloadLeft <= 0) {
        s.reloading = false
        s.reloadLeft = 0
        s.ammo = RULES.magazine
        this.emit({ kind: 'reloadEnd' })
      }
    }

    for (const t of s.targets) {
      t.age += dt
      if (t.vx !== 0) {
        t.x += t.vx * dt
        const r = TARGET_SPECS[t.type].radius * depthScale(t.y)
        if (t.x < WALL.x0 + r) { t.x = WALL.x0 + r; t.vx = Math.abs(t.vx) }
        if (t.x > WALL.x1 - r) { t.x = WALL.x1 - r; t.vx = -Math.abs(t.vx) }
      }
    }
    const alive: Target[] = []
    for (const t of s.targets) {
      if (t.age >= t.ttl) this.emit({ kind: 'expired', target: t })
      else alive.push(t)
    }
    s.targets = alive

    this.spawnTimer -= dt
    while (this.spawnTimer <= 0 && s.roundLeft > 0) {
      this.spawnTimer += spawnInterval(s.round)
      if (s.targets.length < RULES.maxTargets) this.spawn()
    }

    if (s.roundLeft <= 0) this.endRound()
  }

  private pickType(): TargetType {
    const types = activeTypes(this.state.round)
    const total = types.reduce((sum, t) => sum + TARGET_SPECS[t].weight, 0)
    let roll = this.rng() * total
    for (const t of types) {
      roll -= TARGET_SPECS[t].weight
      if (roll <= 0) return t
    }
    return types[0]
  }

  private spawn() {
    const type = this.pickType()
    const spec = TARGET_SPECS[type]
    let x = 0
    let y = 0
    for (let attempt = 0; attempt < 10; attempt++) {
      y = WALL.y0 + this.rng() * (WALL.y1 - WALL.y0)
      const r = spec.radius * depthScale(y)
      x = WALL.x0 + r + this.rng() * (WALL.x1 - WALL.x0 - 2 * r)
      const free = this.state.targets.every((o) => {
        const or = TARGET_SPECS[o.type].radius * depthScale(o.y)
        return Math.hypot(o.x - x, o.y - y) > r + or + 6
      })
      if (free) break
    }
    let vx = 0
    if (this.rng() < spec.moveChance) {
      const speed = spec.speed[0] + this.rng() * (spec.speed[1] - spec.speed[0])
      vx = (this.rng() < 0.5 ? -1 : 1) * speed
    }
    this.state.targets.push({ id: this.nextId++, type, x, y, vx, age: 0, ttl: spec.ttl })
  }

  static radiusOf(t: Target): number {
    return TARGET_SPECS[t.type].radius * depthScale(t.y)
  }

  shoot(x: number, y: number): boolean {
    const s = this.state
    if (this.paused || s.phase !== 'playing' || s.reloading || s.ammo <= 0) return false

    s.ammo -= 1
    this.emit({ kind: 'shot' })

    let best: Target | null = null
    let bestK = Infinity
    for (const t of s.targets) {
      const k = Math.hypot(t.x - x, t.y - y) / GameEngine.radiusOf(t)
      if (k <= 1 && k < bestK) { best = t; bestK = k }
    }

    if (!best) {
      this.emit({ kind: 'miss', x, y })
    } else {
      s.targets = s.targets.filter((t) => t !== best)
      this.applyHit(best)
    }

    if (s.phase === 'playing' && s.ammo === 0) this.reload()
    return true
  }

  private applyHit(t: Target) {
    const s = this.state
    switch (t.type) {
      case 'penalty':
        s.lives -= 1
        this.emit({ kind: 'penalty', target: t })
        if (s.lives <= 0) this.gameOver()
        return
      case 'life':
        s.lives = Math.min(RULES.maxLives, s.lives + 1)
        this.emit({ kind: 'lifeGain', target: t })
        return
      default: {
        const multiplied = s.multLeft > 0
        const points = TARGET_SPECS[t.type].points * (multiplied ? RULES.multiplierFactor : 1)
        s.score += points
        s.roundScore += points
        this.emit({ kind: 'hit', target: t, points, multiplied })
        if (t.type === 'bonus') {
          s.multLeft = RULES.multiplierSec
          this.emit({ kind: 'multiplier' })
        }
      }
    }
  }

  reload() {
    const s = this.state
    if (this.paused || s.phase !== 'playing' || s.reloading || s.ammo >= RULES.magazine) return
    s.reloading = true
    s.reloadLeft = RULES.reloadSec
    this.emit({ kind: 'reloadStart' })
  }

  private endRound() {
    const s = this.state
    const passed = s.roundScore >= s.threshold
    this.emit({ kind: 'roundEnd', round: s.round, roundScore: s.roundScore, threshold: s.threshold, passed })
    s.targets = []
    s.reloading = false
    s.reloadLeft = 0
    if (!passed) {
      s.lives -= 1
      this.emit({ kind: 'shortfall', round: s.round, roundScore: s.roundScore, threshold: s.threshold })
    }
    if (s.lives <= 0) {
      this.gameOver()
      return
    }
    s.phase = 'break'
    s.breakLeft = RULES.breakSec
  }

  private gameOver() {
    const s = this.state
    s.lives = Math.max(0, s.lives)
    s.phase = 'over'
    s.targets = []
    s.reloading = false
    this.emit({ kind: 'gameOver', score: s.score, round: s.round })
  }
}
