# 🫗 InstantMetalFlow

[English](README.md) | 简体中文

> **一个函数，一键液态金属。**
> 
> 原始项目 by [Saganaki22](https://github.com/Saganaki22/MetalFlow)。本项目为模块化重构版本——保留着色器核心，将 UI 剥离为可复用 API。

```js
import { applyMetalFlowLogo, applyMetalFlowBackground } from 'metal-flow.js'

// Logo → 液态金属
await applyMetalFlowLogo('#container', '/logo.svg')

// 全屏液态金属背景
applyMetalFlowBackground('#hero')
```

![demo](docs/demo.webp)

---

## 这是什么

基于 WebGL 的液态金属特效。铬色条纹沿 logo 边缘流动，也可铺满整个背景。无需配置，一个调用即可运行。

## 安装

```bash
npm install three
```

将 `metal-flow.js` 复制到项目中即可。

## API

### `applyMetalFlowLogo(container, imageUrl, options?)`

将 logo 图片转为液态金属动画。着色器自动检测图片边缘，沿轮廓渲染金属条纹。

```js
const mf = await applyMetalFlowLogo('#my-logo', '/logo.svg', {
  speed: 0.3,
  refraction: 0.015,
  edge: 0.4,
})

// 运行时调参
mf.setParams({ speed: 0.5, liquid: 0.1 })

// 销毁
mf.destroy()
```

| 参数 | 默认值 | 范围 | 作用 |
|------|--------|------|------|
| `speed` | `0.3` | 0–0.5 | 动画速度 |
| `patternScale` | `2.0` | 0.5–5 | 条纹尺寸 |
| `refraction` | `0.015` | 0–0.03 | 金属折射光泽 |
| `edge` | `0.4` | 0–1 | 边缘羽化 |
| `liquid` | `0.07` | 0–0.2 | 液体流动强度 |
| `patternBlur` | `0.005` | 0–0.02 | 条纹柔和度 |

### `applyMetalFlowBackground(container, options?)`

在容器内铺满流动液态金属条纹。无需图片。

```js
const mf = applyMetalFlowBackground('#hero', {
  speed: 0.15,
  patternScale: 3.5,
})

mf.setParams({ speed: 0.2 })
mf.destroy()
```

| 参数 | 默认值 | 范围 | 作用 |
|------|--------|------|------|
| `speed` | `0.15` | 0–0.5 | 动画速度 |
| `patternScale` | `3.5` | 0.5–5 | 条纹尺寸 |
| `refraction` | `0.02` | 0–0.03 | 金属折射光泽 |
| `liquid` | `0.06` | 0–0.2 | 液体流动强度 |
| `patternBlur` | `0.008` | 0–0.02 | 条纹柔和度 |

## Vue 示例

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

## React 示例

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

## 原理

Three.js + 自定义 GLSL 片段着色器。Logo 模式：图片 → 纹理 → 边缘检测（`dFdx`/`dFdy`）→ 边缘处渲染金属条纹。背景模式：条纹铺满全屏，四周带暗角。两种模式均使用 Simplex 噪声实现有机液体扭曲，通过 RGB 通道分离产生色散折射效果。

## License

MIT
