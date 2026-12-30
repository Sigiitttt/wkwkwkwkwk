import * as THREE from 'three'
import ch01Url from '@/assets/odyssey/ch01_genesis.jpg'
import ch02Url from '@/assets/odyssey/ch02_stardust.jpg'
import ch03Url from '@/assets/odyssey/ch03_awakening.jpg'
import ch04Url from '@/assets/odyssey/ch04_connection.jpg'
import ch05Url from '@/assets/odyssey/ch05_loss.jpg'
import ch06Url from '@/assets/odyssey/ch06_adrift.jpg'
import ch07Url from '@/assets/odyssey/ch07_transcendence.jpg'

export interface OdysseyChapter {
  index: number
  code: string
  title: string
  caption: string
  accent: string
}

export const ODYSSEY_CHAPTERS: OdysseyChapter[] = [
  {
    index: 0,
    code: '01',
    title: 'Asal Mula',
    caption: 'Dari debu dan gravitasi yang berputar lambat, cahaya pertama menyala.',
    accent: '#fbbf24',
  },
  {
    index: 1,
    code: '02',
    title: 'Debu Bintang',
    caption: 'Unsur yang menyusun bintang jauh di sana, diam-diam tumbuh menjadi tubuh manusia.',
    accent: '#93c5fd',
  },
  {
    index: 2,
    code: '03',
    title: 'Langkah Pertama',
    caption: 'Di bawah langit dunia yang luas, kita berlari—baru belajar menjadi hidup.',
    accent: '#5eead4',
  },
  {
    index: 3,
    code: '04',
    title: 'Dua Cahaya',
    caption: 'Suatu senja di tepi laut, dua langkah bertemu dan memilih berjalan beriringan.',
    accent: '#fde68a',
  },
  {
    index: 4,
    code: '05',
    title: 'Kehilangan & Hening',
    caption: 'Yang paling terang pun suatu saat kembali menjadi debu bintang—menyisakan sunyi yang dalam.',
    accent: '#e2e8f0',
  },
  {
    index: 5,
    code: '06',
    title: 'Mengapung Menuju Cahaya',
    caption: 'Di ruang tanpa batas, kita melepas berat dan mengapung perlahan ke arah hangatnya cahaya.',
    accent: '#fdba74',
  },
  {
    index: 6,
    code: '07',
    title: 'Kembali ke Semesta',
    caption: 'Tak ada yang benar-benar hilang; pada akhirnya kita pulang ke semesta yang melahirkan kita.',
    accent: '#f0abfc',
  },
]

const SCENE_URLS = [ch01Url, ch02Url, ch03Url, ch04Url, ch05Url, ch06Url, ch07Url]

export interface OdysseyCallbacks {
  onProgress?: (progress: number, chapterIndex: number) => void
}

interface Chapter3DLayer {
  group: THREE.Group
  uTime: { value: number }
  uFade: { value: number }
  uPixelRatio: { value: number }
  update?: (t: number, weight: number) => void
}

/**
 * Living Photorealistic + 3D Kinetic WebGL Cinema Engine for Odyssey.
 * Combines:
 *  1) Dual-phase GPU flow-map advection on 7 photorealistic 16:9 film plates so disks spin,
 *     galaxies swirl, waves roll, light pillars surge skyward, clouds drift, and tunnels rush.
 *  2) Dynamic 3D camera motion (Ken Burns + zero-G roll + click-drag & cursor depth parallax).
 *  3) Dedicated high-energy 3D Three.js particle & energy-ring rigs aligned per chapter.
 */
export class CosmicOdysseyEngine {
  private canvas: HTMLCanvasElement
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private fxStage: THREE.Group

  private cinemaMat: THREE.ShaderMaterial
  private textures: THREE.Texture[] = []
  private fxLayers: Chapter3DLayer[] = []
  private callbacks: OdysseyCallbacks

  private raf = 0
  private clock = new THREE.Clock()
  private disposed = false

  private progress = 0
  private targetProgress = 0
  private autoPlay = true
  private autoSpeed = 0.088 // ~11.4s per chapter

  private targetPointer = new THREE.Vector2(0, 0)
  private smoothPointer = new THREE.Vector2(0, 0)
  private dragOffset = new THREE.Vector2(0, 0)
  private isDragging = false
  private dragStart = new THREE.Vector2(0, 0)

  private lastReportedSig = ''
  private lastReportedChapter = 0

  private onResizeBound: () => void
  private onPointerDownBound: (e: PointerEvent) => void
  private onPointerMoveBound: (e: PointerEvent) => void
  private onPointerUpBound: () => void
  private onPointerLeaveBound: () => void
  private onWheelBound: (e: WheelEvent) => void
  private onKeyDownBound: (e: KeyboardEvent) => void

  constructor(canvas: HTMLCanvasElement, callbacks: OdysseyCallbacks = {}) {
    this.canvas = canvas
    this.callbacks = callbacks

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.setClearColor(0x020308, 1)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(46, 1, 0.1, 45)
    this.camera.position.set(0, 0, 5.4)

    const loader = new THREE.TextureLoader()
    this.textures = SCENE_URLS.map((url) => {
      const tex = loader.load(url)
      tex.colorSpace = THREE.SRGBColorSpace
      tex.minFilter = THREE.LinearMipmapLinearFilter
      tex.magFilter = THREE.LinearFilter
      tex.wrapS = THREE.ClampToEdgeWrapping
      tex.wrapT = THREE.ClampToEdgeWrapping
      return tex
    })

    // Full-screen GPU Flow-Map Animated Living Cinema Plane
    this.cinemaMat = this.buildFlowCinemaMaterial()
    const cinemaQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.cinemaMat)
    cinemaQuad.frustumCulled = false
    cinemaQuad.renderOrder = -100
    this.scene.add(cinemaQuad)

    // Dedicated 3D Kinetic Particle & Energy Rigs per Chapter
    this.fxStage = new THREE.Group()
    this.scene.add(this.fxStage)
    this.fxLayers = [
      this.buildFx01GenesisDisk(),
      this.buildFx02ChestGalaxy(),
      this.buildFx03MeadowRunner(),
      this.buildFx04TwilightEmbers(),
      this.buildFx05PillarAndRipples(),
      this.buildFx06AdriftNebula(),
      this.buildFx07PrismaticTunnel(),
    ]
    for (const layer of this.fxLayers) {
      layer.group.visible = false
      this.fxStage.add(layer.group)
    }

    this.onResizeBound = () => this.resize()
    this.onPointerDownBound = (e: PointerEvent) => {
      this.isDragging = true
      this.dragStart.set(e.clientX, e.clientY)
    }
    this.onPointerMoveBound = (e: PointerEvent) => {
      if (this.isDragging) {
        const dx = (e.clientX - this.dragStart.x) / Math.max(window.innerWidth, 1)
        const dy = (e.clientY - this.dragStart.y) / Math.max(window.innerHeight, 1)
        this.dragStart.set(e.clientX, e.clientY)
        this.dragOffset.x = THREE.MathUtils.clamp(this.dragOffset.x + dx * 1.4, -1, 1)
        this.dragOffset.y = THREE.MathUtils.clamp(this.dragOffset.y - dy * 1.4, -1, 1)
      }
      if (e.pointerType !== 'touch') {
        const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
        const ny = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1)
        this.targetPointer.set(nx, ny)
      }
    }
    this.onPointerUpBound = () => {
      this.isDragging = false
    }
    this.onPointerLeaveBound = () => {
      this.isDragging = false
      this.targetPointer.set(0, 0)
    }
    this.onWheelBound = (e: WheelEvent) => {
      e.preventDefault()
      const delta = e.deltaY * 0.00085
      this.targetProgress = THREE.MathUtils.clamp(this.targetProgress + delta, 0, ODYSSEY_CHAPTERS.length - 1)
    }
    this.onKeyDownBound = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        this.jumpToChapter(Math.min(ODYSSEY_CHAPTERS.length - 1, Math.round(this.targetProgress) + 1))
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        this.jumpToChapter(Math.max(0, Math.round(this.targetProgress) - 1))
      }
    }

    this.resize()
    window.addEventListener('resize', this.onResizeBound)
    this.canvas.addEventListener('pointerdown', this.onPointerDownBound)
    window.addEventListener('pointermove', this.onPointerMoveBound, { passive: true })
    window.addEventListener('pointerup', this.onPointerUpBound)
    window.addEventListener('pointerleave', this.onPointerLeaveBound)
    this.canvas.addEventListener('wheel', this.onWheelBound, { passive: false })
    window.addEventListener('keydown', this.onKeyDownBound)

    this.clock.start()
    this.loop()
  }

  public setAutoPlay(enabled: boolean): void {
    this.autoPlay = enabled
  }

  public jumpToChapter(index: number): void {
    this.targetProgress = THREE.MathUtils.clamp(index, 0, ODYSSEY_CHAPTERS.length - 1)
  }

  public setProgress(p: number): void {
    this.targetProgress = THREE.MathUtils.clamp(p, 0, ODYSSEY_CHAPTERS.length - 1)
  }

  private resize(): void {
    const w = this.canvas.clientWidth || window.innerWidth
    const h = this.canvas.clientHeight || window.innerHeight
    const pr = Math.min(window.devicePixelRatio || 1, 2)
    this.renderer.setPixelRatio(pr)
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / Math.max(h, 1)
    this.camera.updateProjectionMatrix()

    this.cinemaMat.uniforms.uViewportAspect.value = w / Math.max(h, 1)
    for (const layer of this.fxLayers) {
      layer.uPixelRatio.value = pr
    }
  }

  // ============================================================================
  // GPU DUAL-PHASE FLOW-MAP SHADER — Brings every photorealistic plate visibly ALIVE!
  // ============================================================================
  private buildFlowCinemaMaterial(): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTexA: { value: this.textures[0] },
        uTexB: { value: this.textures[1] },
        uIdxA: { value: 0 },
        uIdxB: { value: 1 },
        uMix: { value: 0 },
        uLocalA: { value: 0 },
        uLocalB: { value: 0 },
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uViewportAspect: { value: 16 / 9 },
        uImageAspect: { value: 16 / 9 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.999, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uTexA;
        uniform sampler2D uTexB;
        uniform float uIdxA;
        uniform float uIdxB;
        uniform float uMix;
        uniform float uLocalA;
        uniform float uLocalB;
        uniform float uTime;
        uniform vec2 uPointer;
        uniform float uViewportAspect;
        uniform float uImageAspect;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise2(p);
            p = p * 2.05 + vec2(7.3, 11.1);
            a *= 0.5;
          }
          return v;
        }

        // Aspect-correct cover UV with comfortable 15% overscan for bold dynamic camera motion
        vec2 coverUv(vec2 uv) {
          vec2 c = uv - 0.5;
          if (uViewportAspect > uImageAspect) {
            c.y *= uImageAspect / uViewportAspect;
          } else {
            c.x *= uViewportAspect / uImageAspect;
          }
          c *= 0.85;
          return c + 0.5;
        }

        // Dual-phase seamless looping UV advection (Wallpaper Engine / LoL login VFX technique!)
        vec3 sampleFlow(sampler2D tex, vec2 uv, vec2 flowVec, float speed, float strength) {
          float p0 = fract(uTime * speed);
          float p1 = fract(uTime * speed + 0.5);
          float w  = abs(2.0 * p0 - 1.0);
          vec2 uv0 = clamp(uv - flowVec * (p0 - 0.5) * strength, 0.002, 0.998);
          vec2 uv1 = clamp(uv - flowVec * (p1 - 0.5) * strength, 0.002, 0.998);
          return mix(texture2D(tex, uv0).rgb, texture2D(tex, uv1).rgb, w);
        }

        vec3 sampleLivingScene(sampler2D tex, float idx, vec2 baseUv, float localT, float t) {
          vec2 p = baseUv - 0.5;

          // 1) BOLD, unmistakable cinematic camera motion per chapter
          float zoom = 1.0;
          vec2 pan = vec2(0.0);
          float roll = 0.0;

          if (idx < 0.5) {
            // 01 Asal Mula: sweeping orbital zoom-in + graceful tilt
            zoom = 1.06 - localT * 0.16;
            roll = sin(t * 0.28) * 0.055;
            pan = vec2(sin(t * 0.22) * 0.018, cos(t * 0.18) * 0.012);
          } else if (idx < 1.5) {
            // 02 Debu Bintang: floating upward & slowly pushing into the galaxy chest
            zoom = 1.05 - localT * 0.15;
            pan = vec2(sin(t * 0.30) * 0.016, (localT - 0.5) * 0.048 + sin(t * 0.55) * 0.012);
            roll = sin(t * 0.24) * 0.025;
          } else if (idx < 2.5) {
            // 03 Langkah Pertama: energetic forward running tracking shot + rhythmic stride bob!
            zoom = 1.08 - localT * 0.18 - abs(sin(t * 3.8)) * 0.012;
            pan = vec2(sin(t * 1.9) * 0.014, abs(sin(t * 3.8)) * 0.016);
            roll = sin(t * 1.9) * 0.022;
          } else if (idx < 3.5) {
            // 04 Dua Cahaya: romantic coastal gliding pan + gentle walking rhythm
            zoom = 1.05 - localT * 0.12;
            pan = vec2((localT - 0.5) * 0.065, sin(t * 1.7) * 0.008);
            roll = sin(t * 0.35) * 0.018;
          } else if (idx < 4.5) {
            // 05 Kehilangan & Hening: majestic upward ascension along the white pillar
            zoom = 1.06 - localT * 0.14;
            pan = vec2(sin(t * 0.25) * 0.012, (localT - 0.3) * 0.060);
          } else if (idx < 5.5) {
            // 06 Mengapung Menuju Cahaya: unmistakable zero-G weightless float & slow roll!
            zoom = 1.07 - localT * 0.15 + sin(t * 0.45) * 0.022;
            roll = sin(t * 0.42) * 0.095;
            pan = vec2(sin(t * 0.36) * 0.032, cos(t * 0.48) * 0.028);
          } else {
            // 07 Kembali ke Semesta: soaring pull into the rotating prismatic wormhole!
            zoom = 1.09 - localT * 0.20 + sin(t * 0.65) * 0.016;
            roll = sin(t * 0.38) * 0.055;
            pan = vec2(cos(t * 0.42) * 0.015, sin(t * 0.52) * 0.020);
          }

          float cr = cos(roll), sr = sin(roll);
          p = mat2(cr, -sr, sr, cr) * p;
          vec2 uv = p * zoom + 0.5 + pan;

          // 2) Rich interactive 2.5D depth parallax from cursor & click-drag
          vec3 preview = texture2D(tex, clamp(uv, 0.002, 0.998)).rgb;
          float lum = dot(preview, vec3(0.299, 0.587, 0.114));
          float centerWeight = 1.0 - smoothstep(0.0, 0.72, length(uv - 0.5));
          float depth = mix(centerWeight, lum, 0.48);
          uv += uPointer * (0.022 + depth * 0.048);

          // 3) PER-SCENE REAL CONTINUOUS DUAL-PHASE FLOW-MAP ANIMATION!
          vec3 col = preview;
          float breathe = 0.5 + 0.5 * sin(t * 2.1);

          if (idx < 0.5) {
            // 01 Asal Mula: Continuous swirling orbital rotation of the golden accretion disk!
            vec2 d = uv - vec2(0.50, 0.50);
            // Perspective-elliptical tangent matching the tilted disk
            vec2 ell = vec2(d.x, d.y * 1.95);
            float r = length(ell) + 0.001;
            vec2 tang = vec2(-ell.y, ell.x / 1.95) / r;
            float diskMask = smoothstep(0.06, 0.16, r) * smoothstep(0.68, 0.24, r);
            vec2 flow = tang * diskMask * 1.25 + vec2(0.18, 0.10) * (1.0 - diskMask) * 0.45;
            col = sampleFlow(tex, uv, flow, 0.22, 0.095);
            // Pulsing solar corona rays
            float ang = atan(d.y, d.x);
            float rays = pow(0.5 + 0.5 * sin(ang * 10.0 - t * 1.1), 2.5) * exp(-length(d) * 4.2);
            col += vec3(1.0, 0.74, 0.34) * (exp(-length(d) * 5.2) * (0.08 + breathe * 0.14) + rays * 0.18);
          } else if (idx < 1.5) {
            // 02 Debu Bintang: Continuous spinning spiral galaxy inside chest + billowing clouds!
            vec2 dc = uv - vec2(0.50, 0.34);
            float rc = length(dc) + 0.001;
            vec2 swirl = vec2(-dc.y, dc.x) / rc;
            float galMask = exp(-rc * 10.5);
            // Upward/outward slow cumulus cloud billow on shoulders & mist
            float cloudMask = (1.0 - galMask) * smoothstep(0.15, 0.75, lum);
            vec2 cloudFlow = vec2(sin(uv.y * 8.0) * 0.35, 0.55) * cloudMask;
            col = sampleFlow(tex, uv, swirl * galMask * 1.6 + cloudFlow * 0.45, 0.28, 0.085);
            col += vec3(1.0, 0.68, 0.36) * exp(-rc * 8.5) * (0.10 + breathe * 0.16);
          } else if (idx < 2.5) {
            // 03 Langkah Pertama: Rushing forward meadow wind + pulsing glowing runner energy!
            float grassMask = smoothstep(0.45, 0.10, uv.y);
            // Meadow rushes toward bottom corners like running forward at speed
            vec2 runFlow = vec2((uv.x - 0.5) * 1.1, -0.85) * grassMask;
            // Subtle swirling clouds on the giant Earth behind
            float earthMask = smoothstep(0.46, 0.72, uv.y) * smoothstep(0.52, 0.15, abs(uv.x - 0.5));
            vec2 earthFlow = vec2(0.35, 0.04) * earthMask;
            // Keep the runner silhouette razor sharp in the middle!
            float runnerSafe = exp(-length((uv - vec2(0.50, 0.47)) * vec2(3.6, 2.2)) * 2.4);
            vec2 totalFlow = (runFlow + earthFlow) * (1.0 - runnerSafe * 0.92);
            col = sampleFlow(tex, uv, totalFlow, 0.48, 0.075);
            // Vibrant turquoise bioluminescent pulse around the runner & grass glow
            float runGlow = exp(-length((uv - vec2(0.50, 0.46)) * vec2(2.8, 2.0)) * 2.4);
            col += vec3(0.28, 0.98, 0.94) * runGlow * (0.06 + abs(sin(t * 3.8)) * 0.14);
          } else if (idx < 3.5) {
            // 04 Dua Cahaya: Continuously rolling twilight ocean surf + shimmering wet sand + drifting clouds!
            float seaMask = smoothstep(0.56, 0.20, uv.y) * smoothstep(0.86, 0.22, uv.x);
            float cloudMask = smoothstep(0.54, 0.85, uv.y);
            // Keep the walking couple sharp!
            float coupleSafe = exp(-length((uv - vec2(0.50, 0.47)) * vec2(2.8, 1.9)) * 2.5);
            vec2 seaFlow = vec2(0.85, -0.45) * seaMask;
            vec2 skyFlow = vec2(0.38, 0.02) * cloudMask;
            vec2 totalFlow = (seaFlow + skyFlow) * (1.0 - coupleSafe * 0.92);
            col = sampleFlow(tex, uv, totalFlow, 0.32, 0.072);
            // Living shimmering water highlights & golden breathing aura on right partner
            float shimmer = sin(uv.y * 55.0 - t * 3.6 + uv.x * 12.0) * 0.5 + 0.5;
            col += vec3(1.0, 0.82, 0.48) * exp(-length(uv - vec2(0.56, 0.48)) * 5.2) * (0.08 + breathe * 0.12);
            col += vec3(1.0, 0.78, 0.44) * smoothstep(0.35, 0.05, uv.y) * exp(-abs(uv.x - 0.56) * 6.5) * shimmer * 0.12;
          } else if (idx < 4.5) {
            // 05 Kehilangan & Hening: Surging upward white cosmic light pillar + expanding concentric ripples!
            float pillarMask = exp(-abs(uv.x - 0.50) * 7.5) * smoothstep(0.24, 0.42, uv.y);
            float ripMask = smoothstep(0.36, 0.06, uv.y);
            vec2 dRip = uv - vec2(0.50, 0.21);
            vec2 radDir = normalize(vec2(dRip.x, dRip.y * 2.2) + 0.0001);
            // Keep seated meditating silhouette crisp
            float personSafe = exp(-length((uv - vec2(0.50, 0.26)) * vec2(6.5, 5.2)) * 2.4);
            vec2 totalFlow = (vec2(0.0, 1.35) * pillarMask + radDir * 0.85 * ripMask) * (1.0 - personSafe * 0.95);
            col = sampleFlow(tex, uv, totalFlow, 0.44, 0.088);
            // Intense breathing white pillar surge
            float surge = 0.5 + 0.5 * sin(uv.y * 10.0 - t * 4.2);
            col += vec3(0.88, 0.95, 1.0) * pillarMask * (0.08 + surge * 0.18);
          } else if (idx < 5.5) {
            // 06 Mengapung Menuju Cahaya: Expanding golden nebula clouds & drifting sunlit Earth horizon!
            vec2 d = uv - vec2(0.52, 0.54);
            float r = length(d) + 0.001;
            // Keep floating traveler crisp while nebula & clouds flow dramatically around them
            float humanSafe = exp(-length((uv - vec2(0.49, 0.52)) * vec2(3.4, 2.8)) * 2.2);
            vec2 nebFlow = (d / r) * 0.72 * smoothstep(0.05, 0.45, r);
            float cloudFloor = smoothstep(0.32, 0.04, uv.y);
            vec2 totalFlow = (nebFlow + vec2(-0.65, -0.18) * cloudFloor) * (1.0 - humanSafe * 0.85);
            col = sampleFlow(tex, uv, totalFlow, 0.24, 0.085);
            // Warm volumetric golden god-rays pulsing from behind the floating human
            float ang = atan(d.y, d.x);
            float rays = pow(0.5 + 0.5 * sin(ang * 8.0 + t * 0.8), 2.0) * exp(-r * 3.0);
            col += vec3(1.0, 0.74, 0.36) * (exp(-r * 3.6) * (0.08 + breathe * 0.12) + rays * 0.16);
          } else {
            // 07 Kembali ke Semesta: Continuously spinning & rushing prismatic wormhole tunnel!
            vec2 d = uv - vec2(0.50, 0.50);
            float r = length(d) + 0.001;
            vec2 rad = d / r;
            vec2 swirl = vec2(-d.y, d.x) / r;
            // Keep the ascending human serenely crisp in center while the entire cosmic tunnel spins & rushes!
            float humanSafe = exp(-length((uv - vec2(0.50, 0.50)) * vec2(5.2, 2.2)) * 2.4);
            vec2 tunnelFlow = (rad * 0.95 + swirl * 0.75) * smoothstep(0.08, 0.24, r) * (1.0 - humanSafe * 0.92);
            col = sampleFlow(tex, uv, tunnelFlow, 0.36, 0.095);
            // Shimmering prismatic dispersion rings expanding outward
            float ringWave = 0.5 + 0.5 * sin(r * 24.0 - t * 3.8);
            vec3 prism = 0.55 + 0.45 * cos(6.28318 * (r * 2.2 - t * 0.35 + vec3(0.0, 0.33, 0.67)));
            col += prism * ringWave * smoothstep(0.08, 0.46, r) * smoothstep(0.75, 0.28, r) * 0.20;
          }

          return col;
        }

        void main() {
          vec2 baseUv = coverUv(vUv);

          vec3 colA = sampleLivingScene(uTexA, uIdxA, baseUv, uLocalA, uTime);
          vec3 colB = sampleLivingScene(uTexB, uIdxB, baseUv, uLocalB, uTime);

          // Organic stardust-cloud filmic cross-dissolve + transition bloom
          float cloudMask = fbm(vUv * 4.2 + vec2(uTime * 0.06, -uTime * 0.05));
          float dissolve = smoothstep(
            clamp(uMix * 1.45 - 0.45, 0.0, 1.0),
            clamp(uMix * 1.45, 0.0, 1.0),
            1.0 - cloudMask * 0.55
          );
          float blend = mix(smoothstep(0.0, 1.0, uMix), dissolve, 0.45);
          vec3 col = mix(colA, colB, blend);

          float transPeak = sin(uMix * 3.14159);
          col += vec3(0.18, 0.16, 0.22) * transPeak * transPeak * 0.45;

          float vig = smoothstep(1.48, 0.46, length(vUv - 0.5) * 1.56);
          col *= mix(0.70, 1.0, vig);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  }

  // ============================================================================
  // 3D KINETIC FOREGROUND VFX LAYERS (Aligned in 3D perspective to each chapter!)
  // ============================================================================

  // 01 Asal Mula: 4,200 real 3D orbiting golden-silver accretion stardust particles
  private buildFx01GenesisDisk(): Chapter3DLayer {
    const group = new THREE.Group()
    const uTime = { value: 0 }
    const uFade = { value: 0 }
    const uPixelRatio = { value: Math.min(window.devicePixelRatio || 1, 2) }

    const disk = new THREE.Group()
    disk.rotation.set(0.95, 0, 0.26)
    group.add(disk)

    const count = 4200
    const pos = new Float32Array(count * 3)
    const meta = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const r = 0.72 + Math.pow(Math.random(), 0.72) * 3.4
      const th = Math.random() * Math.PI * 2
      pos[i * 3] = Math.cos(th) * r
      pos[i * 3 + 1] = (Math.random() - 0.5) * 0.18
      pos[i * 3 + 2] = Math.sin(th) * r
      meta[i * 3] = r
      meta[i * 3 + 1] = Math.random()
      meta[i * 3 + 2] = Math.random() * 6.28
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3))

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uFade, uPixelRatio },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 aMeta;
        varying float vRad;
        varying float vRand;
        void main() {
          float ang = uTime * (0.68 / pow(max(aMeta.x, 0.6), 0.72));
          float c = cos(ang), s = sin(ang);
          vec3 p = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vRad = clamp((aMeta.x - 0.7) / 3.4, 0.0, 1.0);
          vRand = aMeta.y;
          gl_PointSize = clamp((4.8 + vRand * 6.8) * uPixelRatio / max(-mv.z, 1.0), 1.2, 8.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vRad;
        varying float vRand;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = pow(smoothstep(0.5, 0.04, d), 1.7);
          vec3 col = mix(vec3(1.0, 0.86, 0.46), vec3(0.76, 0.86, 1.0), vRad * 0.65);
          gl_FragColor = vec4(col, g * (0.45 + vRand * 0.45) * uFade);
        }
      `,
    })
    disk.add(new THREE.Points(geo, mat))

    return { group, uTime, uFade, uPixelRatio }
  }

  // 02 Debu Bintang: 2,400 real 3D spinning spiral galaxy stars radiating out from chest + floating star mist
  private buildFx02ChestGalaxy(): Chapter3DLayer {
    const group = new THREE.Group()
    const uTime = { value: 0 }
    const uFade = { value: 0 }
    const uPixelRatio = { value: Math.min(window.devicePixelRatio || 1, 2) }

    const count = 2400
    const pos = new Float32Array(count * 3)
    const meta = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const inChest = i < count * 0.62
      if (inChest) {
        const arm = (i % 3) * ((Math.PI * 2) / 3)
        const r = Math.pow(Math.random(), 1.25) * 0.72
        const th = arm + r * 6.5 + (Math.random() - 0.5) * 0.7
        pos[i * 3] = Math.cos(th) * r
        pos[i * 3 + 1] = Math.sin(th) * r - 0.74
        pos[i * 3 + 2] = (Math.random() - 0.5) * 0.35
        meta[i * 3] = r / 0.72
        meta[i * 3 + 1] = Math.random()
        meta[i * 3 + 2] = 0
      } else {
        pos[i * 3] = (Math.random() - 0.5) * 8.2
        pos[i * 3 + 1] = (Math.random() - 0.5) * 5.0
        pos[i * 3 + 2] = (Math.random() - 0.5) * 3.2
        meta[i * 3] = Math.random()
        meta[i * 3 + 1] = Math.random()
        meta[i * 3 + 2] = 1
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3))

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uFade, uPixelRatio },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 aMeta;
        varying float vKind;
        varying float vRad;
        varying float vRand;
        void main() {
          vec3 p = position;
          if (aMeta.z < 0.5) {
            vec2 c = vec2(p.x, p.y + 0.74);
            float ang = uTime * (0.48 + (1.0 - aMeta.x) * 0.65);
            float cs = cos(ang), sn = sin(ang);
            p.x = c.x * cs - c.y * sn;
            p.y = c.x * sn + c.y * cs - 0.74;
          } else {
            p.y = mod(p.y + uTime * (0.14 + aMeta.x * 0.14) + 2.5, 5.0) - 2.5;
            p.x += sin(uTime * 0.6 + aMeta.y * 6.28) * 0.22;
          }
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vKind = aMeta.z;
          vRad = aMeta.x;
          vRand = aMeta.y;
          float sz = (vKind < 0.5 ? mix(8.5, 3.8, vRad) : (4.0 + vRand * 6.0)) * uPixelRatio / max(-mv.z, 1.0);
          gl_PointSize = clamp(sz, 1.1, 8.2);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vKind;
        varying float vRad;
        varying float vRand;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = pow(smoothstep(0.5, 0.04, d), 1.7);
          vec3 col = vKind < 0.5
            ? mix(vec3(1.0, 0.84, 0.44), vec3(0.42, 0.74, 1.0), smoothstep(0.1, 0.85, vRad))
            : mix(vec3(0.76, 0.88, 1.0), vec3(1.0, 0.84, 0.58), vRand * 0.45);
          gl_FragColor = vec4(col, g * (vKind < 0.5 ? 0.78 : 0.58) * uFade);
        }
      `,
    })
    group.add(new THREE.Points(geo, mat))

    return { group, uTime, uFade, uPixelRatio }
  }

  // 03 Langkah Pertama: 1,900 high-speed glowing cyan fireflies & wildflower petals zooming past camera
  private buildFx03MeadowRunner(): Chapter3DLayer {
    const group = new THREE.Group()
    const uTime = { value: 0 }
    const uFade = { value: 0 }
    const uPixelRatio = { value: Math.min(window.devicePixelRatio || 1, 2) }

    const count = 1900
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 9.0
      pos[i * 3 + 1] = -2.4 + Math.random() * 4.8
      pos[i * 3 + 2] = (Math.random() - 0.5) * 5.6
      seed[i * 3] = Math.random()
      seed[i * 3 + 1] = Math.random()
      seed[i * 3 + 2] = Math.random() * 6.28
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3))

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uFade, uPixelRatio },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 aSeed;
        varying float vKind;
        varying float vPulse;
        varying float vDepth;
        void main() {
          vec3 p = position;
          // Fast forward rush toward viewer as if sprinting across the moonlit meadow!
          p.z = mod(p.z + uTime * (1.35 + aSeed.x * 1.65) + 2.8, 5.6) - 2.8;
          p.x += sin(uTime * 2.2 + aSeed.z) * 0.24;
          p.y += cos(uTime * 1.8 + aSeed.z) * 0.16;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vKind = aSeed.y;
          vPulse = 0.50 + 0.50 * sin(uTime * 4.2 + aSeed.z);
          vDepth = smoothstep(-2.8, -0.5, p.z) * smoothstep(2.8, 1.4, p.z);
          gl_PointSize = clamp((5.5 + aSeed.x * 8.5) * uPixelRatio / max(-mv.z, 1.0), 1.2, 9.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vKind;
        varying float vPulse;
        varying float vDepth;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = pow(smoothstep(0.5, 0.04, d), 1.6);
          vec3 col = vKind < 0.65 ? vec3(0.32, 0.98, 0.92) : vKind < 0.85 ? vec3(1.0, 0.82, 0.48) : vec3(0.95, 0.55, 0.86);
          gl_FragColor = vec4(col, g * vPulse * vDepth * 0.86 * uFade);
        }
      `,
    })
    group.add(new THREE.Points(geo, mat))

    return { group, uTime, uFade, uPixelRatio }
  }

  // 04 Dua Cahaya: 1,600 golden embers lifting off the luminous right partner into the twilight breeze
  private buildFx04TwilightEmbers(): Chapter3DLayer {
    const group = new THREE.Group()
    const uTime = { value: 0 }
    const uFade = { value: 0 }
    const uPixelRatio = { value: Math.min(window.devicePixelRatio || 1, 2) }

    const count = 1600
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const fromPartner = i < count * 0.65
      pos[i * 3] = fromPartner ? 0.45 + (Math.random() - 0.5) * 1.4 : (Math.random() - 0.5) * 8.2
      pos[i * 3 + 1] = -2.2 + Math.random() * 4.4
      pos[i * 3 + 2] = (Math.random() - 0.5) * 2.4
      seed[i * 3] = Math.random()
      seed[i * 3 + 1] = Math.random()
      seed[i * 3 + 2] = Math.random() * 6.28
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3))

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uFade, uPixelRatio },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 aSeed;
        varying float vLife;
        varying float vWarm;
        void main() {
          float life = fract(aSeed.x + uTime * (0.14 + aSeed.y * 0.12));
          vec3 p = position;
          p.y = -1.6 + life * 3.8;
          p.x += sin(uTime * 1.2 + aSeed.z + life * 3.0) * 0.34 + life * 0.85;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vLife = sin(life * 3.14159);
          vWarm = aSeed.y;
          gl_PointSize = clamp((4.8 + aSeed.y * 7.5) * uPixelRatio / max(-mv.z, 1.0), 1.1, 8.2);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vLife;
        varying float vWarm;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = pow(smoothstep(0.5, 0.04, d), 1.7);
          vec3 col = mix(vec3(1.0, 0.72, 0.34), vec3(1.0, 0.96, 0.80), vWarm);
          gl_FragColor = vec4(col, g * vLife * 0.82 * uFade);
        }
      `,
    })
    group.add(new THREE.Points(geo, mat))

    return { group, uTime, uFade, uPixelRatio }
  }

  // 05 Kehilangan & Hening: 4,200 expanding 3D concentric starlight ripples + surging vertical white plasma pillar!
  private buildFx05PillarAndRipples(): Chapter3DLayer {
    const group = new THREE.Group()
    const uTime = { value: 0 }
    const uFade = { value: 0 }
    const uPixelRatio = { value: Math.min(window.devicePixelRatio || 1, 2) }

    const count = 4200
    const pos = new Float32Array(count * 3)
    const meta = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const isPillar = i < count * 0.52
      if (isPillar) {
        const spread = Math.pow(Math.random(), 1.6) * 0.75
        const th = Math.random() * Math.PI * 2
        pos[i * 3] = Math.cos(th) * spread
        pos[i * 3 + 1] = -1.2 + Math.random() * 4.4
        pos[i * 3 + 2] = Math.sin(th) * spread
        meta[i * 3] = Math.random()
        meta[i * 3 + 1] = Math.random() * 6.28
        meta[i * 3 + 2] = 0
      } else {
        const r = 0.35 + Math.random() * 3.8
        const th = Math.random() * Math.PI * 2
        pos[i * 3] = Math.cos(th) * r
        pos[i * 3 + 1] = -1.32
        pos[i * 3 + 2] = Math.sin(th) * r * 0.45
        meta[i * 3] = r
        meta[i * 3 + 1] = th
        meta[i * 3 + 2] = 1
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3))

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uFade, uPixelRatio },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 aMeta;
        varying float vBright;
        void main() {
          vec3 p = position;
          if (aMeta.z < 0.5) {
            // Blazing silver-white stardust filaments shooting skyward up the central light pillar
            float life = fract(aMeta.x + uTime * 0.34);
            p.y = -1.15 + life * 4.4;
            float swirl = uTime * 1.4 + life * 5.0 + aMeta.y;
            float rad = length(p.xz) * (0.45 + life * 1.45);
            p.x = cos(swirl) * rad;
            p.z = sin(swirl) * rad;
            vBright = sin(life * 3.14159);
          } else {
            // Concentric liquid-starlight ripples continuously expanding outward!
            float r = mod(aMeta.x + uTime * 0.72, 4.0) + 0.25;
            float th = aMeta.y + uTime * 0.14;
            p = vec3(cos(th) * r, -1.28 + sin(r * 8.0 - uTime * 4.0) * 0.03, sin(th) * r * 0.42);
            vBright = smoothstep(4.2, 0.4, r) * (0.45 + 0.55 * sin(r * 11.0));
          }
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp((4.8 + vBright * 5.5) * uPixelRatio / max(-mv.z, 1.0), 1.1, 7.8);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vBright;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = pow(smoothstep(0.5, 0.04, d), 1.65);
          gl_FragColor = vec4(vec3(0.88, 0.94, 1.0), g * vBright * 0.84 * uFade);
        }
      `,
    })
    group.add(new THREE.Points(geo, mat))

    return { group, uTime, uFade, uPixelRatio }
  }

  // 06 Mengapung Menuju Cahaya: 2,800 weightless golden cosmic dust motes & diagonal sunlit starlight stream
  private buildFx06AdriftNebula(): Chapter3DLayer {
    const group = new THREE.Group()
    const uTime = { value: 0 }
    const uFade = { value: 0 }
    const uPixelRatio = { value: Math.min(window.devicePixelRatio || 1, 2) }

    const count = 2800
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 9.2
      pos[i * 3 + 1] = (Math.random() - 0.5) * 5.4
      pos[i * 3 + 2] = (Math.random() - 0.5) * 4.8
      seed[i * 3] = Math.random()
      seed[i * 3 + 1] = Math.random()
      seed[i * 3 + 2] = Math.random() * 6.28
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3))

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uFade, uPixelRatio },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 aSeed;
        varying float vWarm;
        varying float vTwinkle;
        void main() {
          vec3 p = position;
          // Diagonal golden cosmic stream drifting gently past the weightless traveler
          p.x = mod(p.x - uTime * (0.36 + aSeed.x * 0.44) + 4.6, 9.2) - 4.6;
          p.y = mod(p.y - uTime * (0.28 + aSeed.y * 0.34) + 2.7, 5.4) - 2.7;
          p.z = mod(p.z + uTime * (0.45 + aSeed.x * 0.55) + 2.4, 4.8) - 2.4;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vWarm = aSeed.y;
          vTwinkle = 0.45 + 0.55 * sin(uTime * 3.0 + aSeed.z);
          gl_PointSize = clamp((4.8 + aSeed.x * 8.2) * uPixelRatio / max(-mv.z, 1.0), 1.2, 8.6);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vWarm;
        varying float vTwinkle;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = pow(smoothstep(0.5, 0.04, d), 1.7);
          vec3 col = mix(vec3(1.0, 0.68, 0.28), vec3(1.0, 0.96, 0.82), vWarm);
          gl_FragColor = vec4(col, g * vTwinkle * 0.82 * uFade);
        }
      `,
    })
    group.add(new THREE.Points(geo, mat))

    return { group, uTime, uFade, uPixelRatio }
  }

  // 07 Kembali ke Semesta: 4,200 warp-speed prismatic tunnel streaks + rotating iridescent 3D energy halos!
  private buildFx07PrismaticTunnel(): Chapter3DLayer {
    const group = new THREE.Group()
    const uTime = { value: 0 }
    const uFade = { value: 0 }
    const uPixelRatio = { value: Math.min(window.devicePixelRatio || 1, 2) }

    const count = 4200
    const pos = new Float32Array(count * 3)
    const meta = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const th = Math.random() * Math.PI * 2
      const r = 0.55 + Math.pow(Math.random(), 0.72) * 3.5
      pos[i * 3] = Math.cos(th) * r
      pos[i * 3 + 1] = Math.sin(th) * r
      pos[i * 3 + 2] = (Math.random() - 0.5) * 6.8
      meta[i * 3] = Math.random()
      meta[i * 3 + 1] = Math.random()
      meta[i * 3 + 2] = th
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3))

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uFade, uPixelRatio },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 aMeta;
        varying float vHue;
        varying float vDepth;
        void main() {
          vec3 p = position;
          float z = mod(p.z + uTime * (1.85 + aMeta.x * 2.1) + 3.4, 6.8) - 3.4;
          float twist = uTime * 0.34 + z * 0.22;
          float c = cos(twist), s = sin(twist);
          vec3 q = vec3(p.x * c - p.y * s, p.x * s + p.y * c, z);
          vec4 mv = modelViewMatrix * vec4(q, 1.0);
          vHue = fract(aMeta.y + uTime * 0.08);
          vDepth = smoothstep(-3.4, -0.6, z) * smoothstep(3.4, 1.4, z);
          gl_PointSize = clamp((5.2 + aMeta.x * 8.2) * uPixelRatio / max(-mv.z, 1.0), 1.2, 8.8);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vHue;
        varying float vDepth;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = pow(smoothstep(0.5, 0.04, d), 1.6);
          vec3 prism = 0.58 + 0.42 * cos(6.28318 * (vHue + vec3(0.0, 0.33, 0.67)));
          vec3 col = mix(vec3(1.0, 0.86, 0.48), prism, 0.66);
          gl_FragColor = vec4(col, g * vDepth * 0.86 * uFade);
        }
      `,
    })
    group.add(new THREE.Points(geo, mat))

    return { group, uTime, uFade, uPixelRatio }
  }

  private loop(): void {
    if (this.disposed) return
    this.raf = requestAnimationFrame(() => this.loop())

    const dt = Math.min(this.clock.getDelta(), 0.05)
    const t = this.clock.elapsedTime

    if (this.autoPlay) {
      this.targetProgress += dt * this.autoSpeed
      if (this.targetProgress > ODYSSEY_CHAPTERS.length - 1 + 0.78) {
        this.targetProgress = 0
      }
    }

    const clampedTarget = Math.min(this.targetProgress, ODYSSEY_CHAPTERS.length - 1)
    this.progress += (clampedTarget - this.progress) * Math.min(1, dt * 4.2)
    if (Math.abs(clampedTarget - this.progress) < 0.0008) this.progress = clampedTarget

    // Gently decay drag offset back toward neutral when released
    if (!this.isDragging) {
      this.dragOffset.multiplyScalar(Math.pow(0.28, dt))
    }

    const combinedPointerX = THREE.MathUtils.clamp(this.targetPointer.x * 0.75 + this.dragOffset.x, -1.2, 1.2)
    const combinedPointerY = THREE.MathUtils.clamp(this.targetPointer.y * 0.75 + this.dragOffset.y, -1.2, 1.2)
    this.smoothPointer.lerp(new THREE.Vector2(combinedPointerX, combinedPointerY), Math.min(1, dt * 4.5))

    const maxIdx = ODYSSEY_CHAPTERS.length - 1
    const iA = Math.min(maxIdx, Math.max(0, Math.floor(this.progress)))
    const iB = Math.min(maxIdx, iA + 1)
    const frac = this.progress - iA
    const mixAmt = THREE.MathUtils.smoothstep(frac, 0.62, 1.0)

    this.cinemaMat.uniforms.uTexA.value = this.textures[iA]
    this.cinemaMat.uniforms.uTexB.value = this.textures[iB]
    this.cinemaMat.uniforms.uIdxA.value = iA
    this.cinemaMat.uniforms.uIdxB.value = iB
    this.cinemaMat.uniforms.uMix.value = iA === iB ? 0 : mixAmt
    this.cinemaMat.uniforms.uLocalA.value = frac
    this.cinemaMat.uniforms.uLocalB.value = Math.max(0, frac - 0.62)
    this.cinemaMat.uniforms.uTime.value = t
    this.cinemaMat.uniforms.uPointer.value.copy(this.smoothPointer)

    // Dynamic 3D perspective parallax on foreground VFX stage
    this.fxStage.rotation.y = THREE.MathUtils.lerp(this.fxStage.rotation.y, this.smoothPointer.x * 0.24, Math.min(1, dt * 4.2))
    this.fxStage.rotation.x = THREE.MathUtils.lerp(this.fxStage.rotation.x, -this.smoothPointer.y * 0.16, Math.min(1, dt * 4.2))

    for (let i = 0; i < this.fxLayers.length; i++) {
      const layer = this.fxLayers[i]
      const w = i === iA ? 1 - mixAmt : i === iB ? mixAmt : 0
      layer.group.visible = w > 0.005
      if (!layer.group.visible) continue
      layer.uTime.value = t
      layer.uFade.value = w
      layer.update?.(t, w)
    }

    const displayChapter = mixAmt > 0.5 ? iB : iA
    const q = Math.round(this.progress * 50) / 50
    const sig = `${displayChapter}:${q}`
    if (sig !== this.lastReportedSig) {
      this.lastReportedSig = sig
      this.lastReportedChapter = displayChapter
      this.callbacks.onProgress?.(q, displayChapter)
    }

    this.renderer.render(this.scene, this.camera)
  }

  public getCurrentChapter(): number {
    return this.lastReportedChapter
  }

  public dispose(): void {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.onResizeBound)
    this.canvas.removeEventListener('pointerdown', this.onPointerDownBound)
    window.removeEventListener('pointermove', this.onPointerMoveBound)
    window.removeEventListener('pointerup', this.onPointerUpBound)
    window.removeEventListener('pointerleave', this.onPointerLeaveBound)
    this.canvas.removeEventListener('wheel', this.onWheelBound)
    window.removeEventListener('keydown', this.onKeyDownBound)

    for (const tex of this.textures) tex.dispose()
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry.dispose()
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
        else obj.material.dispose()
      }
    })
    this.renderer.dispose()
  }
}
