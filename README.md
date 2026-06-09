# 🫗 InstantMetalFlow

English | [简体中文](README_zh.md)

> **One function. Instant liquid metal.**
> 
> Original project by [Saganaki22](https://github.com/Saganaki22/MetalFlow). This is a refactored module version — shader core preserved, UI decoupled into a reusable API.


```js
import { applyMetalFlowLogo, applyMetalFlowBackground } from 'metal-flow.js'

// Turn a logo into liquid metal
await applyMetalFlowLogo('#container', '/logo.svg')

// Full-screen liquid metal background
applyMetalFlowBackground('#hero')
```

![demo](docs/demo.webp)

---

## Why

WebGL-powered liquid metal effect. Chrome-like stripes flow across your logo edges or fill a background. No setup, no boilerplate — one call and it runs.

## Install

```bash
npm install three
```

Copy `metal-flow.js` into your project. That's it.

## API

### `applyMetalFlowLogo(container, imageUrl, options?)`

Turns a logo image into a liquid metal animation. The shader detects edges in the image and renders metallic stripes along the contours.

```js
const mf = await applyMetalFlowLogo('#my-logo', '/logo.svg', {
  speed: 0.3,
  refraction: 0.015,
  edge: 0.4,
})

// Tweak at runtime
mf.setParams({ speed: 0.5, liquid: 0.1 })

// Clean up
mf.destroy()
```

| Option | Default | Range | What it does |
|--------|---------|-------|--------------|
| `speed` | `0.3` | 0–0.5 | Animation speed |
| `patternScale` | `2.0` | 0.5–5 | Stripe size |
| `refraction` | `0.015` | 0–0.03 | Metallic sheen |
| `edge` | `0.4` | 0–1 | Edge feathering |
| `liquid` | `0.07` | 0–0.2 | Flow intensity |
| `patternBlur` | `0.005` | 0–0.02 | Stripe smoothness |

### `applyMetalFlowBackground(container, options?)`

Fills the container with flowing liquid metal stripes. No image needed.

```js
const mf = applyMetalFlowBackground('#hero', {
  speed: 0.15,
  patternScale: 3.5,
})

mf.setParams({ speed: 0.2 })
mf.destroy()
```

| Option | Default | Range | What it does |
|--------|---------|-------|--------------|
| `speed` | `0.15` | 0–0.5 | Animation speed |
| `patternScale` | `3.5` | 0.5–5 | Stripe size |
| `refraction` | `0.02` | 0–0.03 | Metallic sheen |
| `liquid` | `0.06` | 0–0.2 | Flow intensity |
| `patternBlur` | `0.008` | 0–0.02 | Stripe smoothness |

## Vue example

```vue
<script setup>
import { onMounted, onUnmounted } from 'vue'
import { applyMetalFlowLogo, applyMetalFlowBackground } from './metal-flow.js'
import logoUrl from './assets/logo.svg'

let logoMf, bgMf

onMounted(async () => {
  logoMf = await applyMetalFlowLogo('#logo-box', logoUrl)
  bgMf = applyMetalFlowBackground('#bg-box')
})

onUnmounted(() => {
  logoMf?.destroy()
  bgMf?.destroy()
})
</script>

<template>
  <div id="logo-box" style="width:300px;height:300px;background:#000" />
  <div id="bg-box" style="width:100vw;height:100vh;background:#111" />
</template>
```

## React example

```jsx
import { useEffect, useRef } from 'react'
import { applyMetalFlowLogo } from './metal-flow.js'

export default function Logo({ src }) {
  const ref = useRef(null)
  const mfRef = useRef(null)

  useEffect(() => {
    applyMetalFlowLogo(ref.current, src).then(mf => { mfRef.current = mf })
    return () => mfRef.current?.destroy()
  }, [src])

  return <div ref={ref} style={{ width: 300, height: 300, background: '#000' }} />
}
```

## How it works

Three.js + custom GLSL fragment shader. Logo mode: image → texture → edge detection (`dFdx`/`dFdy`) → metallic stripes at edges. Background mode: stripes fill the entire canvas with a soft vignette. Both use simplex noise for organic liquid distortion and RGB channel separation for chromatic refraction.

## License

MIT
