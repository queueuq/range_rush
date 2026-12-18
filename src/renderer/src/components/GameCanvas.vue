<template>
  <div class="field">
    <canvas ref="canvasRef" width="1280" height="720" @click="onClick"></canvas>

    <img
      v-for="t in targets"
      :key="t.id"
      :src="spriteFor(t.type)"
      class="target"
      :style="targetStyle(t)"
      alt=""
      draggable="false"
    />

    <!-- всплывающие очки над мишенями -->
    <div
      v-for="p in popups"
      :key="p.id"
      class="popup"
      :style="popupStyle(p)"
    >
      +{{ p.points }}
    </div>

    <img
      v-if="sparkVisible"
      :src="sparkle"
      class="spark"
      alt=""
      draggable="false"
    />

    <img
      :src="gun"
      class="gun"
      :class="{ recoil: gunRecoil }"
      alt=""
      draggable="false"
    />

    <img
      v-if="reloadVisible"
      :src="deagle"
      class="reload-gif"
      alt=""
      draggable="false"
    />

    <img
      :src="crosshair"
      class="crosshair"
      :style="crosshairStyle"
      alt=""
      draggable="false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { TARGET_SPECS, WORLD, depthScale } from '../game/config'
import type { Target } from '../game/engine'

import apple from '../assets/sprites/apple.gif'
import ban from '../assets/sprites/ban.gif'
import banana from '../assets/sprites/banana.gif'
import strawberry from '../assets/sprites/strawberry.gif'
import skeletonRun from '../assets/sprites/skeleton-run.gif'
import heal from '../assets/sprites/heal.gif'
import gun from '../assets/sprites/gun.png'
import sparkle from '../assets/sprites/sparkle.png'
import deagle from '../assets/sprites/deagle-mw-deagle.gif'

import bg from '../assets/stall/bg.png'
import curtains from '../assets/stall/curtains.png'
import curtains1 from '../assets/stall/curtains1.png'
import table from '../assets/stall/table.png'

import crosshair from '../assets/sprites/crosshair_white_large.png'

const props = defineProps<{
  targets: Target[]
  state: {
    phase: string
    reloading: boolean
    roundLeft: number
    ammo: number
  }
  engine: {
    shoot: (x: number, y: number) => boolean
    on?: (fn: (e: any) => void) => () => void
  }
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let raf = 0
let alive = true

const pointer = reactive({ x: WORLD.w / 2, y: WORLD.h / 2 })
const cam = reactive({ zoom: 1, ox: 0, oy: 0 })
let targetZoom = 1
let shake = 0

const reloadVisible = computed(() => props.state.reloading)

const gunRecoil = ref(false)
const sparkVisible = ref(false)
let sparkTimer = 0
let recoilTimer = 0

// всплывающие очки
interface Popup {
  id: number
  x: number
  y: number
  points: number
  born: number
}
const popups = reactive<Popup[]>([])
let popupId = 1

const crosshairStyle = computed(() => ({
  left: `${(pointer.x / WORLD.w) * 100}%`,
  top: `${(pointer.y / WORLD.h) * 100}%`
}))

function popupStyle(p: Popup) {
  const age = performance.now() - p.born
  const x = (p.x - WORLD.w / 2) * cam.zoom + WORLD.w / 2 + cam.ox
  const y = (p.y - WORLD.h / 2) * cam.zoom + WORLD.h / 2 + cam.oy - age * 0.04
  return {
    left: `${(x / WORLD.w) * 100}%`,
    top: `${(y / WORLD.h) * 100}%`
  }
}

const SPRITES: Record<string, string> = {
  normal: apple,
  fast: banana,
  small: strawberry,
  bonus: skeletonRun,
  penalty: ban,
  life: heal
}

const BG: Record<string, HTMLImageElement> = {}

function loadBg(name: string, src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image()
    img.src = src
    img.onload = () => {
      BG[name] = img
      resolve()
    }
    img.onerror = () => {
      console.warn('Не загрузился фон:', name, src)
      resolve()
    }
  })
}

function spriteFor(type: Target['type']): string {
  return SPRITES[type] ?? apple
}

function targetStyle(t: Target) {
  const r = TARGET_SPECS[t.type].radius * depthScale(t.y) * 2
  const x = (t.x - WORLD.w / 2) * cam.zoom + WORLD.w / 2 + cam.ox
  const y = (t.y - WORLD.h / 2) * cam.zoom + WORLD.h / 2 + cam.oy
  const rr = r * cam.zoom
  return {
    left: `${((x - rr) / WORLD.w) * 100}%`,
    top: `${((y - rr) / WORLD.h) * 100}%`,
    width: `${((rr * 2) / WORLD.w) * 100}%`,
    height: `${((rr * 2) / WORLD.h) * 100}%`
  }
}

function draw() {
  if (!alive || !ctx) return
  const c = ctx

  cam.zoom += (targetZoom - cam.zoom) * 0.5
  if (shake > 0) shake *= 0.85

  c.save()
  const cx = WORLD.w / 2 + cam.ox + (Math.random() - 0.5) * shake
  const cy = WORLD.h / 2 + cam.oy + (Math.random() - 0.5) * shake
  c.translate(cx, cy)
  c.scale(cam.zoom, cam.zoom)
  c.translate(-WORLD.w / 2, -WORLD.h / 2)

  if (BG.bg) {
    c.drawImage(BG.bg, 50, 50, WORLD.w, WORLD.h * 0.8)
  } else {
    c.fillStyle = '#000000'
    c.fillRect(0, 0, WORLD.w, WORLD.h)
  }

  if (BG.table) {
    const tw = WORLD.w
    const th = BG.table.height * 0.5
    c.drawImage(BG.table, 0, WORLD.h - th, tw, th)
  }

  if (BG.curtains) {
    const img = BG.curtains
    const h = WORLD.h * 1.2
    const w = img.width * 0.3
    c.drawImage(img, -50, 0, w, h)
    c.save()
    c.translate(WORLD.w, 0)
    c.scale(-1, 1)
    c.drawImage(img, -50, 0, w, h)
    c.restore()
  }

  if (BG.curtains1) {
    const cw = WORLD.w * 1.2
    const ch = BG.curtains1.height - 500
    c.drawImage(BG.curtains1, -100, -100, cw, ch)
  }

  c.restore()

  if (sparkTimer > 0) {
    sparkTimer -= 30
    if (sparkTimer <= 0) sparkVisible.value = false
  }
  if (recoilTimer > 0) {
    recoilTimer -= 16
    if (recoilTimer <= 0) gunRecoil.value = false
  }

  // чистим старые всплывашки
  const now = performance.now()
  for (let i = popups.length - 1; i >= 0; i--) {
    if (now - popups[i].born > 700) popups.splice(i, 1)
  }

  raf = requestAnimationFrame(draw)
}

function toWorld(e: MouseEvent) {
  const rect = (e.target as HTMLCanvasElement).getBoundingClientRect()
  let x = (e.clientX - rect.left) * (WORLD.w / rect.width)
  let y = (e.clientY - rect.top) * (WORLD.h / rect.height)
  x = (x - WORLD.w / 2 - cam.ox) / cam.zoom + WORLD.w / 2
  y = (y - WORLD.h / 2 - cam.oy) / cam.zoom + WORLD.h / 2
  return { x, y }
}

function onClick(e: MouseEvent) {
  const { x, y } = toWorld(e)
  pointer.x = x
  pointer.y = y

  // тряска и искра только если есть патроны и не идёт перезарядка
  if (props.state.ammo > 0 && !props.state.reloading) {
    shake = 6
    gunRecoil.value = true
    recoilTimer = 120
    sparkVisible.value = true
    sparkTimer = 300
  }

  props.engine.shoot(x, y)
}

function onMove(e: MouseEvent) {
  const { x, y } = toWorld(e)
  pointer.x = x
  pointer.y = y

  const nx = (pointer.x / WORLD.w - 0.5) * 2
  const ny = (pointer.y / WORLD.h - 0.5) * 2
  cam.ox += (-nx * 20 - cam.ox) * 0.05
  cam.oy += (-ny * 20 - cam.oy) * 0.05
}

watch(
  () => props.state.phase,
  (phase) => {
    targetZoom = phase === 'playing' ? 1.08 : 1
  }
)

let offHit: (() => void) | null = null

onMounted(async () => {
  if (!canvasRef.value) return
  ctx = canvasRef.value.getContext('2d')
  canvasRef.value.addEventListener('mousemove', onMove)

  // слушаем попадания
  if (props.engine.on) {
    offHit = props.engine.on((e: any) => {
      if (e.kind === 'hit') {
        popups.push({
          id: popupId++,
          x: e.target.x,
          y: e.target.y,
          points: e.points,
          born: performance.now()
        })
      }
    })
  }

  await Promise.all([
    loadBg('bg', bg),
    loadBg('table', table),
    loadBg('curtains', curtains),
    loadBg('curtains1', curtains1)
  ])
  raf = requestAnimationFrame(draw)
})

onUnmounted(() => {
  alive = false
  cancelAnimationFrame(raf)
  canvasRef.value?.removeEventListener('mousemove', onMove)
  offHit?.()
})
</script>

<style scoped>
@font-face {
  font-family: 'Pixelify Sans';
  src: url('../assets/font/PixelifySans-Regular.ttf') format('truetype');
  font-weight: 400;
  font-display: swap;
}
.field {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: none;
}
.target {
  position: absolute;
  pointer-events: none;
  user-select: none;
  transform: translateZ(0);
  z-index: 1;
}
.popup {
  position: absolute;
  transform: translate(-50%, -50%);
  color: #ffd700;
  font-size: 28px;
  font-weight: bold;
  text-shadow: 0 2px 0 #b30505;
  pointer-events: none;
  user-select: none;
  z-index: 3;
  font-family: 'Pixelify Sans', monospace;
}
.spark {
  position: absolute;
  left: 50%;
  top: 79%;
  width: 120px;
  height: 120px;
  transform: translate(-50%, -50%);
  pointer-events: none;
  user-select: none;
  z-index: 2;
}
.gun {
  position: absolute;
  left: 50%;
  bottom: -10px;
  width: 180px;
  height: auto;
  transform: translateX(-50%);
  pointer-events: none;
  user-select: none;
  z-index: 5;
  transition: transform 0.05s;
}
.gun.recoil {
  transform: translateX(-50%) translateY(12px) rotate(2deg);
}
.reload-gif {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 300px;
  height: 200px;
  transform: translate(-50%, -50%);
  pointer-events: none;
  user-select: none;
  z-index: 20;
}
.crosshair {
  position: absolute;
  width: 48px;
  height: 48px;
  transform: translate(-50%, -50%);
  pointer-events: none;
  user-select: none;
  z-index: 10;
}
</style>
