/**
 * MetalFlow — 液态金属 WebGL 效果
 * ====================================
 *
 * 用法:
 *   import { applyMetalFlowLogo, applyMetalFlowBackground } from './metal-flow.js'
 *
 *   // 1. Logo 转液态金属
 *   const mf = await applyMetalFlowLogo('#my-container', '/logo.svg', { speed: 0.3 })
 *   mf.setParams({ refraction: 0.02 })
 *   mf.destroy()
 *
 *   // 2. 液态金属背景
 *   const mf = applyMetalFlowBackground('#my-container', { speed: 0.15, patternScale: 3.5 })
 *   mf.destroy()
 *
 * 依赖: npm install three
 */

import * as THREE from 'three';

// ═══════════════════════════════════════════════════════
//  着色器源码
// ═══════════════════════════════════════════════════════

const vertexShaderSource = /* glsl */ `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShaderSource = /* glsl */ `
precision mediump float;
varying vec2 vUv;

uniform sampler2D u_image_texture;
uniform float u_time;
uniform float u_ratio;
uniform float u_img_ratio;
uniform float u_patternScale;
uniform float u_refraction;
uniform float u_edge;
uniform float u_patternBlur;
uniform float u_liquid;
uniform float u_mode;       // 0 = logo, 1 = background

#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1;
    i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
}

vec2 get_img_uv() {
    vec2 img_uv = vUv;
    img_uv -= 0.5;
    img_uv *= (1.0 / 0.65);
    if (u_ratio > u_img_ratio) {
        img_uv.x = img_uv.x * u_ratio / u_img_ratio;
    } else {
        img_uv.y = img_uv.y * u_img_ratio / u_ratio;
    }
    img_uv += 0.5;
    return img_uv;
}

vec2 rotate(vec2 uv, float th) {
    return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv;
}

float get_color_channel(float c1, float c2, float stripe_p, vec3 w, float extra_blur, float b) {
    float ch = c2;
    float border = 0.0;
    float blur = u_patternBlur + extra_blur;

    ch = mix(ch, c1, smoothstep(0.0, blur, stripe_p));

    border = w[0];
    ch = mix(ch, c2, smoothstep(border - blur, border + blur, stripe_p));

    b = smoothstep(0.2, 0.8, b);
    border = w[0] + 0.4 * (1.0 - b) * w[1];
    ch = mix(ch, c1, smoothstep(border - blur, border + blur, stripe_p));

    border = w[0] + 0.5 * (1.0 - b) * w[1];
    ch = mix(ch, c2, smoothstep(border - blur, border + blur, stripe_p));

    border = w[0] + w[1];
    ch = mix(ch, c1, smoothstep(border - blur, border + blur, stripe_p));

    float gradient_t = (stripe_p - w[0] - w[1]) / w[2];
    float gradient = mix(c1, c2, smoothstep(0.0, 1.0, gradient_t));
    ch = mix(ch, gradient, smoothstep(border - blur, border + blur, stripe_p));

    return ch;
}

float get_img_frame_alpha(vec2 uv, float img_frame_width) {
    float img_frame_alpha = smoothstep(0.0, img_frame_width, uv.x) * smoothstep(1.0, 1.0 - img_frame_width, uv.x);
    img_frame_alpha *= smoothstep(0.0, img_frame_width, uv.y) * smoothstep(1.0, 1.0 - img_frame_width, uv.y);
    return img_frame_alpha;
}

void main() {
    vec2 uv = vUv;
    uv.x *= u_ratio;

    float diagonal = uv.x - uv.y;
    float t = 0.001 * u_time;

    // ── 公共：条纹颜色 ──
    vec3 color1 = vec3(0.98, 0.98, 1.0);
    vec3 color2 = vec3(0.1, 0.1, 0.1 + 0.1 * smoothstep(0.7, 1.3, uv.x + uv.y));

    float edge;
    float opacity = 1.0;

    // ── 模式分支 ──
    if (u_mode < 0.5) {
        // ══ Logo 模式：从纹理读取边缘 ══
        vec2 img_uv = get_img_uv();
        vec4 img = texture2D(u_image_texture, img_uv);

        edge = img.r;

        float edgeGradient = length(vec2(dFdx(edge), dFdy(edge)));
        float featherWidth = u_edge * 0.3;
        float smoothEdge = smoothstep(
            0.9 - featherWidth - 0.5 * u_edge,
            1.0 - 0.5 * u_edge,
            edge + edgeGradient * featherWidth * 3.0
        );
        opacity = 1.0 - smoothEdge;
        opacity *= get_img_frame_alpha(img_uv, 0.01);
    } else {
        // ══ Background 模式：全屏条纹 + 暗角 ══
        edge = 0.8;
        opacity = 1.0;
        opacity *= smoothstep(0.0, 0.15, uv.x) * smoothstep(1.0, 0.85, uv.x);
        opacity *= smoothstep(0.0, 0.15, uv.y) * smoothstep(1.0, 0.85, uv.y);
    }

    // ── 公共：噪波 & 液体扭曲 ──
    vec2 grad_uv = uv;
    grad_uv -= 0.5;

    float dist = length(grad_uv + vec2(0.0, 0.2 * diagonal));
    grad_uv = rotate(grad_uv, (0.25 - 0.2 * diagonal) * PI);

    float bulge = pow(1.8 * dist, 1.2);
    bulge = 1.0 - bulge;
    bulge *= pow(uv.y, 0.3);

    float cycle_width = u_patternScale;

    float thin_strip_1_ratio = 0.12 / cycle_width * (1.0 - 0.4 * bulge);
    float thin_strip_2_ratio = 0.07 / cycle_width * (1.0 + 0.4 * bulge);
    float wide_strip_ratio = 1.0 - thin_strip_1_ratio - thin_strip_2_ratio;

    float thin_strip_1_width = cycle_width * thin_strip_1_ratio;
    float thin_strip_2_width = cycle_width * thin_strip_2_ratio;

    float noise = snoise(uv - t);
    edge += (1.0 - edge) * u_liquid * noise;

    float refr = 0.0;
    refr += (1.0 - bulge);
    refr = clamp(refr, 0.0, 1.0);

    float dir = grad_uv.x;
    dir += diagonal;
    dir -= 2.0 * noise * diagonal * (smoothstep(0.0, 1.0, edge) * smoothstep(1.0, 0.0, edge));

    bulge *= clamp(pow(uv.y, 0.1), 0.3, 1.0);
    dir *= (0.1 + (1.1 - edge) * bulge);
    dir *= smoothstep(1.0, 0.7, edge);

    dir += 0.18 * (smoothstep(0.1, 0.2, uv.y) * smoothstep(0.4, 0.2, uv.y));
    dir += 0.03 * (smoothstep(0.1, 0.2, 1.0 - uv.y) * smoothstep(0.4, 0.2, 1.0 - uv.y));

    dir *= (0.5 + 0.5 * pow(uv.y, 2.0));
    dir *= cycle_width;
    dir -= t;

    float refr_r = refr;
    refr_r += 0.03 * bulge * noise;
    float refr_b = 1.3 * refr;

    refr_r += 5.0 * (smoothstep(-0.1, 0.2, uv.y) * smoothstep(0.5, 0.1, uv.y)) * (smoothstep(0.4, 0.6, bulge) * smoothstep(1.0, 0.4, bulge));
    refr_r -= diagonal;

    refr_b += (smoothstep(0.0, 0.4, uv.y) * smoothstep(0.8, 0.1, uv.y)) * (smoothstep(0.4, 0.6, bulge) * smoothstep(0.8, 0.4, bulge));
    refr_b -= 0.2 * edge;

    refr_r *= u_refraction;
    refr_b *= u_refraction;

    vec3 w = vec3(thin_strip_1_width, thin_strip_2_width, wide_strip_ratio);
    w[1] -= 0.02 * smoothstep(0.0, 1.0, edge + bulge);

    float stripe_r = mod(dir + refr_r, 1.0);
    float r = get_color_channel(color1.r, color2.r, stripe_r, w, 0.02 + 0.03 * u_refraction * bulge, bulge);
    float stripe_g = mod(dir, 1.0);
    float g = get_color_channel(color1.g, color2.g, stripe_g, w, 0.01 / (1.0 - diagonal), bulge);
    float stripe_b = mod(dir - refr_b, 1.0);
    float b = get_color_channel(color1.b, color2.b, stripe_b, w, 0.01, bulge);

    vec3 color = vec3(r, g, b);
    color *= opacity;

    gl_FragColor = vec4(color, opacity);
}
`;

// ═══════════════════════════════════════════════════════
//  默认参数
// ═══════════════════════════════════════════════════════

const LOGO_DEFAULTS = {
    speed: 0.3,
    patternScale: 2.0,
    refraction: 0.015,
    edge: 0.4,
    liquid: 0.07,
    patternBlur: 0.005,
};

const BACKGROUND_DEFAULTS = {
    speed: 0.15,
    patternScale: 3.5,
    refraction: 0.02,
    liquid: 0.06,
    patternBlur: 0.008,
};

// ═══════════════════════════════════════════════════════
//  MetalFlow 引擎类
// ═══════════════════════════════════════════════════════

class MetalFlow {
    /**
     * @param {HTMLElement} container  - 容器元素
     * @param {'logo'|'background'} mode
     * @param {object} options         - 参数覆盖
     */
    constructor(container, mode, options = {}) {
        if (!(container instanceof HTMLElement)) {
            throw new Error('[MetalFlow] container must be a DOM element');
        }

        this._container = container;
        this._mode = mode;
        this._rafId = null;

        // 合并默认参数
        const defaults = mode === 'logo' ? LOGO_DEFAULTS : BACKGROUND_DEFAULTS;
        const params = { ...defaults, ...options };
        this._speed = params.speed;
        this._params = {
            patternScale: params.patternScale,
            refraction: params.refraction,
            edge: params.edge ?? 0.4,
            liquid: params.liquid,
            patternBlur: params.patternBlur,
        };

        // 创建 canvas
        this._canvas = document.createElement('canvas');
        this._canvas.style.display = 'block';
        this._canvas.style.width = '100%';
        this._canvas.style.height = '100%';
        this._container.appendChild(this._canvas);

        // 初始化 Three.js
        this._initThree();
        this._initResizeObserver();

        // 立即 resize 一次
        this._resize();
    }

    // ── Three.js 初始化 ──

    _initThree() {
        const pixelRatio = Math.min(window.devicePixelRatio, 2);

        this._renderer = new THREE.WebGLRenderer({
            canvas: this._canvas,
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance',
        });
        this._renderer.setPixelRatio(pixelRatio);
        this._renderer.setClearColor(0x000000, 0);

        this._scene = new THREE.Scene();
        this._camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

        this._geometry = new THREE.PlaneGeometry(2, 2);

        // 为 background 模式准备一个 dummy 纹理（不会被采样，但避免 WebGL 警告）
        const dummyCanvas = document.createElement('canvas');
        dummyCanvas.width = 2;
        dummyCanvas.height = 2;
        this._dummyTexture = new THREE.CanvasTexture(dummyCanvas);
        this._dummyTexture.needsUpdate = true;

        this._material = new THREE.ShaderMaterial({
            uniforms: {
                u_image_texture: { value: this._dummyTexture },
                u_time: { value: 0 },
                u_ratio: { value: 1.0 },
                u_img_ratio: { value: 1.0 },
                u_patternScale: { value: this._params.patternScale },
                u_refraction: { value: this._params.refraction },
                u_edge: { value: this._params.edge },
                u_patternBlur: { value: this._params.patternBlur },
                u_liquid: { value: this._params.liquid },
                u_mode: { value: this._mode === 'background' ? 1.0 : 0.0 },
            },
            vertexShader: vertexShaderSource,
            fragmentShader: fragmentShaderSource,
            transparent: true,
        });

        this._mesh = new THREE.Mesh(this._geometry, this._material);
        this._scene.add(this._mesh);
    }

    // ── 尺寸响应 ──

    _initResizeObserver() {
        this._resizeObserver = new ResizeObserver(() => this._resize());
        this._resizeObserver.observe(this._container);
    }

    _resize() {
        const rect = this._container.getBoundingClientRect();
        const w = rect.width || 1;
        const h = rect.height || 1;

        this._renderer.setSize(w, h, false);
        this._material.uniforms.u_ratio.value = w / h;
    }

    // ── 动画循环 ──

    _animate = () => {
        this._rafId = requestAnimationFrame(this._animate);
        this._material.uniforms.u_time.value += this._speed;
        this._renderer.render(this._scene, this._camera);
    };

    // ── 公开方法 ──

    /** 加载图片（仅 logo 模式） */
    async loadImage(src) {
        if (this._mode !== 'logo') return;

        const img = await new Promise((resolve, reject) => {
            const el = new Image();
            el.crossOrigin = 'anonymous';
            el.onload = () => resolve(el);
            el.onerror = reject;
            el.src = src;
        });

        // 创建纹理画布（固定内部分辨率，保证边缘检测质量）
        const texSize = 1024;
        const texCanvas = document.createElement('canvas');
        texCanvas.width = texSize;
        texCanvas.height = texSize;
        const ctx = texCanvas.getContext('2d');

        // 白底
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, texSize, texSize);

        // 居中绘制图片
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;
        const imgRatio = iw / ih;
        let drawW, drawH;
        if (imgRatio > 1) {
            drawW = texSize;
            drawH = texSize / imgRatio;
        } else {
            drawH = texSize;
            drawW = texSize * imgRatio;
        }
        const dx = (texSize - drawW) / 2;
        const dy = (texSize - drawH) / 2;
        ctx.drawImage(img, dx, dy, drawW, drawH);

        // 传入着色器
        if (this._texture) this._texture.dispose();
        this._texture = new THREE.CanvasTexture(texCanvas);
        this._texture.needsUpdate = true;
        this._material.uniforms.u_image_texture.value = this._texture;
        this._material.uniforms.u_img_ratio.value = iw / ih;
    }

    /** 开始动画 */
    start() {
        if (this._rafId) return; // 已在运行
        this._rafId = requestAnimationFrame(this._animate);
    }

    /** 运行时调参 */
    setParams(params) {
        const u = this._material.uniforms;
        if (params.speed !== undefined) this._speed = params.speed;
        if (params.patternScale !== undefined) u.u_patternScale.value = params.patternScale;
        if (params.refraction !== undefined) u.u_refraction.value = params.refraction;
        if (params.edge !== undefined) u.u_edge.value = params.edge;
        if (params.liquid !== undefined) u.u_liquid.value = params.liquid;
        if (params.patternBlur !== undefined) u.u_patternBlur.value = params.patternBlur;
    }

    /** 销毁实例 */
    destroy() {
        if (this._rafId) {
            cancelAnimationFrame(this._rafId);
            this._rafId = null;
        }
        this._resizeObserver?.disconnect();
        this._renderer?.dispose();
        this._geometry?.dispose();
        this._material?.dispose();
        this._texture?.dispose();
        this._dummyTexture?.dispose();
        if (this._canvas && this._canvas.parentNode) {
            this._canvas.parentNode.removeChild(this._canvas);
        }
    }
}

// ═══════════════════════════════════════════════════════
//  公开 API
// ═══════════════════════════════════════════════════════

/**
 * 将 logo 图片转为液态金属动画
 *
 * @param {string|HTMLElement} elementOrId  - 容器元素或 id
 * @param {string}             imageUrl     - logo 图片 URL
 * @param {object}             [options]    - 参数覆盖
 * @param {number} [options.speed=0.3]
 * @param {number} [options.patternScale=2.0]
 * @param {number} [options.refraction=0.015]
 * @param {number} [options.edge=0.4]
 * @param {number} [options.liquid=0.07]
 * @param {number} [options.patternBlur=0.005]
 * @returns {Promise<MetalFlow>}
 */
export async function applyMetalFlowLogo(elementOrId, imageUrl, options = {}) {
    const container = typeof elementOrId === 'string'
        ? document.getElementById(elementOrId)
        : elementOrId;

    if (!container) throw new Error(`[MetalFlow] container not found: ${elementOrId}`);

    const mf = new MetalFlow(container, 'logo', options);
    await mf.loadImage(imageUrl);
    mf.start();
    return mf;
}

/**
 * 创建全屏液态金属条纹背景
 *
 * @param {string|HTMLElement} elementOrId  - 容器元素或 id
 * @param {object}             [options]    - 参数覆盖
 * @param {number} [options.speed=0.15]
 * @param {number} [options.patternScale=3.5]
 * @param {number} [options.refraction=0.02]
 * @param {number} [options.liquid=0.06]
 * @param {number} [options.patternBlur=0.008]
 * @returns {MetalFlow}
 */
export function applyMetalFlowBackground(elementOrId, options = {}) {
    const container = typeof elementOrId === 'string'
        ? document.getElementById(elementOrId)
        : elementOrId;

    if (!container) throw new Error(`[MetalFlow] container not found: ${elementOrId}`);

    const mf = new MetalFlow(container, 'background', options);
    mf.start();
    return mf;
}
