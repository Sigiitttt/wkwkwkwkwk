import * as THREE from 'three'
import { TrackedHand } from '@/types/hand'
import { extractHandFeatures } from '@/cv/geometry'
import { romanticSong } from '@/lib/romanticSong'
import {
  HEART_CENTER_Y,
  HoloGestureKey,
  HoloGestureMeshes,
  ISLAND_HALF_D,
  ISLAND_HALF_W,
  ISLAND_SWAY_AMP,
  ISLAND_SWAY_FREQ,
  ISLAND_TILT_X,
  createSculptedHeartGeometry,
  holoIslandMask,
  holoIslandRootDepth,
  holoIslandTopHeight,
} from '@/visual/holoGestureMeshes'

export interface AuroraHudState {
  activeCounts: number[]
  combo: 'none' | 'globe' | 'split' | 'weather'
  title: string
  subtitle: string
}

type GestureMode = HoloGestureKey

const PARTICLE_COUNT = 30000
const HEART_STAGE_COUNT = 12000

const SIMPLEX_NOISE_GLSL = /* glsl */ `
vec4 permute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0 / 7.0;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`

function hash3(x: number, y: number, z: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123
  return n - Math.floor(n)
}

function noise3(x: number, y: number, z: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z)
  const fx = x - ix, fy = y - iy, fz = z - iz
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), uz = fz * fz * (3 - 2 * fz)
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t
  const nx00 = lerp(hash3(ix, iy, iz), hash3(ix + 1, iy, iz), ux)
  const nx10 = lerp(hash3(ix, iy + 1, iz), hash3(ix + 1, iy + 1, iz), ux)
  const nx01 = lerp(hash3(ix, iy, iz + 1), hash3(ix + 1, iy, iz + 1), ux)
  const nx11 = lerp(hash3(ix, iy + 1, iz + 1), hash3(ix + 1, iy + 1, iz + 1), ux)
  return lerp(lerp(nx00, nx10, uy), lerp(nx01, nx11, uy), uz)
}

function fbm3(x: number, y: number, z: number): number {
  return (
    noise3(x, y, z) * 0.55 +
    noise3(x * 2.1 + 3.4, y * 2.1 - 1.5, z * 2.1 + 2.2) * 0.30 +
    noise3(x * 4.3 - 2.1, y * 4.3 + 4.4, z * 4.3 - 1.8) * 0.15
  )
}

/**
 * meta.x = sizeMultiplier (razor-fine micro-dots: 0.25..1.05)
 * meta.y = animFlag:
 *   0  = static / lyrics
 *   1  = ECLIPSE relativistic accretion disk (locked to buildEclipseRig)
 *   2  = slow orbital spin (EARTH / IDLE)
 *   3  = HEART sculptural breath & sway (locked to buildHeartRig)
 *   4  = VORTEX deep-space spiral galaxy differential spin (locked to buildVortexRig)
 *   5  = WAVE exact Landing AURORA Curl-Simplex quantum wave sphere
 *   6  = EARTH subtle orbital comet tracks
 *   7  = ISLAND glacier turntable lock (exact match to buildIslandRig)
 *   8  = SILK liquid-chrome knot laminar flow (exact match to buildSilkRig)
 *   9  = ISLAND slow drifting arctic frost motes + matched turntable
 *   10 = ECLIPSE gravitational lensing vertical arc (locked to buildEclipseRig)
 * meta.z = glowStyle (0.0 = obsidian contrast shadow backing, 0.3..1.2 = crisp luminous dot)
 */
interface ParticleShape {
  pos: Float32Array
  col: Float32Array
  meta: Float32Array
}

// ============================================================================
// Editorial Dot-Matrix 3D Lyric Rasterizer (2-Finger Heart Mode)
// Refined champagne-pearl / rose-silver / cool-mist palette (zero neon karaoke!)
// ============================================================================
class ParticleLyricRasterizer {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D

  constructor() {
    this.canvas = document.createElement('canvas')
    this.canvas.width = 720
    this.canvas.height = 250
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })!
  }

  public rasterize(
    words: string[],
    activeWordIdx: number,
    outPos: Float32Array,
    outCol: Float32Array,
    outMeta: Float32Array,
    startIndex: number,
    targetCount: number
  ): void {
    const w = this.canvas.width
    const h = this.canvas.height
    const ctx = this.ctx
    ctx.clearRect(0, 0, w, h)

    const displayWords = words.length > 0 ? words : ['Shape', 'of', 'My', 'Heart']
    const activeIdx = words.length > 0 ? activeWordIdx : -1

    let lines: { words: { text: string; idx: number }[] }[] = []
    const totalChars = displayWords.join(' ').length
    if (totalChars <= 16 || displayWords.length <= 3) {
      lines = [{ words: displayWords.map((t, i) => ({ text: t, idx: i })) }]
    } else {
      const mid = Math.ceil(displayWords.length / 2)
      lines = [
        { words: displayWords.slice(0, mid).map((t, i) => ({ text: t, idx: i })) },
        { words: displayWords.slice(mid).map((t, i) => ({ text: t, idx: i + mid })) },
      ]
    }

    const fontSize = lines.length === 1 ? 64 : 50
    ctx.font = `600 ${fontSize}px "Space Grotesk", "Plus Jakarta Sans", sans-serif`
    ctx.textBaseline = 'middle'

    lines.forEach((line, lineIdx) => {
      const spaceW = fontSize * 0.30
      const widths = line.words.map((item) => ctx.measureText(item.text).width)
      const lineW = widths.reduce((a, b) => a + b, 0) + Math.max(0, line.words.length - 1) * spaceW
      let cursorX = (w - lineW) * 0.5
      const cy = lines.length === 1 ? h * 0.50 : lineIdx === 0 ? h * 0.32 : h * 0.70

      line.words.forEach((item, k) => {
        const isCurrent = item.idx === activeIdx
        const isPassed = activeIdx >= 0 && item.idx < activeIdx
        ctx.fillStyle = isCurrent
          ? 'rgb(255, 255, 0)'
          : isPassed
          ? 'rgb(255, 0, 255)'
          : 'rgb(255, 0, 0)'
        ctx.fillText(item.text, cursorX, cy)
        cursorX += widths[k] + spaceW
      })
    })

    const img = ctx.getImageData(0, 0, w, h).data
    const hits: { x: number; y: number; state: number }[] = []
    for (let py = 0; py < h; py += 2) {
      for (let px = 0; px < w; px += 2) {
        const idx = (py * w + px) * 4
        if (img[idx + 3] > 115 && img[idx] > 120) {
          const isCurrent = img[idx + 1] > 140
          const isPassed = img[idx + 2] > 140
          hits.push({
            x: (px / w - 0.5) * 3.5,
            y: (0.5 - py / h) * 1.24 - 0.60,
            state: isCurrent ? 2 : isPassed ? 1 : 0,
          })
        }
      }
    }

    if (hits.length === 0) return

    for (let i = 0; i < targetCount; i++) {
      const pIdx = startIndex + i
      const hItem = hits[Math.floor((i / targetCount) * hits.length) % hits.length]
      const isShadow = i % 4 === 0
      const jx = (((i * 73) % 9) - 4) * 0.0018
      const jy = (((i * 37) % 9) - 4) * 0.0018

      outPos[pIdx * 3] = hItem.x + jx
      outPos[pIdx * 3 + 1] = hItem.y + jy
      outPos[pIdx * 3 + 2] = isShadow ? -0.04 : hItem.state === 2 ? 0.14 : 0.04

      if (isShadow) {
        outCol[pIdx * 3] = 0.02
        outCol[pIdx * 3 + 1] = 0.02
        outCol[pIdx * 3 + 2] = 0.05
        outMeta[pIdx * 3] = 1.02
        outMeta[pIdx * 3 + 1] = 0
        outMeta[pIdx * 3 + 2] = 0.0
      } else if (hItem.state === 2) {
        // Active word: crisp warm pearl-champagne
        outCol[pIdx * 3] = 1.00
        outCol[pIdx * 3 + 1] = 0.96
        outCol[pIdx * 3 + 2] = 0.88
        outMeta[pIdx * 3] = 0.72
        outMeta[pIdx * 3 + 1] = 0
        outMeta[pIdx * 3 + 2] = 1.18
      } else if (hItem.state === 1) {
        // Passed words: understated dusty rose-silver
        outCol[pIdx * 3] = 0.92
        outCol[pIdx * 3 + 1] = 0.68
        outCol[pIdx * 3 + 2] = 0.78
        outMeta[pIdx * 3] = 0.60
        outMeta[pIdx * 3 + 1] = 0
        outMeta[pIdx * 3 + 2] = 0.88
      } else {
        // Upcoming words: quiet cool silver-mist
        outCol[pIdx * 3] = 0.74
        outCol[pIdx * 3 + 1] = 0.82
        outCol[pIdx * 3 + 2] = 0.94
        outMeta[pIdx * 3] = 0.56
        outMeta[pIdx * 3 + 1] = 0
        outMeta[pIdx * 3 + 2] = 0.74
      }
    }
  }
}

// ============================================================================
// Build All 9 Studio-Grade 30K Micro-Particle Sculptures (Zero Alay / Zero Clipart)
// ============================================================================
function buildShapeBank(lyricRaster: ParticleLyricRasterizer): Record<GestureMode, ParticleShape> {
  const make = (): ParticleShape => ({
    pos: new Float32Array(PARTICLE_COUNT * 3),
    col: new Float32Array(PARTICLE_COUNT * 3),
    meta: new Float32Array(PARTICLE_COUNT * 3),
  })

  const IDLE = make()
  const WAVE = make()
  const ECLIPSE = make()
  const HEART = make()
  const SILK = make()
  const VORTEX = make()
  const ISLAND = make()
  const EARTH = make()
  const DUAL = make()

  const golden = Math.PI * (3 - Math.sqrt(5))

  // 0) IDLE: Quiet ambient fine silver-ice dust field (never loud or distracting)
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const th = Math.random() * Math.PI * 2
    const r = 1.6 + Math.pow(Math.random(), 0.72) * 3.8
    IDLE.pos[i * 3] = Math.cos(th) * r * 1.35
    IDLE.pos[i * 3 + 1] = (Math.random() - 0.5) * 3.6
    IDLE.pos[i * 3 + 2] = Math.sin(th) * r * 0.8 - 0.8
    const tone = (i % 5) / 4
    IDLE.col[i * 3] = 0.62 + tone * 0.28
    IDLE.col[i * 3 + 1] = 0.74 + tone * 0.18
    IDLE.col[i * 3 + 2] = 0.94 + tone * 0.06
    IDLE.meta[i * 3] = 0.30
    IDLE.meta[i * 3 + 1] = 2
    IDLE.meta[i * 3 + 2] = 0.45
  }

  // 1) WAVE (0 Jari): Exact Locked Landing AURORA Curl-Simplex Curved Dot-Matrix Sphere
  //    Zero chunky orbit rings — pure fine dot-matrix wave + whisper rim aura!
  {
    const waveN = 25600
    const latRings = 152
    let idx = 0
    for (let i = 1; i < latRings && idx < waveN; i++) {
      const phi = (i / latRings) * Math.PI
      const sinP = Math.sin(phi), cosP = Math.cos(phi)
      const cols = Math.max(16, Math.round(sinP * 244))
      for (let j = 0; j < cols && idx < waveN; j++) {
        const th = (j / cols) * Math.PI * 2
        const r = 1.24
        WAVE.pos[idx * 3] = r * sinP * Math.cos(th)
        WAVE.pos[idx * 3 + 1] = r * cosP
        WAVE.pos[idx * 3 + 2] = r * sinP * Math.sin(th)

        // Exact locked Landing AURORA harmony: violet -> cobalt -> ice-cyan -> soft orchid
        const t = i / latRings
        const latFactor = Math.sin(t * Math.PI)
        WAVE.col[idx * 3] = 0.24 + 0.68 * Math.pow(1 - t, 1.8) + 0.18 * Math.pow(t, 2.2)
        WAVE.col[idx * 3 + 1] = 0.38 + 0.56 * latFactor
        WAVE.col[idx * 3 + 2] = 1.00
        WAVE.meta[idx * 3] = 0.58
        WAVE.meta[idx * 3 + 1] = 5
        WAVE.meta[idx * 3 + 2] = 0.88
        idx++
      }
    }
    // Delicate sparse curl-rim micro-sparks (matching Landing AURORA outer aura)
    for (; idx < PARTICLE_COUNT; idx++) {
      const u = Math.random() * 2 - 1
      const th = Math.random() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const r = 1.38 + Math.pow(Math.random(), 1.5) * 0.44
      WAVE.pos[idx * 3] = r * s * Math.cos(th)
      WAVE.pos[idx * 3 + 1] = r * u
      WAVE.pos[idx * 3 + 2] = r * s * Math.sin(th)
      const pick = idx % 3
      WAVE.col[idx * 3] = pick === 0 ? 0.36 : pick === 1 ? 0.54 : 0.94
      WAVE.col[idx * 3 + 1] = pick === 0 ? 0.88 : pick === 1 ? 0.52 : 0.56
      WAVE.col[idx * 3 + 2] = 1.0
      WAVE.meta[idx * 3] = 0.34
      WAVE.meta[idx * 3 + 1] = 5
      WAVE.meta[idx * 3 + 2] = 0.65
    }
  }

  // 2) ECLIPSE (1 Jari): Exact Landing ODYSSEY Interstellar Accretion Disk + Lensing Halo
  //    Refined palette: white-gold inner fire -> molten amber -> cool slate-indigo outer dust!
  {
    const diskN = 21000
    const lensN = 5400
    for (let i = 0; i < diskN; i++) {
      const band = Math.pow(Math.random(), 0.72)
      const r = 0.68 + band * 1.48
      const arm = (i % 5) * ((Math.PI * 2) / 5)
      const th = arm + r * 3.1 + (Math.random() - 0.5) * 0.82
      const thick = (Math.random() - 0.5) * (0.022 + band * 0.055)
      ECLIPSE.pos[i * 3] = Math.cos(th) * r
      ECLIPSE.pos[i * 3 + 1] = thick
      ECLIPSE.pos[i * 3 + 2] = Math.sin(th) * r

      if (band < 0.28) {
        const k = band / 0.28
        ECLIPSE.col[i * 3] = 1.0
        ECLIPSE.col[i * 3 + 1] = 0.94 - k * 0.32
        ECLIPSE.col[i * 3 + 2] = 0.78 - k * 0.52
      } else if (band < 0.66) {
        const k = (band - 0.28) / 0.38
        ECLIPSE.col[i * 3] = 1.0 - k * 0.48
        ECLIPSE.col[i * 3 + 1] = 0.62 - k * 0.08
        ECLIPSE.col[i * 3 + 2] = 0.26 + k * 0.68
      } else {
        const k = (band - 0.66) / 0.34
        ECLIPSE.col[i * 3] = 0.52 - k * 0.14
        ECLIPSE.col[i * 3 + 1] = 0.54 + k * 0.04
        ECLIPSE.col[i * 3 + 2] = 0.94
      }
      ECLIPSE.meta[i * 3] = band < 0.24 ? 0.54 : 0.34 + (1 - band) * 0.16
      ECLIPSE.meta[i * 3 + 1] = 1
      ECLIPSE.meta[i * 3 + 2] = band < 0.24 ? 1.12 : 0.68
    }
    for (let i = 0; i < lensN; i++) {
      const idx = diskN + i
      const th = Math.random() * Math.PI * 2
      const r = 0.65 + Math.pow(Math.random(), 1.65) * 0.32
      ECLIPSE.pos[idx * 3] = Math.cos(th) * r
      ECLIPSE.pos[idx * 3 + 1] = Math.sin(th) * r
      ECLIPSE.pos[idx * 3 + 2] = (Math.random() - 0.5) * 0.09
      const hot = Math.random()
      ECLIPSE.col[idx * 3] = 1.0
      ECLIPSE.col[idx * 3 + 1] = 0.64 + hot * 0.30
      ECLIPSE.col[idx * 3 + 2] = 0.30 + hot * 0.48
      ECLIPSE.meta[idx * 3] = 0.38
      ECLIPSE.meta[idx * 3 + 1] = 10
      ECLIPSE.meta[idx * 3 + 2] = 0.95
    }
    // Faint deep-space starlight dust surrounding the eclipse
    for (let idx = diskN + lensN; idx < PARTICLE_COUNT; idx++) {
      const u = Math.random() * 2 - 1
      const th = Math.random() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const r = 1.25 + Math.random() * 1.15
      ECLIPSE.pos[idx * 3] = r * s * Math.cos(th)
      ECLIPSE.pos[idx * 3 + 1] = r * u * 0.55
      ECLIPSE.pos[idx * 3 + 2] = r * s * Math.sin(th)
      ECLIPSE.col[idx * 3] = 0.72; ECLIPSE.col[idx * 3 + 1] = 0.78; ECLIPSE.col[idx * 3 + 2] = 0.95
      ECLIPSE.meta[idx * 3] = 0.26
      ECLIPSE.meta[idx * 3 + 1] = 2
      ECLIPSE.meta[idx * 3 + 2] = 0.48
    }
  }

  // 3) HEART + EDITORIAL 3D PARTICLE LYRICS (2 Jari):
  //    Sample exact surface of sculpted glass heart for ultra-fine pearl-rose & champagne aura
  //    + razor-clean 18,000-dot synchronized lyrics underneath (zero disco rings/bars!)
  {
    const sampleGeo = createSculptedHeartGeometry(40, 72, 0.86)
    const pAttr = sampleGeo.attributes.position as THREE.BufferAttribute
    const nAttr = sampleGeo.attributes.normal as THREE.BufferAttribute
    const vCount = pAttr.count

    for (let i = 0; i < HEART_STAGE_COUNT; i++) {
      const vi = Math.floor((i / HEART_STAGE_COUNT) * vCount) % vCount
      const px = pAttr.getX(vi), py = pAttr.getY(vi), pz = pAttr.getZ(vi)
      const nx = nAttr.getX(vi), ny = nAttr.getY(vi), nz = nAttr.getZ(vi)

      const isAura = i >= HEART_STAGE_COUNT - 2600
      const lift = isAura ? 0.06 + Math.pow(Math.random(), 1.5) * 0.34 : 0.012 + Math.random() * 0.025
      HEART.pos[i * 3] = px + nx * lift
      HEART.pos[i * 3 + 1] = py + ny * lift + HEART_CENTER_Y
      HEART.pos[i * 3 + 2] = pz + nz * lift

      const champagne = i % 5 === 0
      if (champagne) {
        HEART.col[i * 3] = 1.00; HEART.col[i * 3 + 1] = 0.88; HEART.col[i * 3 + 2] = 0.78
      } else {
        HEART.col[i * 3] = 0.96; HEART.col[i * 3 + 1] = 0.42; HEART.col[i * 3 + 2] = 0.62
      }
      HEART.meta[i * 3] = isAura ? 0.28 : champagne ? 0.42 : 0.30
      HEART.meta[i * 3 + 1] = 3
      HEART.meta[i * 3 + 2] = isAura ? 0.56 : champagne ? 1.05 : 0.64
    }
    sampleGeo.dispose()

    lyricRaster.rasterize(
      ['Shape', 'of', 'My', 'Heart'],
      -1,
      HEART.pos,
      HEART.col,
      HEART.meta,
      HEART_STAGE_COUNT,
      PARTICLE_COUNT - HEART_STAGE_COUNT
    )
  }

  // 4) SILK (3 Jari): Exact Sculpted TorusKnot Liquid-Chrome Surface + Flowing Silk Light Streams!
  //    Sampled directly from the identical (2, 3) knot geometry for 100% flush studio alignment.
  {
    const knotSample = new THREE.TorusKnotGeometry(0.84, 0.225, 240, 32, 2, 3)
    const kp = knotSample.attributes.position as THREE.BufferAttribute
    const kn = knotSample.attributes.normal as THREE.BufferAttribute
    const kuv = knotSample.attributes.uv as THREE.BufferAttribute
    const kvCount = kp.count

    const streamN = 26400
    for (let i = 0; i < streamN; i++) {
      const vi = Math.floor((i / streamN) * kvCount) % kvCount
      const u = kuv.getX(vi)
      const v = kuv.getY(vi)
      const offset = 0.025 + Math.sin(u * 25.13 + v * 6.28) * 0.015 + Math.random() * 0.035

      SILK.pos[i * 3] = kp.getX(vi) + kn.getX(vi) * offset
      SILK.pos[i * 3 + 1] = kp.getY(vi) + kn.getY(vi) * offset
      SILK.pos[i * 3 + 2] = kp.getZ(vi) + kn.getZ(vi) * offset

      // Sleek Opticore / Allera gradient: electric indigo -> orchid-rose -> pearl-cyan -> champagne highlight
      const wave = 0.5 + 0.5 * Math.sin(u * Math.PI * 6.0)
      const crest = Math.pow(0.5 + 0.5 * Math.cos(u * Math.PI * 12.0 + v * Math.PI * 2.0), 3.0)
      SILK.col[i * 3] = 0.42 + wave * 0.54 + crest * 0.04
      SILK.col[i * 3 + 1] = 0.36 + (1 - wave) * 0.46 + crest * 0.16
      SILK.col[i * 3 + 2] = 0.96 - wave * 0.12 + crest * 0.04
      SILK.meta[i * 3] = 0.32 + crest * 0.30
      SILK.meta[i * 3 + 1] = 8
      SILK.meta[i * 3 + 2] = 0.52 + crest * 0.58
    }
    knotSample.dispose()

    // Subtle floating liquid-pearl mist motes around the knot
    for (let idx = streamN; idx < PARTICLE_COUNT; idx++) {
      const u = Math.random() * 2 - 1
      const th = Math.random() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const r = 1.32 + Math.random() * 0.72
      SILK.pos[idx * 3] = r * s * Math.cos(th)
      SILK.pos[idx * 3 + 1] = r * u
      SILK.pos[idx * 3 + 2] = r * s * Math.sin(th)
      SILK.col[idx * 3] = 0.88; SILK.col[idx * 3 + 1] = 0.82; SILK.col[idx * 3 + 2] = 1.0
      SILK.meta[idx * 3] = 0.28
      SILK.meta[idx * 3 + 1] = 8
      SILK.meta[idx * 3 + 2] = 0.60
    }
  }

  // 5) VORTEX (4 Jari): Deep-Space Astronomical Spiral Galaxy (30K Hubble/JWST Micro-Stars!)
  //    2 grand-design primary spiral arms + 2 delicate secondary spurs, ivory-gold core -> ice-blue arms
  {
    const bulgeN = 4500
    const primaryN = 17500
    const spurN = 5500

    // 5a) Warm ivory-champagne elliptical galactic bulge
    for (let i = 0; i < bulgeN; i++) {
      const u = Math.random() * 2 - 1
      const th = Math.random() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const r = Math.pow(Math.random(), 1.65) * 0.54
      VORTEX.pos[i * 3] = r * s * Math.cos(th) * 1.25
      VORTEX.pos[i * 3 + 1] = r * u * 0.42
      VORTEX.pos[i * 3 + 2] = r * s * Math.sin(th)
      const warm = 1.0 - r / 0.54
      VORTEX.col[i * 3] = 1.0
      VORTEX.col[i * 3 + 1] = 0.86 + warm * 0.11
      VORTEX.col[i * 3 + 2] = 0.68 + warm * 0.22
      VORTEX.meta[i * 3] = 0.30 + warm * 0.24
      VORTEX.meta[i * 3 + 1] = 4
      VORTEX.meta[i * 3 + 2] = 0.72 + warm * 0.40
    }

    // 5b) Two grand-design logarithmic spiral arms with realistic blue-white star clusters
    for (let i = 0; i < primaryN; i++) {
      const idx = bulgeN + i
      const arm = i % 2
      const f = Math.pow(Math.random(), 0.78)
      const r = 0.18 + f * 1.72
      const baseAng = arm * Math.PI
      const spread = (Math.random() - 0.5) * (0.28 + f * 0.46) * (Math.random() < 0.7 ? 0.55 : 1.35)
      const spiral = baseAng + Math.log(1 + r * 2.8) * 2.55 + spread
      const thick = (Math.random() - 0.5) * (0.14 * (1 - f * 0.75))

      VORTEX.pos[idx * 3] = Math.cos(spiral) * r
      VORTEX.pos[idx * 3 + 1] = thick
      VORTEX.pos[idx * 3 + 2] = Math.sin(spiral) * r

      const brightStar = i % 17 === 0
      if (f < 0.25) {
        VORTEX.col[idx * 3] = 1.0; VORTEX.col[idx * 3 + 1] = 0.90; VORTEX.col[idx * 3 + 2] = 0.76
      } else if (brightStar) {
        VORTEX.col[idx * 3] = 0.92; VORTEX.col[idx * 3 + 1] = 0.97; VORTEX.col[idx * 3 + 2] = 1.0
      } else {
        const k = (f - 0.25) / 0.75
        VORTEX.col[idx * 3] = 0.68 - k * 0.26
        VORTEX.col[idx * 3 + 1] = 0.80 - k * 0.14
        VORTEX.col[idx * 3 + 2] = 1.00 - k * 0.06
      }
      VORTEX.meta[idx * 3] = brightStar ? 0.54 : 0.24 + (1 - f) * 0.14
      VORTEX.meta[idx * 3 + 1] = 4
      VORTEX.meta[idx * 3 + 2] = brightStar ? 1.15 : 0.58 + (1 - f) * 0.22
    }

    // 5c) Two fainter offset secondary spiral spurs
    for (let i = 0; i < spurN; i++) {
      const idx = bulgeN + primaryN + i
      const arm = i % 2
      const f = Math.pow(Math.random(), 0.82)
      const r = 0.34 + f * 1.54
      const spiral = arm * Math.PI + Math.PI * 0.5 + Math.log(1 + r * 2.8) * 2.45 + (Math.random() - 0.5) * 0.65
      VORTEX.pos[idx * 3] = Math.cos(spiral) * r
      VORTEX.pos[idx * 3 + 1] = (Math.random() - 0.5) * 0.12
      VORTEX.pos[idx * 3 + 2] = Math.sin(spiral) * r
      VORTEX.col[idx * 3] = 0.56; VORTEX.col[idx * 3 + 1] = 0.68; VORTEX.col[idx * 3 + 2] = 0.96
      VORTEX.meta[idx * 3] = 0.24
      VORTEX.meta[idx * 3 + 1] = 4
      VORTEX.meta[idx * 3 + 2] = 0.52
    }

    // 5d) Distant halo stars
    for (let idx = bulgeN + primaryN + spurN; idx < PARTICLE_COUNT; idx++) {
      const u = Math.random() * 2 - 1
      const th = Math.random() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const r = 0.9 + Math.random() * 1.35
      VORTEX.pos[idx * 3] = r * s * Math.cos(th)
      VORTEX.pos[idx * 3 + 1] = r * u * 0.58
      VORTEX.pos[idx * 3 + 2] = r * s * Math.sin(th)
      VORTEX.col[idx * 3] = 0.84; VORTEX.col[idx * 3 + 1] = 0.90; VORTEX.col[idx * 3 + 2] = 1.0
      VORTEX.meta[idx * 3] = 0.24
      VORTEX.meta[idx * 3 + 1] = 4
      VORTEX.meta[idx * 3 + 2] = 0.62
    }
  }

  // 6) ISLAND (5 Jari): Pure Arctic Glacial Iceberg Pinpoint Frost & Waterline Shimmer
  //    Matches pure Ref #2 glacier iceberg — crisp snow-frost ridges, deep sapphire keel, drifting snow!
  {
    let idx = 0
    // 6a) Crisp snow-white & glacier-cyan alpine ridge frost points (14,000 pts)
    const gxN = 128, gzN = 100
    for (let iz = 0; iz < gzN && idx < 14000; iz++) {
      for (let ix = 0; ix < gxN && idx < 14000; ix++) {
        const x = ((ix / (gxN - 1)) * 2 - 1) * ISLAND_HALF_W
        const z = ((iz / (gzN - 1)) * 2 - 1) * ISLAND_HALF_D
        if (holoIslandMask(x, z) < 0.03) continue
        const h = holoIslandTopHeight(x, z)
        if (h < 0.025) continue
        ISLAND.pos[idx * 3] = x
        ISLAND.pos[idx * 3 + 1] = h + 0.012
        ISLAND.pos[idx * 3 + 2] = z

        const hN = THREE.MathUtils.clamp(h / 1.38, 0, 1)
        const isCrest = hN > 0.56 || Math.abs(((h * 12) % 1) - 0.5) < 0.06
        ISLAND.col[idx * 3] = 0.42 + hN * 0.54
        ISLAND.col[idx * 3 + 1] = 0.84 + hN * 0.16
        ISLAND.col[idx * 3 + 2] = 1.0
        ISLAND.meta[idx * 3] = isCrest ? 0.32 : 0.18
        ISLAND.meta[idx * 3 + 1] = 7
        ISLAND.meta[idx * 3 + 2] = isCrest ? 0.80 : 0.34
        idx++
      }
    }

    // 6b) Deep submerged sapphire iceberg facet points (7,500 pts)
    const uxN = 94, uzN = 72
    for (let iz = 0; iz < uzN && idx < 21500; iz++) {
      for (let ix = 0; ix < uxN && idx < 21500; ix++) {
        const x = ((ix / (uxN - 1)) * 2 - 1) * ISLAND_HALF_W
        const z = ((iz / (uzN - 1)) * 2 - 1) * ISLAND_HALF_D
        if (holoIslandMask(x, z) < 0.04) continue
        const d = holoIslandRootDepth(x, z)
        if (d < 0.05) continue
        ISLAND.pos[idx * 3] = x
        ISLAND.pos[idx * 3 + 1] = -d - 0.012
        ISLAND.pos[idx * 3 + 2] = z
        const dN = THREE.MathUtils.clamp(d / 1.36, 0, 1)
        ISLAND.col[idx * 3] = 0.18 + dN * 0.24
        ISLAND.col[idx * 3 + 1] = 0.66 + dN * 0.24
        ISLAND.col[idx * 3 + 2] = 0.98
        ISLAND.meta[idx * 3] = 0.20 + dN * 0.10
        ISLAND.meta[idx * 3 + 1] = 7
        ISLAND.meta[idx * 3 + 2] = 0.44 + dN * 0.32
        idx++
      }
    }

    // 6c) Subtle glass waterline shoreline mist dots (3,500 pts — organic radial fade, zero hard ring!)
    for (; idx < 25000; idx++) {
      const th = Math.random() * Math.PI * 2
      const r = 0.95 + Math.pow(Math.random(), 1.3) * 0.92
      ISLAND.pos[idx * 3] = Math.cos(th) * r * 1.12
      ISLAND.pos[idx * 3 + 1] = (Math.random() - 0.5) * 0.018
      ISLAND.pos[idx * 3 + 2] = Math.sin(th) * r * 0.84
      ISLAND.col[idx * 3] = 0.62; ISLAND.col[idx * 3 + 1] = 0.92; ISLAND.col[idx * 3 + 2] = 1.0
      ISLAND.meta[idx * 3] = 0.20
      ISLAND.meta[idx * 3 + 1] = 7
      ISLAND.meta[idx * 3 + 2] = 0.38
    }

    // 6d) Delicate slow-drifting arctic frost crystals floating serenely around the glacier (5,000 pts)
    for (; idx < PARTICLE_COUNT; idx++) {
      const th = Math.random() * Math.PI * 2
      const r = Math.sqrt(Math.random()) * 1.9
      ISLAND.pos[idx * 3] = Math.cos(th) * r
      ISLAND.pos[idx * 3 + 1] = -0.65 + Math.random() * 2.2
      ISLAND.pos[idx * 3 + 2] = Math.sin(th) * r * 0.78
      ISLAND.col[idx * 3] = 0.82; ISLAND.col[idx * 3 + 1] = 0.95; ISLAND.col[idx * 3 + 2] = 1.0
      ISLAND.meta[idx * 3] = 0.22 + (idx % 6 === 0 ? 0.12 : 0)
      ISLAND.meta[idx * 3 + 1] = 9
      ISLAND.meta[idx * 3 + 2] = idx % 6 === 0 ? 0.78 : 0.32
    }
  }

  // 7) EARTH (5+5 Jari): Exact Landing COSMOS Precision Dotted Continents + Gold Cities + 2 Comet Tracks
  {
    const surfaceN = 26400
    let idx = 0
    for (let i = 0; i < surfaceN; i++) {
      const y = 1 - (i / (surfaceN - 1)) * 2
      const rXZ = Math.sqrt(Math.max(0, 1 - y * y))
      const th = golden * i
      const nx = Math.cos(th) * rXZ, ny = y, nz = Math.sin(th) * rXZ
      const wx = fbm3(nx * 1.45 + 2.1, ny * 1.45 - 0.8, nz * 1.45 + 1.2) - 0.5
      const wz = fbm3(nx * 1.45 - 1.6, ny * 1.45 + 2.2, nz * 1.45 - 0.7) - 0.5
      const elev = fbm3((nx + wx * 0.52) * 1.98, ny * 1.88, (nz + wz * 0.52) * 1.98)
      const isLand = elev > 0.52 ? Math.min(1, (elev - 0.52) / 0.17) : 0
      const isCity = elev > 0.695 && Math.random() < 0.20
      const r = 1.205 + isLand * 0.022

      EARTH.pos[idx * 3] = nx * r
      EARTH.pos[idx * 3 + 1] = ny * r
      EARTH.pos[idx * 3 + 2] = nz * r

      if (isCity) {
        EARTH.col[idx * 3] = 1.0; EARTH.col[idx * 3 + 1] = 0.84; EARTH.col[idx * 3 + 2] = 0.50
        EARTH.meta[idx * 3] = 0.70; EARTH.meta[idx * 3 + 2] = 1.12
      } else if (isLand > 0.02) {
        EARTH.col[idx * 3] = 0.46 + isLand * 0.46
        EARTH.col[idx * 3 + 1] = 0.86 + isLand * 0.12
        EARTH.col[idx * 3 + 2] = 1.0
        EARTH.meta[idx * 3] = 0.50; EARTH.meta[idx * 3 + 2] = 0.86
      } else {
        EARTH.col[idx * 3] = 0.18; EARTH.col[idx * 3 + 1] = 0.44; EARTH.col[idx * 3 + 2] = 0.82
        EARTH.meta[idx * 3] = 0.24; EARTH.meta[idx * 3 + 2] = 0.26
      }
      EARTH.meta[idx * 3 + 1] = 2
      idx++
    }
    for (; idx < PARTICLE_COUNT; idx++) {
      const track2 = idx % 2 === 0
      const th = ((idx - surfaceN) / Math.max(1, PARTICLE_COUNT - surfaceN)) * Math.PI * 2
      const r = (track2 ? 1.62 : 1.84) + (Math.random() - 0.5) * 0.015
      const x0 = Math.cos(th) * r, y0 = 0, z0 = Math.sin(th) * r
      const ca = Math.cos(track2 ? 0.42 : -0.60), sa = Math.sin(track2 ? 0.42 : -0.60)
      EARTH.pos[idx * 3] = x0
      EARTH.pos[idx * 3 + 1] = y0 * ca - z0 * sa
      EARTH.pos[idx * 3 + 2] = y0 * sa + z0 * ca
      EARTH.col[idx * 3] = track2 ? 0.52 : 0.94
      EARTH.col[idx * 3 + 1] = track2 ? 0.88 : 0.84
      EARTH.col[idx * 3 + 2] = track2 ? 1.0 : 0.66
      EARTH.meta[idx * 3] = 0.34; EARTH.meta[idx * 3 + 1] = 6; EARTH.meta[idx * 3 + 2] = 0.72
    }
  }

  // 8) DUAL (5+5 stretched wide): Twin Sapphire & Pearl-Violet Spheres + Laminar Light Filaments
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const frac = i / PARTICLE_COUNT
    if (frac < 0.35) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const r = 0.715
      DUAL.pos[i * 3] = -1.72 + r * s * Math.cos(th)
      DUAL.pos[i * 3 + 1] = r * u
      DUAL.pos[i * 3 + 2] = r * s * Math.sin(th)
      DUAL.col[i * 3] = 0.46; DUAL.col[i * 3 + 1] = 0.88; DUAL.col[i * 3 + 2] = 1.0
      DUAL.meta[i * 3] = 0.44; DUAL.meta[i * 3 + 2] = 0.82
    } else if (frac < 0.70) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const r = 0.715
      DUAL.pos[i * 3] = 1.72 + r * s * Math.cos(th)
      DUAL.pos[i * 3 + 1] = r * u
      DUAL.pos[i * 3 + 2] = r * s * Math.sin(th)
      DUAL.col[i * 3] = 0.82; DUAL.col[i * 3 + 1] = 0.66; DUAL.col[i * 3 + 2] = 1.0
      DUAL.meta[i * 3] = 0.44; DUAL.meta[i * 3 + 2] = 0.82
    } else {
      // Refined laminar magnetic field lines connecting the two worlds
      const t = Math.random() * 2 - 1
      const strandIdx = i % 7
      const phi = (strandIdx / 7) * Math.PI * 2
      const pinch = Math.cos(t * Math.PI * 0.5)
      const archR = 0.08 + pinch * 0.28
      DUAL.pos[i * 3] = t * 1.72
      DUAL.pos[i * 3 + 1] = Math.sin(phi + t * 2.2) * archR + (Math.random() - 0.5) * 0.025
      DUAL.pos[i * 3 + 2] = Math.cos(phi + t * 2.2) * archR + (Math.random() - 0.5) * 0.025
      const f = t * 0.5 + 0.5
      DUAL.col[i * 3] = 0.48 + f * 0.36
      DUAL.col[i * 3 + 1] = 0.88 - f * 0.20
      DUAL.col[i * 3 + 2] = 1.0
      DUAL.meta[i * 3] = 0.36
      DUAL.meta[i * 3 + 2] = 0.88
    }
    DUAL.meta[i * 3 + 1] = 0
  }

  return { IDLE, WAVE, ECLIPSE, HEART, SILK, VORTEX, ISLAND, EARTH, DUAL }
}

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
]

/**
 * Gallery-Grade 30,000 Micro-Particle + Studio Sculpture AR Engine.
 *  - Razor-sharp micro-particles (1.05..5.4 px) with front/back 3D depth shading & filmic highlight rolloff
 *  - Dynamic depth-occluded solid studio cores (HoloGestureMeshes)
 *  - Seamless 3D Curl-Turbulence Shatter Explosion -> Vortex Reassembly between every gesture
 */
export class AuroraAREngine {
  private canvas: HTMLCanvasElement
  private debugCanvas: HTMLCanvasElement | null = null
  private video: HTMLVideoElement | null = null
  private onHud: (hud: AuroraHudState) => void

  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera

  private lyricRaster: ParticleLyricRasterizer
  private bank: Record<GestureMode, ParticleShape>
  private holoMeshes: HoloGestureMeshes
  private geom: THREE.BufferGeometry
  private mat: THREE.ShaderMaterial
  private points: THREE.Points

  private fromPos: Float32Array
  private fromCol: Float32Array
  private fromMeta: Float32Array
  private toPos: Float32Array
  private toCol: Float32Array
  private toMeta: Float32Array

  private originFrom = new THREE.Vector3(0, 0, 0)
  private originTo = new THREE.Vector3(0, 0, 0)
  private scaleFrom = 1.0
  private scaleTo = 1.0

  private stableSingleCount = -1
  private candidateCount = -1
  private candidateSince = 0
  private lastHandSeenAt = 0
  private stageSide: -1 | 1 = 1

  private activeMode: GestureMode = 'IDLE'
  private morphProgress = 1
  private shatterStrength = 1.0
  private lastLyricKey = ''
  private lastLyricLine = -2

  private hands: TrackedHand[] = []
  private cameraActive = false
  private debugMode = false
  private raf = 0
  private clock = new THREE.Clock()
  private disposed = false

  private songActive = false
  private lastHudSig = ''
  private onResizeBound: () => void

  constructor(canvas: HTMLCanvasElement, onHud: (hud: AuroraHudState) => void, debugCanvas?: HTMLCanvasElement | null) {
    this.canvas = canvas
    this.debugCanvas = debugCanvas ?? null
    this.onHud = onHud

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 45)
    this.camera.position.set(0, 0, 6.2)

    this.lyricRaster = new ParticleLyricRasterizer()
    this.bank = buildShapeBank(this.lyricRaster)
    this.holoMeshes = new HoloGestureMeshes()
    this.scene.add(this.holoMeshes.root)

    this.fromPos = new Float32Array(this.bank.IDLE.pos)
    this.fromCol = new Float32Array(this.bank.IDLE.col)
    this.fromMeta = new Float32Array(this.bank.IDLE.meta)
    this.toPos = new Float32Array(this.bank.IDLE.pos)
    this.toCol = new Float32Array(this.bank.IDLE.col)
    this.toMeta = new Float32Array(this.bank.IDLE.meta)

    const seeds = new Float32Array(PARTICLE_COUNT * 3)
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      seeds[i * 3] = Math.random()
      seeds[i * 3 + 1] = Math.random()
      seeds[i * 3 + 2] = Math.random() * 6.28318
    }

    this.geom = new THREE.BufferGeometry()
    this.geom.setAttribute('position', new THREE.BufferAttribute(this.fromPos, 3))
    this.geom.setAttribute('aPosTo', new THREE.BufferAttribute(this.toPos, 3))
    this.geom.setAttribute('aColFrom', new THREE.BufferAttribute(this.fromCol, 3))
    this.geom.setAttribute('aColTo', new THREE.BufferAttribute(this.toCol, 3))
    this.geom.setAttribute('aMetaFrom', new THREE.BufferAttribute(this.fromMeta, 3))
    this.geom.setAttribute('aMetaTo', new THREE.BufferAttribute(this.toMeta, 3))
    this.geom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3))

    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        uTime: { value: 0 },
        uMorph: { value: 1 },
        uShatterAmp: { value: 1.0 },
        uOriginFrom: { value: new THREE.Vector3(0, 0, 0) },
        uOriginTo: { value: new THREE.Vector3(0, 0, 0) },
        uScaleFrom: { value: 1.0 },
        uScaleTo: { value: 1.0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uMasterOpacity: { value: 0.35 },
        uTintMode: { value: 0 },
      },
      vertexShader: /* glsl */ `
        ${SIMPLEX_NOISE_GLSL}
        uniform float uTime;
        uniform float uMorph;
        uniform float uShatterAmp;
        uniform vec3 uOriginFrom;
        uniform vec3 uOriginTo;
        uniform float uScaleFrom;
        uniform float uScaleTo;
        uniform float uPixelRatio;

        attribute vec3 aPosTo;
        attribute vec3 aColFrom;
        attribute vec3 aColTo;
        attribute vec3 aMetaFrom;
        attribute vec3 aMetaTo;
        attribute vec3 aSeed;

        varying vec3 vColor;
        varying float vGlow;
        varying float vDepth;
        varying float vShatterFlash;

        vec3 rotX(vec3 p, float a) {
          float c = cos(a), s = sin(a);
          return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
        }
        vec3 rotY(vec3 p, float a) {
          float c = cos(a), s = sin(a);
          return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
        }
        vec3 rotZ(vec3 p, float a) {
          float c = cos(a), s = sin(a);
          return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z);
        }

        vec3 applyLocalAnim(vec3 p, float flag, float t, vec3 seed) {
          // 1: ECLIPSE relativistic accretion disk (locked to buildEclipseRig Euler XYZ!)
          if (flag > 0.5 && flag < 1.5) {
            float rad = length(p.xz);
            float ang = t * (0.62 / pow(max(rad, 0.72), 0.85));
            p = rotY(p, ang);
            p.y += sin(t * 1.45 + rad * 4.0 + seed.z) * 0.018;
            p = rotZ(p, -0.18 + sin(t * 0.24) * 0.04);
            p = rotX(p, 0.32);
          }
          // 2: Slow orbital spin (EARTH / IDLE)
          else if (flag > 1.5 && flag < 2.5) {
            p = rotY(p, t * 0.14);
          }
          // 3: HEART sculptural glass breath & sway (locked to buildHeartRig!)
          else if (flag > 2.5 && flag < 3.5) {
            float hb = pow(0.5 + 0.5 * sin(t * 4.2), 6.0) * 0.075;
            vec3 hc = vec3(p.x, p.y - ${HEART_CENTER_Y.toFixed(2)}, p.z) * (1.0 + hb);
            hc = rotY(hc, sin(t * 0.75) * 0.32);
            hc = rotX(hc, cos(t * 0.52) * 0.07);
            p = hc + vec3(0.0, ${HEART_CENTER_Y.toFixed(2)}, 0.0);
          }
          // 4: VORTEX deep-space spiral galaxy differential spin (locked to buildVortexRig Euler XYZ!)
          else if (flag > 3.5 && flag < 4.5) {
            float rad = length(p.xz);
            float ang = t * (0.16 + 0.18 / max(rad + 0.45, 0.45));
            p = rotY(p, ang);
            p = rotZ(p, -0.18);
            p = rotX(p, 0.60);
          }
          // 5: WAVE exact Landing AURORA Curl-Simplex Quantum Wave Sphere
          else if (flag > 4.5 && flag < 5.5) {
            vec3 dir = normalize(p + vec3(0.0001));
            float tw = t * 0.44;
            float n1 = snoise(dir * 1.52 + vec3(tw * 0.50, -tw * 0.38, tw * 0.32));
            float n2 = snoise(dir * 2.90 + vec3(-tw * 0.34, tw * 0.46, -tw * 0.26)) * 0.42;
            vec3 up = abs(dir.y) < 0.96 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
            vec3 tanA = normalize(cross(up, dir));
            vec3 tanB = normalize(cross(dir, tanA));
            p += dir * ((n1 + n2) * 0.28) + (tanA * n2 + tanB * n1) * 0.10;
            p = rotY(p, t * 0.14);
            p = rotX(p, sin(t * 0.22) * 0.18);
          }
          // 6: EARTH delicate counter-orbit comet tracks
          else if (flag > 5.5 && flag < 6.5) {
            p = rotY(p, -t * 0.42);
          }
          // 7: ISLAND glacier turntable lock (exact match to buildIslandRig!)
          else if (flag > 6.5 && flag < 7.5) {
            p = rotY(p, sin(t * ${ISLAND_SWAY_FREQ.toFixed(3)}) * ${ISLAND_SWAY_AMP.toFixed(3)});
            p = rotX(p, ${ISLAND_TILT_X.toFixed(3)});
          }
          // 8: SILK liquid-chrome ribbon laminar flow (exact match to buildSilkRig!)
          else if (flag > 7.5 && flag < 8.5) {
            vec3 dir = normalize(p + vec3(0.0001));
            p += dir * (sin(p.y * 5.0 - t * 1.35 + seed.z) * 0.025);
            p = rotY(p, t * 0.22);
            p = rotX(p, sin(t * 0.28) * 0.22);
          }
          // 9: ISLAND slow drifting arctic frost motes + matched turntable
          else if (flag > 8.5 && flag < 9.5) {
            float drift = fract(seed.x + t * 0.14);
            p.y += drift * 0.36;
            p.x += sin(t * 1.1 + seed.z) * 0.035;
            p = rotY(p, sin(t * ${ISLAND_SWAY_FREQ.toFixed(3)}) * ${ISLAND_SWAY_AMP.toFixed(3)});
            p = rotX(p, ${ISLAND_TILT_X.toFixed(3)});
          }
          // 10: ECLIPSE gravitational lensing vertical arc (locked to buildEclipseRig!)
          else if (flag > 9.5) {
            p = rotZ(p, t * 0.42 - 0.18 + sin(t * 0.24) * 0.04);
            p = rotX(p, 0.32);
          }
          return p;
        }

        void main() {
          float spatialWave = clamp((position.y + 1.5) * 0.06, 0.0, 0.14);
          float delay = aSeed.x * 0.16 + spatialWave;
          float tLocal = clamp((uMorph - delay) / 0.70, 0.0, 1.0);
          float ease = tLocal * tLocal * (3.0 - 2.0 * tLocal);

          vec3 localFrom = applyLocalAnim(position, aMetaFrom.y, uTime, aSeed);
          vec3 localTo   = applyLocalAnim(aPosTo, aMetaTo.y, uTime, aSeed);

          vec3 worldFrom = uOriginFrom + localFrom * uScaleFrom;
          vec3 worldTo   = uOriginTo   + localTo   * uScaleTo;
          vec3 baseWorld = mix(worldFrom, worldTo, ease);

          // Shatter ("hancur lebur") -> magnetic spiral vortex reassembly ("membentuk ulang")
          float moved = smoothstep(0.0, 0.08, length(worldTo - worldFrom));
          float shatterEnv = sin(pow(tLocal, 0.68) * 3.14159265) * uShatterAmp * moved;
          if (shatterEnv > 0.001) {
            vec3 seedVec = vec3(
              sin(aSeed.z * 3.1 + aSeed.x * 17.0),
              cos(aSeed.z * 2.3 + aSeed.y * 13.0),
              sin(aSeed.z * 4.7 - aSeed.x * 11.0)
            );
            vec3 turb = vec3(
              snoise(baseWorld * 0.85 + vec3(uTime * 0.90, 0.0, 0.0)),
              snoise(baseWorld * 0.85 + vec3(0.0, uTime * 0.90, 3.7)),
              snoise(baseWorld * 0.85 + vec3(6.1, 0.0, uTime * 0.90))
            );
            vec3 blastDir = normalize(seedVec + turb * 1.15 + vec3(0.0001));
            float blastMag = (0.78 + aSeed.y * 1.55) * shatterEnv;
            baseWorld += blastDir * blastMag;

            vec3 rel = baseWorld - uOriginTo;
            float vortexAng = shatterEnv * (1.75 + aSeed.x * 1.55);
            float cv = cos(vortexAng), sv = sin(vortexAng);
            rel.xy = vec2(cv * rel.x - sv * rel.y, sv * rel.x + cv * rel.y);
            baseWorld = uOriginTo + rel;
          }

          vec3 col = mix(aColFrom, aColTo, ease);
          vec3 meta = mix(aMetaFrom, aMetaTo, ease);

          vec3 curOrigin = mix(uOriginFrom, uOriginTo, ease);
          float originViewZ = (modelViewMatrix * vec4(curOrigin, 1.0)).z;
          vec4 mv = modelViewMatrix * vec4(baseWorld, 1.0);

          vColor = col;
          vGlow = meta.z;
          // True 3D near/far depth shading so front dots read razor-crisp and back dots soften naturally
          vDepth = smoothstep(-1.55, 1.15, mv.z - originViewZ);
          vShatterFlash = shatterEnv;

          float sc = mix(uScaleFrom, uScaleTo, ease);
          float sz = (9.6 * meta.x * sqrt(max(sc, 0.55)) + aSeed.y * 1.8 + shatterEnv * 2.2) * uPixelRatio / max(-mv.z, 1.2);
          gl_PointSize = clamp(sz, 1.05 * uPixelRatio, 5.6 * uPixelRatio);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uMasterOpacity;
        uniform float uTintMode;
        varying vec3 vColor;
        varying float vGlow;
        varying float vDepth;
        varying float vShatterFlash;

        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;

          float disc = smoothstep(0.5, 0.10, d);
          float core = pow(disc, 2.2);

          vec3 col = vColor;
          if (uTintMode > 0.5 && uTintMode < 1.5) {
            col = mix(col, vec3(1.0, 0.78, 0.52), 0.36);
          } else if (uTintMode > 1.5) {
            col = mix(col, vec3(0.56, 0.52, 0.98), 0.30);
          }

          // Subtle silver-ice glint while shattering & reassembling
          col = mix(col, vec3(0.92, 0.96, 1.0), vShatterFlash * 0.36);

          float glowAmt = clamp(vGlow, 0.0, 1.3);
          float depthFade = mix(0.32, 1.0, vDepth);
          float isDarkBacking = 1.0 - smoothstep(0.0, 0.08, glowAmt);

          // Crisp micro-dot highlight without neon clipping
          col = mix(col, vec3(1.0), core * clamp(glowAmt * 0.24, 0.0, 0.30));
          float boost = 1.0 + glowAmt * 0.32 + vShatterFlash * 0.36;
          vec3 finalRgb = (col * boost) / (1.0 + col * boost * 0.22);

          float lum = mix(0.26 + glowAmt * 0.72, 1.0, isDarkBacking);
          float alpha = disc * mix(0.20 + glowAmt * 0.42, 0.88, isDarkBacking) * mix(depthFade, 1.0, isDarkBacking) * uMasterOpacity;
          vec3 premul = finalRgb * lum * disc * mix(depthFade, 1.0, isDarkBacking) * uMasterOpacity;

          gl_FragColor = vec4(premul, clamp(alpha, 0.0, 0.94));
        }
      `,
    })

    this.points = new THREE.Points(this.geom, this.mat)
    this.points.frustumCulled = false
    this.points.renderOrder = 3
    this.scene.add(this.points)

    this.onResizeBound = () => this.resize()
    this.resize()
    window.addEventListener('resize', this.onResizeBound)

    this.clock.start()
    this.loop()
  }

  public setVideo(video: HTMLVideoElement | null): void {
    this.video = video
  }

  public setDebugCanvas(canvas: HTMLCanvasElement | null): void {
    this.debugCanvas = canvas
    this.resize()
  }

  public setState(hands: TrackedHand[], cameraActive: boolean, debugMode: boolean): void {
    this.hands = hands
    this.cameraActive = cameraActive
    this.debugMode = debugMode
    if (!cameraActive && this.songActive) {
      this.songActive = false
      romanticSong.pause()
    }
  }

  private resize(): void {
    const w = this.canvas.clientWidth || window.innerWidth
    const h = this.canvas.clientHeight || window.innerHeight
    const pr = Math.min(window.devicePixelRatio || 1, 2)
    this.renderer.setPixelRatio(pr)
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / Math.max(h, 1)
    this.camera.updateProjectionMatrix()
    this.mat.uniforms.uPixelRatio.value = pr

    if (this.debugCanvas) {
      this.debugCanvas.width = Math.round(w * pr)
      this.debugCanvas.height = Math.round(h * pr)
    }
  }

  private getFrustumHalfSize(): { halfW: number; halfH: number } {
    const halfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) * this.camera.position.z
    return { halfW: halfH * this.camera.aspect, halfH }
  }

  private landmarkToWorld(lm: { x: number; y: number }): THREE.Vector3 {
    const w = this.canvas.clientWidth || window.innerWidth
    const h = this.canvas.clientHeight || window.innerHeight
    const vw = this.video?.videoWidth || 1280
    const vh = this.video?.videoHeight || 720
    const scale = Math.max(w / vw, h / vh)
    const dw = vw * scale
    const dh = vh * scale
    const ox = (w - dw) / 2
    const oy = (h - dh) / 2

    const mx = w - (ox + lm.x * dw)
    const py = oy + lm.y * dh

    const ndcX = (mx / Math.max(w, 1)) * 2 - 1
    const ndcY = 1 - (py / Math.max(h, 1)) * 2
    const { halfW, halfH } = this.getFrustumHalfSize()
    return new THREE.Vector3(ndcX * halfW, ndcY * halfH, 0)
  }

  private triggerShatterMorph(next: GestureMode, nextOrigin: THREE.Vector3, nextScale: number): void {
    if (next === this.activeMode) return

    const m = THREE.MathUtils.smoothstep(this.morphProgress, 0, 1)
    for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
      this.fromPos[i] = this.fromPos[i] + (this.toPos[i] - this.fromPos[i]) * m
      this.fromCol[i] = this.fromCol[i] + (this.toCol[i] - this.fromCol[i]) * m
      this.fromMeta[i] = this.fromMeta[i] + (this.toMeta[i] - this.fromMeta[i]) * m
    }
    this.originFrom.lerpVectors(this.originFrom, this.originTo, m)
    this.scaleFrom = THREE.MathUtils.lerp(this.scaleFrom, this.scaleTo, m)

    const src = this.bank[next]
    this.toPos.set(src.pos)
    this.toCol.set(src.col)
    this.toMeta.set(src.meta)
    this.shatterStrength = this.activeMode === 'IDLE' ? 0.85 : 1.12
    this.morphProgress = 0

    this.originTo.copy(nextOrigin)
    this.scaleTo = nextScale

    ;(this.geom.attributes.position as THREE.BufferAttribute).needsUpdate = true
    ;(this.geom.attributes.aPosTo as THREE.BufferAttribute).needsUpdate = true
    ;(this.geom.attributes.aColFrom as THREE.BufferAttribute).needsUpdate = true
    ;(this.geom.attributes.aColTo as THREE.BufferAttribute).needsUpdate = true
    ;(this.geom.attributes.aMetaFrom as THREE.BufferAttribute).needsUpdate = true
    ;(this.geom.attributes.aMetaTo as THREE.BufferAttribute).needsUpdate = true

    this.activeMode = next
  }

  private drawDebugOverlay(): void {
    const dc = this.debugCanvas
    if (!dc) return
    const ctx = dc.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, dc.width, dc.height)
    if (!this.debugMode || !this.cameraActive || this.hands.length === 0) return

    const pr = Math.min(window.devicePixelRatio || 1, 2)
    const w = this.canvas.clientWidth || window.innerWidth
    const h = this.canvas.clientHeight || window.innerHeight
    const vw = this.video?.videoWidth || 1280
    const vh = this.video?.videoHeight || 720
    const scale = Math.max(w / vw, h / vh)
    const dw = vw * scale, dh = vh * scale
    const ox = (w - dw) / 2, oy = (h - dh) / 2
    const toPx = (lm: { x: number; y: number }) => ({
      x: (w - (ox + lm.x * dw)) * pr,
      y: (oy + lm.y * dh) * pr,
    })

    ctx.save()
    ctx.lineWidth = 1.4 * pr
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)'
    ctx.fillStyle = '#ffffff'
    for (const hand of this.hands) {
      if (hand.landmarks.length < 21) continue
      const pts = hand.landmarks.map(toPx)
      ctx.beginPath()
      for (const [a, b] of HAND_CONNECTIONS) {
        ctx.moveTo(pts[a].x, pts[a].y)
        ctx.lineTo(pts[b].x, pts[b].y)
      }
      ctx.stroke()
      for (const pt of pts) {
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, 2.4 * pr, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.restore()
  }

  private loop(): void {
    if (this.disposed) return
    this.raf = requestAnimationFrame(() => this.loop())

    const dt = Math.min(this.clock.getDelta(), 0.05)
    const t = this.clock.elapsedTime
    const nowMs = performance.now()
    const { halfW } = this.getFrustumHalfSize()

    const parsed = this.cameraActive
      ? this.hands
          .filter((h) => h.landmarks.length >= 21)
          .map((h) => {
            const f = extractHandFeatures(h)
            const wrist = this.landmarkToWorld(h.landmarks[0])
            const midBase = this.landmarkToWorld(h.landmarks[9])
            const indexTip = this.landmarkToWorld(h.landmarks[8])
            const palm = wrist.clone().lerp(midBase, 0.55)
            const handSpan = Math.max(0.38, wrist.distanceTo(midBase))
            const indexOnlyPointing =
              f.fingers.index.extended &&
              !f.fingers.middle.extended &&
              !f.fingers.ring.extended &&
              !f.fingers.pinky.extended
            return {
              count: indexOnlyPointing ? 1 : f.extendedCount,
              palm,
              indexTip,
              handSpan,
              rawY: h.landmarks[9].y,
            }
          })
      : []

    if (parsed.length > 0) this.lastHandSeenAt = nowMs

    let desiredMode: GestureMode = 'IDLE'
    let desiredOrigin = new THREE.Vector3(0, 0, 0)
    let desiredScale = 1.0
    let desiredTint = 0
    let desiredMasterOpacity = this.cameraActive ? 0.24 : 0.36
    let shouldPlaySong = false
    let activeCounts: number[] = []
    let hudCombo: AuroraHudState['combo'] = 'none'
    let hudTitle = ''
    let hudSubtitle = ''

    if (parsed.length >= 2 && parsed[0].count === 5 && parsed[1].count === 5) {
      this.stableSingleCount = -1
      const h0 = parsed[0], h1 = parsed[1]
      const mid = h0.palm.clone().lerp(h1.palm, 0.5)
      const dist = h0.palm.distanceTo(h1.palm)
      const relSpan = dist / Math.max(halfW * 2, 1)

      desiredOrigin.set(mid.x, mid.y + 0.14, 0)
      desiredMasterOpacity = 1.0
      activeCounts = [5, 5]

      if (relSpan > 0.54) {
        desiredMode = 'DUAL'
        desiredScale = THREE.MathUtils.clamp(dist / 3.3, 0.92, 1.52)
        hudCombo = 'split'
        hudTitle = 'Dual'
        hudSubtitle = 'Dekatkan kedua tangan untuk menyatukan'
      } else {
        desiredMode = 'EARTH'
        desiredScale = THREE.MathUtils.clamp(dist * 0.56, 0.88, 1.48)
        hudCombo = 'globe'
        hudTitle = 'Earth'
        hudSubtitle = 'Lebarkan untuk memperbesar · tarik jauh untuk membelah'
      }
    } else if (parsed.length >= 2 && (parsed[0].count === 5 || parsed[1].count === 5)) {
      this.stableSingleCount = -1
      const islandHand = parsed[0].count === 5 ? parsed[0] : parsed[1]
      const moodHand = parsed[0].count === 5 ? parsed[1] : parsed[0]

      desiredMode = 'ISLAND'
      desiredMasterOpacity = 1.0
      desiredOrigin.set(islandHand.palm.x, THREE.MathUtils.clamp(islandHand.palm.y + 0.52, -0.50, 0.28), 0)
      desiredScale = THREE.MathUtils.clamp(islandHand.handSpan * 1.12, 0.94, 1.28)
      activeCounts = [5, moodHand.count]
      hudCombo = 'weather'

      if (moodHand.rawY < 0.36) {
        desiredTint = 1
        hudTitle = 'Island · Senja'
        hudSubtitle = 'Gerakkan tangan kedua naik-turun untuk ganti cahaya'
      } else if (moodHand.rawY < 0.68) {
        desiredTint = 2
        hudTitle = 'Island · Subuh'
        hudSubtitle = 'Gerakkan tangan kedua naik-turun untuk ganti cahaya'
      } else {
        desiredTint = 0
        hudTitle = 'Island · Arktik'
        hudSubtitle = 'Gerakkan tangan kedua naik-turun untuk ganti cahaya'
      }
    } else if (parsed.length >= 1 || (this.stableSingleCount >= 0 && nowMs - this.lastHandSeenAt < 420)) {
      const h = parsed[0] ?? null
      if (h) {
        if (this.stableSingleCount < 0) {
          this.stableSingleCount = h.count
          this.candidateCount = h.count
          this.candidateSince = nowMs
        } else if (h.count !== this.stableSingleCount) {
          if (h.count !== this.candidateCount) {
            this.candidateCount = h.count
            this.candidateSince = nowMs
          } else {
            const holdNeeded = this.stableSingleCount === 1 ? 210 : 140
            if (nowMs - this.candidateSince >= holdNeeded) {
              this.stableSingleCount = h.count
            }
          }
        } else {
          this.candidateCount = h.count
        }

        if (h.palm.x < -0.22) this.stageSide = 1
        else if (h.palm.x > 0.22) this.stageSide = -1
      }

      const count = this.stableSingleCount
      activeCounts = [count]
      desiredMasterOpacity = 1.0

      const oppositeStageX = this.stageSide * Math.min(2.05, halfW * 0.43)
      const stageY = h ? THREE.MathUtils.clamp(h.palm.y * 0.30, -0.35, 0.38) : this.originTo.y

      if (count === 0) {
        desiredMode = 'WAVE'
        desiredOrigin.set(oppositeStageX, stageY, 0)
        desiredScale = 1.08
        hudTitle = 'Wave'
        hudSubtitle = '0 Jari'
      } else if (count === 1) {
        desiredMode = 'ECLIPSE'
        if (h) {
          desiredOrigin.set(
            THREE.MathUtils.clamp(oppositeStageX * 0.84 + h.indexTip.x * 0.16, -halfW * 0.56, halfW * 0.56),
            THREE.MathUtils.clamp(h.indexTip.y * 0.45, -0.45, 0.45),
            0
          )
        } else {
          desiredOrigin.set(oppositeStageX, stageY, 0)
        }
        desiredScale = 1.05
        hudTitle = 'Eclipse'
        hudSubtitle = '1 Jari'
      } else if (count === 2) {
        desiredMode = 'HEART'
        shouldPlaySong = true
        desiredOrigin.set(oppositeStageX, stageY, 0)
        desiredScale = 1.08
        hudTitle = 'Shape of My Heart'
        hudSubtitle = '2 Jari'
      } else if (count === 3) {
        desiredMode = 'SILK'
        desiredOrigin.set(oppositeStageX, stageY, 0)
        desiredScale = 1.08
        hudTitle = 'Silk'
        hudSubtitle = '3 Jari'
      } else if (count === 4) {
        desiredMode = 'VORTEX'
        desiredOrigin.set(oppositeStageX, stageY, 0)
        desiredScale = 1.08
        hudTitle = 'Vortex'
        hudSubtitle = '4 Jari'
      } else {
        desiredMode = 'ISLAND'
        if (h) {
          desiredOrigin.set(h.palm.x, THREE.MathUtils.clamp(h.palm.y + 0.52, -0.50, 0.28), 0)
          desiredScale = THREE.MathUtils.clamp(h.handSpan * 1.12, 0.94, 1.28)
        } else {
          desiredOrigin.copy(this.originTo)
          desiredScale = this.scaleTo
        }
        hudTitle = 'Island'
        hudSubtitle = '5 Jari'
      }
    } else {
      this.stableSingleCount = -1
      desiredMode = 'IDLE'
      desiredOrigin.set(0, 0, 0)
      desiredScale = 1.0
      desiredMasterOpacity = this.cameraActive ? 0.22 : 0.34
    }

    this.triggerShatterMorph(desiredMode, desiredOrigin, desiredScale)
    this.morphProgress = Math.min(1, this.morphProgress + dt * 1.08)

    this.originTo.lerp(desiredOrigin, Math.min(1, dt * 8.5))
    this.scaleTo += (desiredScale - this.scaleTo) * Math.min(1, dt * 6.5)

    // Synchronized song & dot-matrix 3D particle lyrics for 2-finger gesture
    if (shouldPlaySong && !this.songActive) {
      this.songActive = true
      this.lastLyricKey = ''
      this.lastLyricLine = -2
      void romanticSong.start()
    } else if (!shouldPlaySong && this.songActive) {
      this.songActive = false
      romanticSong.pause()
    }

    if (desiredMode === 'HEART' && this.songActive && romanticSong.hasLyrics()) {
      const loc = romanticSong.locate(romanticSong.getTime())
      const words = loc.lineData ? loc.lineData.words.map((w) => w.text) : ['Shape', 'of', 'My', 'Heart']
      const activeWord = loc.lineData ? loc.word : -1
      const key = `${loc.line}:${activeWord}:${words.join(' ')}`
      if (key !== this.lastLyricKey) {
        const lineChanged = loc.line !== this.lastLyricLine
        this.lastLyricKey = key
        this.lastLyricLine = loc.line

        if (lineChanged && this.morphProgress > 0.5) {
          this.fromPos.set(this.toPos)
          this.fromCol.set(this.toCol)
          this.fromMeta.set(this.toMeta)
          this.originFrom.copy(this.originTo)
          this.scaleFrom = this.scaleTo
          this.lyricRaster.rasterize(
            words,
            activeWord,
            this.toPos,
            this.toCol,
            this.toMeta,
            HEART_STAGE_COUNT,
            PARTICLE_COUNT - HEART_STAGE_COUNT
          )
          this.shatterStrength = 0.42
          this.morphProgress = 0.12
        } else {
          this.lyricRaster.rasterize(
            words,
            activeWord,
            this.toPos,
            this.toCol,
            this.toMeta,
            HEART_STAGE_COUNT,
            PARTICLE_COUNT - HEART_STAGE_COUNT
          )
          if (this.morphProgress >= 0.96) {
            this.fromPos.set(this.toPos.subarray(HEART_STAGE_COUNT * 3), HEART_STAGE_COUNT * 3)
            this.fromCol.set(this.toCol.subarray(HEART_STAGE_COUNT * 3), HEART_STAGE_COUNT * 3)
            this.fromMeta.set(this.toMeta.subarray(HEART_STAGE_COUNT * 3), HEART_STAGE_COUNT * 3)
          }
        }
        ;(this.geom.attributes.position as THREE.BufferAttribute).needsUpdate = true
        ;(this.geom.attributes.aPosTo as THREE.BufferAttribute).needsUpdate = true
        ;(this.geom.attributes.aColFrom as THREE.BufferAttribute).needsUpdate = true
        ;(this.geom.attributes.aColTo as THREE.BufferAttribute).needsUpdate = true
        ;(this.geom.attributes.aMetaFrom as THREE.BufferAttribute).needsUpdate = true
        ;(this.geom.attributes.aMetaTo as THREE.BufferAttribute).needsUpdate = true
      }
    }

    const u = this.mat.uniforms
    u.uTime.value = t
    u.uMorph.value = this.morphProgress
    u.uShatterAmp.value = this.shatterStrength
    u.uOriginFrom.value.copy(this.originFrom)
    u.uOriginTo.value.copy(this.originTo)
    u.uScaleFrom.value = this.scaleFrom
    u.uScaleTo.value = this.scaleTo
    u.uMasterOpacity.value +=
      (desiredMasterOpacity - u.uMasterOpacity.value) * Math.min(1, dt * 6.0)
    u.uTintMode.value = desiredTint

    this.holoMeshes.update(
      this.activeMode,
      this.originTo,
      this.scaleTo,
      this.morphProgress,
      u.uMasterOpacity.value,
      desiredTint,
      t,
      dt
    )

    this.renderer.render(this.scene, this.camera)
    this.drawDebugOverlay()

    const sig = `${activeCounts.join(',')}|${hudCombo}|${hudTitle}`
    if (sig !== this.lastHudSig) {
      this.lastHudSig = sig
      this.onHud({
        activeCounts,
        combo: hudCombo,
        title: hudTitle,
        subtitle: hudSubtitle,
      })
    }
  }

  public dispose(): void {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.onResizeBound)
    if (this.songActive) {
      this.songActive = false
      romanticSong.pause()
    }
    this.holoMeshes.dispose()
    this.geom.dispose()
    this.mat.dispose()
    this.renderer.dispose()
  }
}
