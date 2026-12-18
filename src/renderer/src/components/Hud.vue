<template>
  <div class="hud">
    <!-- Левый верхний угол: кубок -->
    <button class="hud-cup" @click="$emit('open-leaderboard')">
      <img :src="cup" alt="cup" />
    </button>

    <!-- Правый верхний угол: аккаунт -->
    <button class="hud-account">
      <img :src="account" alt="account" />
    </button>

    <!-- Центр сверху: счёт -->
    <div class="hud-score">{{ String(state.score).padStart(6, '0') }}</div>

    <!-- Левая сторона: жизни -->
    <div class="hud-lives">
      <img
        v-for="i in 5"
        :key="i"
        :src="i <= state.lives ? heart : brokenHeart"
        class="hud-life"
        alt="life"
      />
    </div>

    <!-- Правая сторона: патроны -->
    <div class="hud-ammo">
      <img
        v-for="i in 6"
        :key="i"
        :src="spentShell"
        class="hud-ammo-item"
        :class="{ empty: i > state.ammo }"
        alt="ammo"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import cup from '../assets/sprites/cup.gif'
import heart from '../assets/sprites/heart.gif'
import brokenHeart from '../assets/sprites/broken_heart.gif'
import account from '../assets/sprites/skull-rotate.gif'
import spentShell from '../assets/sprites/spentshell.png'

defineProps<{
  state: {
    lives: number
    ammo: number
    score: number
    round: number
    threshold: number
    roundLeft: number
    multLeft: number
    reloading: boolean
  }
}>()

defineEmits<{ (e: 'open-leaderboard'): void }>()
</script>

<style scoped>
@font-face {
  font-family: 'Pixelify Sans';
  src: url('../assets/font/PixelifySans-Regular.ttf') format('truetype');
  font-weight: 400;
  font-display: swap;
}
.hud {
  position: absolute;
  inset: 0;
  pointer-events: none;
  font-family: 'Pixelify Sans', monospace;
  color: #fff;
}

.hud-cup {
  position: absolute;
  left: 16px;
  top: 16px;
  width: 100px;
  height: 100px;
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
  pointer-events: auto;
}
.hud-cup img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.hud-account {
  position: absolute;
  right: 16px;
  top: 16px;
  width: 100px;
  height: 100px;
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
  pointer-events: auto;
}
.hud-account img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.hud-score {
  position: absolute;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 36px;
  letter-spacing: 4px;
  text-shadow: 0 2px 0 #000;
}

.hud-lives {
  position: absolute;
  left: 16px;
  top: 200px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.hud-life {
  width: 32px;
  height: 32px;
  object-fit: contain;
}

.hud-ammo {
  position: absolute;
  right: 16px;
  top: 200px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.hud-ammo-item {
  width: 32px;
  height: 32px;
  object-fit: contain;
}
.hud-ammo-item.empty {
  opacity: 0.2;
}
</style>
