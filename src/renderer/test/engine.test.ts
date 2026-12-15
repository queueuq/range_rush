import { describe, it, expect } from 'vitest'
import { GameEngine } from '../src/game/engine'

function advance(engine: GameEngine, seconds: number) {
  const steps = Math.ceil(seconds / 0.05)
  for (let i = 0; i < steps; i++) {
    engine.update(0.05)
  }
}

describe('тесты', () => {
  
  it('при создании игры должно быть 5 жизней, 6 патронов и фаза idle', () => {
    const engine = new GameEngine()
    expect(engine.state.lives).toBe(5)
    expect(engine.state.ammo).toBe(6)
    expect(engine.state.phase).toBe('idle')
  })

  it('при старте игры фаза charging', () => {
    const engine = new GameEngine()
    engine.start()
    expect(engine.state.phase).toBe('charging')
  })

  it('после зарядки (1.5 сек) начинается 1 раунд с таймером 30 сек', () => {
    const engine = new GameEngine()
    engine.start()
    advance(engine, 1.6) 
    expect(engine.state.phase).toBe('playing')
    expect(engine.state.round).toBe(1)
    expect(engine.state.roundLeft).toBeGreaterThan(29)
  })

  it('при выстреле тратится патрон, при 0 патронов начинается перезарядка', () => {
    const engine = new GameEngine(() => 0.5) 
    engine.start()
    advance(engine, 1.6) 

    for (let i = 0; i < 6; i++) {
      engine.shoot(0, 0)
    }

    expect(engine.state.ammo).toBe(0)
    expect(engine.state.reloading).toBe(true)
  })

  it('не набран порог очков, - жизнь', () => {
    const engine = new GameEngine()
    engine.start()
    advance(engine, 1.6)
    advance(engine, 31) 
    expect(engine.state.lives).toBe(4)
    expect(engine.state.phase).toBe('break')
  })

  it('при потере всех жизней игра заканчивается', () => {
    const engine = new GameEngine()
    engine.start()
    advance(engine, 1.6)
    
    for (let i = 0; i < 5; i++) {
      advance(engine, 31)
      advance(engine, 2.5)
    }

    expect(engine.state.lives).toBe(0)
    expect(engine.state.phase).toBe('over')
  })

})