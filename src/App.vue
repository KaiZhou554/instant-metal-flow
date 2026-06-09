<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { applyMetalFlowLogo, applyMetalFlowBackground } from './metal-flow.js'
import logoUrl from './assets/logo.svg'

// ── 实例引用 ──
const logoMf = ref(null)
const bgMf = ref(null)

// ── DOM 容器 ──
const logoContainer = ref(null)
const bgContainer = ref(null)

// ── Logo 参数 ──
const logoParams = ref({
  speed: 0.3,
  patternScale: 2.0,
  refraction: 0.015,
  edge: 0.4,
  liquid: 0.07,
  patternBlur: 0.005,
})

// ── Background 参数 ──
const bgParams = ref({
  speed: 0.15,
  patternScale: 3.5,
  refraction: 0.02,
  liquid: 0.06,
  patternBlur: 0.008,
})

// ── 挂载 ──
onMounted(async () => {
  logoMf.value = await applyMetalFlowLogo(logoContainer.value, logoUrl, logoParams.value)
  bgMf.value = applyMetalFlowBackground(bgContainer.value, bgParams.value)
})

// ── 销毁 ──
onUnmounted(() => {
  logoMf.value?.destroy()
  bgMf.value?.destroy()
})

// ── 调参 ──
function updateLogoParams(key, value) {
  logoParams.value[key] = value
  logoMf.value?.setParams({ [key]: value })
}

function updateBgParams(key, value) {
  bgParams.value[key] = value
  bgMf.value?.setParams({ [key]: value })
}
</script>

<template>
  <div class="min-h-screen bg-[#0a0a0b]">
    <!-- 顶部标题栏 -->
    <header class="py-6 px-6 border-b border-white/10">
      <h1 class="text-2xl font-bold tracking-tight">
        <span class="text-white/60">Metal</span><span class="text-white">Flow</span>
      </h1>
      <p class="text-sm text-white/40 mt-1">液态金属 WebGL 效果演示</p>
    </header>

    <div class="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-2 gap-8">

      <!-- ═══════ Logo 模式 ═══════ -->
      <section class="space-y-4">
        <h2 class="text-lg font-semibold text-white/80">
          applyMetalFlowLogo
          <span class="text-xs text-white/30 ml-2 font-normal">logo → 液态金属</span>
        </h2>

        <!-- 容器 -->
        <div
          ref="logoContainer"
          class="relative w-full aspect-square rounded-xl overflow-hidden bg-[#111] border border-white/5"
        />

        <!-- 控制面板 -->
        <div class="grid grid-cols-2 gap-3 bg-white/3 rounded-lg p-4">
          <label class="flex flex-col gap-1">
            <span class="text-xs text-white/50">Speed <span class="text-white/30">{{ logoParams.speed.toFixed(2) }}</span></span>
            <input type="range" :min="0" :max="0.5" :step="0.01" :value="logoParams.speed"
              @input="updateLogoParams('speed', +$event.target.value)"
              class="w-full h-1 accent-white" />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs text-white/50">Scale <span class="text-white/30">{{ logoParams.patternScale.toFixed(1) }}</span></span>
            <input type="range" :min="0.5" :max="5" :step="0.1" :value="logoParams.patternScale"
              @input="updateLogoParams('patternScale', +$event.target.value)"
              class="w-full h-1 accent-white" />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs text-white/50">Refraction <span class="text-white/30">{{ logoParams.refraction.toFixed(3) }}</span></span>
            <input type="range" :min="0" :max="0.03" :step="0.001" :value="logoParams.refraction"
              @input="updateLogoParams('refraction', +$event.target.value)"
              class="w-full h-1 accent-white" />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs text-white/50">Edge <span class="text-white/30">{{ logoParams.edge.toFixed(2) }}</span></span>
            <input type="range" :min="0" :max="1" :step="0.01" :value="logoParams.edge"
              @input="updateLogoParams('edge', +$event.target.value)"
              class="w-full h-1 accent-white" />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs text-white/50">Liquid <span class="text-white/30">{{ logoParams.liquid.toFixed(3) }}</span></span>
            <input type="range" :min="0" :max="0.2" :step="0.001" :value="logoParams.liquid"
              @input="updateLogoParams('liquid', +$event.target.value)"
              class="w-full h-1 accent-white" />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs text-white/50">Blur <span class="text-white/30">{{ logoParams.patternBlur.toFixed(3) }}</span></span>
            <input type="range" :min="0" :max="0.02" :step="0.001" :value="logoParams.patternBlur"
              @input="updateLogoParams('patternBlur', +$event.target.value)"
              class="w-full h-1 accent-white" />
          </label>
        </div>
      </section>

      <!-- ═══════ Background 模式 ═══════ -->
      <section class="space-y-4">
        <h2 class="text-lg font-semibold text-white/80">
          applyMetalFlowBackground
          <span class="text-xs text-white/30 ml-2 font-normal">全屏条纹背景</span>
        </h2>

        <!-- 容器 -->
        <div
          ref="bgContainer"
          class="relative w-full aspect-square rounded-xl overflow-hidden border border-white/5"
          style="background: #111;"
        />

        <!-- 控制面板 -->
        <div class="grid grid-cols-2 gap-3 bg-white/3 rounded-lg p-4">
          <label class="flex flex-col gap-1">
            <span class="text-xs text-white/50">Speed <span class="text-white/30">{{ bgParams.speed.toFixed(2) }}</span></span>
            <input type="range" :min="0" :max="0.5" :step="0.01" :value="bgParams.speed"
              @input="updateBgParams('speed', +$event.target.value)"
              class="w-full h-1 accent-white" />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs text-white/50">Scale <span class="text-white/30">{{ bgParams.patternScale.toFixed(1) }}</span></span>
            <input type="range" :min="0.5" :max="5" :step="0.1" :value="bgParams.patternScale"
              @input="updateBgParams('patternScale', +$event.target.value)"
              class="w-full h-1 accent-white" />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs text-white/50">Refraction <span class="text-white/30">{{ bgParams.refraction.toFixed(3) }}</span></span>
            <input type="range" :min="0" :max="0.03" :step="0.001" :value="bgParams.refraction"
              @input="updateBgParams('refraction', +$event.target.value)"
              class="w-full h-1 accent-white" />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs text-white/50">Liquid <span class="text-white/30">{{ bgParams.liquid.toFixed(3) }}</span></span>
            <input type="range" :min="0" :max="0.2" :step="0.001" :value="bgParams.liquid"
              @input="updateBgParams('liquid', +$event.target.value)"
              class="w-full h-1 accent-white" />
          </label>
          <label class="flex flex-col gap-1">
            <span class="text-xs text-white/50">Blur <span class="text-white/30">{{ bgParams.patternBlur.toFixed(3) }}</span></span>
            <input type="range" :min="0" :max="0.02" :step="0.001" :value="bgParams.patternBlur"
              @input="updateBgParams('patternBlur', +$event.target.value)"
              class="w-full h-1 accent-white" />
          </label>
        </div>
      </section>

    </div>

    <!-- 底部 -->
    <footer class="py-8 text-center text-xs text-white/20">
      MetalFlow — MIT License
    </footer>
  </div>
</template>
