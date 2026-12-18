import { reactive, onMounted, onUnmounted } from 'vue'
import { GameEngine } from '../game/engine'

export function useGameEngine() {
  const engine = new GameEngine()

  const state = reactive({
    phase: engine.state.phase,
    lives: engine.state.lives,
    ammo: engine.state.ammo,
    reloading: engine.state.reloading,
    reloadLeft: engine.state.reloadLeft,
    score: engine.state.score,
    round: engine.state.round,
    threshold: engine.state.threshold,
    roundLeft: engine.state.roundLeft,
    chargeLeft: engine.state.chargeLeft,
    breakLeft: engine.state.breakLeft,
    multLeft: engine.state.multLeft,
    targets: engine.state.targets
  })

  let raf = 0
  let last = performance.now()
  let alive = true

  function loop(now: number) {
    if (!alive) return
    const dt = Math.min((now - last) / 1000, 0.1)
    last = now
    engine.update(dt)

    const s = engine.state
    state.phase = s.phase
    state.lives = s.lives
    state.ammo = s.ammo
    state.reloading = s.reloading
    state.reloadLeft = s.reloadLeft
    state.score = s.score
    state.round = s.round
    state.threshold = s.threshold
    state.roundLeft = s.roundLeft
    state.chargeLeft = s.chargeLeft
    state.breakLeft = s.breakLeft
    state.multLeft = s.multLeft
    state.targets = s.targets

    raf = requestAnimationFrame(loop)
  }

  onMounted(() => {
    last = performance.now()
    raf = requestAnimationFrame(loop)
  })

  onUnmounted(() => {
    alive = false
    cancelAnimationFrame(raf)
  })

  return { state, engine }
}
