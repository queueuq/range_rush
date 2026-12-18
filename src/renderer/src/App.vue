<template>
  <div class="app">
    <GameCanvas :targets="state.targets" :state="state" :engine="engine" />
    <Hud :state="state" @open-leaderboard="showLeaderboard = true" />

    <div v-if="state.phase === 'idle'" class="overlay">
      <button @click="start">Играть</button>
    </div>
    <div v-if="state.phase === 'charging'" class="overlay">
      <div>Зарядка… {{ state.chargeLeft.toFixed(1) }}с</div>
    </div>
    <div v-if="state.phase === 'break'" class="overlay">
      <div>Раунд {{ state.round + 1 }}</div>
    </div>
    <div v-if="state.phase === 'over'" class="overlay">
      <div>Конец. Счёт: {{ state.score }}</div>
      <button @click="restart">Ещё раз</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import GameCanvas from './components/GameCanvas.vue'
import Hud from './components/Hud.vue'
import { useGameEngine } from './composables/useGameEngine'

const { state, engine } = useGameEngine()
const showLeaderboard = ref(false)

function start() {
  engine.start()
}
function restart() {
  engine.reset()
  engine.start()
}
</script>

<style>
@font-face {
  font-family: 'Pixelify Sans';
  src: url('../assets/font/PixelifySans-Regular.ttf') format('truetype');
  font-weight: 400;
  font-display: swap;
}
html, body, #app {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #000;
}
.app {
  position: relative;
  width: 100vw;
  height: 100vh;
  background: #808080;
  overflow: hidden;
}
.overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: rgba(0, 0, 0, 0.5);
  color: #ffcc00;
  font-family: 'Pixelify Sans', monospace;
}
</style>
