import * as THREE from 'three'
import { VisualMode } from '@/types/mode'

/**
 * Ashima 3D Simplex Noise (MIT License) — GPU shader noise for
 * ultra-smooth 60 FPS organic waves, curl plasma, and draped liquid silk.
 */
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
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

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
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const iz = Math.floor(z)
  const fx = x - ix
  const fy = y - iy
  const fz = z - iz
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const uz = fz * fz * (3 - 2 * fz)
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t

  const nx00 = lerp(hash3(ix, iy, iz), hash3(ix + 1, iy, iz), ux)
  const nx10 = lerp(hash3(ix, iy + 1, iz), hash3(ix + 1, iy + 1, iz), ux)
  const nx01 = lerp(hash3(ix, iy, iz + 1), hash3(ix + 1, iy, iz + 1), ux)
  const nx11 = lerp(hash3(ix, iy + 1, iz + 1), hash3(ix + 1, iy + 1, iz + 1), ux)
  return lerp(lerp(nx00, nx10, uy), lerp(nx01, nx11, uy), uz)
}

function fbm3(x: number, y: number, z: number): number {
  return (
    noise3(x, y, z) * 0.54 +
    noise3(x * 2.08 + 4.1, y * 2.08 - 1.7, z * 2.08 + 2.6) * 0.30 +
    noise3(x * 4.25 - 2.3, y * 4.25 + 5.1, z * 4.25 - 1.9) * 0.16
  )
}

interface ModeRig {
  group: THREE.Group
  weight: number
  fadeUniforms: Array<{ value: number }>
  timeUniforms: Array<{ value: number }>
  pointerUniforms: Array<{ value: THREE.Vector2 }>
  pixelRatioUniforms: Array<{ value: number }>
  camZUniforms?: Array<{ value: number }>
  update?: (t: number, dt: number) => void
}

/**
 * Gallery-Grade WebGL 3D Living Centerpiece Engine for the Landing Screen.
 *  - AURORA:       Signature 24K Curl-Simplex Quantum Wave Sphere + Internal Plasma Core + Rim Flares (locked violet-blue-cyan-rose palette)
 *  - SOLAR_SYSTEM: Sleek Reference #1 20K Dotted Celestial Earth Globe + Sapphire Atmospheric Rim + Clean Comet-Tail Orbital Tracks
 *  - ODYSSEY:      Interstellar Eclipse Black-Hole Singularity + Razor Golden Photon Ring + 15K Relativistic Accretion Disk
 *  - PHOTOBOOTH:   Sculpted Organic Draped Liquid-Silk Sphere (Reference #5 & #6) + Velvet Iridescent Chrome & Rose-Gold Stardust
 */
export class HoloLandingEngine {
  private canvas: HTMLCanvasElement
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private stage: THREE.Group

  private rigs: Partial<Record<VisualMode, ModeRig>> = {}
  private mode: VisualMode
  private raf = 0
  private clock = new THREE.Clock()
  private disposed = false
  private firstFrameFired = false
  private onFirstFrame?: () => void
  private currentPixelRatio = 1
  private currentCamZ = 6.25

  private targetPointer = new THREE.Vector2(0, 0)
  private smoothPointer = new THREE.Vector2(0, 0)
  private isTouch = false

  private onResizeBound: () => void
  private onPointerMoveBound: (e: PointerEvent) => void
  private onPointerLeaveBound: () => void

  constructor(canvas: HTMLCanvasElement, initialMode: VisualMode, onFirstFrame?: () => void) {
    this.canvas = canvas
    this.mode = initialMode
    this.onFirstFrame = onFirstFrame

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setClearColor(0x000000, 0)
    this.currentPixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    this.renderer.setPixelRatio(this.currentPixelRatio)

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 45)
    this.camera.position.set(0, 0, 6.25)

    this.stage = new THREE.Group()
    this.scene.add(this.stage)

    // Lazy-build ONLY the active landing orb so startup is ~5x faster!
    const initialRig = this.ensureRig(initialMode)
    initialRig.weight = 1
    initialRig.group.visible = true

    this.onResizeBound = () => this.resize()
    this.onPointerMoveBound = (e: PointerEvent) => {
      this.isTouch = e.pointerType === 'touch'
      if (this.isTouch) return
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
      const ny = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1)
      this.targetPointer.set(nx, ny)
    }
    this.onPointerLeaveBound = () => {
      this.targetPointer.set(0, 0)
    }

    this.resize()
    window.addEventListener('resize', this.onResizeBound)
    window.addEventListener('pointermove', this.onPointerMoveBound, { passive: true })
    window.addEventListener('pointerleave', this.onPointerLeaveBound)

    this.clock.start()
    this.loop()
  }

  private ensureRig(mode: VisualMode): ModeRig {
    const existing = this.rigs[mode]
    if (existing) return existing

    let rig: ModeRig
    switch (mode) {
      case 'AURORA':
        rig = this.buildAuroraRig()
        break
      case 'SOLAR_SYSTEM':
        rig = this.buildCosmosGlobeRig()
        break
      case 'ATLAS':
        rig = this.buildAtlasOrbRig()
        break
      case 'PUPPET':
        rig = this.buildPuppetOrbRig()
        break
      case 'ODYSSEY':
        rig = this.buildOdysseyEclipseRig()
        break
      case 'PHOTOBOOTH':
      default:
        rig = this.buildPhotoboothRig()
        break
    }

    rig.weight = 0
    rig.group.visible = false
    for (const u of rig.pixelRatioUniforms) u.value = this.currentPixelRatio
    if (rig.camZUniforms) {
      for (const u of rig.camZUniforms) u.value = this.currentCamZ
    }
    this.stage.add(rig.group)
    this.rigs[mode] = rig
    return rig
  }

  public setMode(mode: VisualMode): void {
    this.ensureRig(mode)
    this.mode = mode
  }

  public setPointer(nx: number, ny: number): void {
    this.targetPointer.set(
      THREE.MathUtils.clamp(nx, -1, 1),
      THREE.MathUtils.clamp(ny, -1, 1)
    )
  }

  private resize(): void {
    const w = this.canvas.clientWidth || window.innerWidth
    const h = this.canvas.clientHeight || window.innerHeight
    const pr = Math.min(window.devicePixelRatio || 1, 2)
    this.currentPixelRatio = pr
    this.renderer.setPixelRatio(pr)
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / Math.max(h, 1)

    const camZ = this.camera.aspect < 0.85 ? 8.0 : this.camera.aspect < 1.25 ? 6.9 : 6.25
    this.currentCamZ = camZ
    this.camera.position.z = camZ
    this.camera.updateProjectionMatrix()

    for (const k of Object.keys(this.rigs) as VisualMode[]) {
      const rig = this.rigs[k]
      if (!rig) continue
      for (const u of rig.pixelRatioUniforms) u.value = pr
      if (rig.camZUniforms) {
        for (const u of rig.camZUniforms) u.value = camZ
      }
    }
  }

  // ============================================================================
  // MODE 1: AURORA — Locked Signature 24K Curl-Simplex Quantum Wave Orb
  //         Palette: Ultraviolet -> Electric Cobalt -> Ice Cyan -> Rose-Pink
  // ============================================================================
  private buildAuroraRig(): ModeRig {
    const group = new THREE.Group()
    const uTime = { value: 0 }
    const uFade = { value: 1 }
    const uPointer = { value: new THREE.Vector2(0, 0) }
    const uPixelRatio = { value: Math.min(window.devicePixelRatio || 1, 2) }
    const uCamZ = { value: 6.25 }

    // 1) Sleek internal midnight plasma core with breathing aurora currents
    const coreMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: { uTime, uFade },
      vertexShader: /* glsl */ `
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vP;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          vP = normalize(position);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        ${SIMPLEX_NOISE_GLSL}
        uniform float uTime;
        uniform float uFade;
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vP;
        void main() {
          float ndv = max(dot(vN, vV), 0.0);
          float rim = pow(1.0 - ndv, 2.4);
          float f1 = snoise(vP * 2.5 + vec3(uTime * 0.24, -uTime * 0.18, uTime * 0.14));
          float f2 = snoise(vP * 4.8 - vec3(uTime * 0.18, uTime * 0.26, 0.0));
          float vein = smoothstep(0.08, 0.85, f1 * 0.65 + f2 * 0.35);

          vec3 base = vec3(0.010, 0.015, 0.042);
          vec3 plasma = mix(vec3(0.22, 0.44, 1.0), vec3(0.92, 0.38, 0.88), smoothstep(-0.3, 0.6, f2));
          vec3 col = base + plasma * vein * (0.24 + rim * 0.88);
          col += vec3(0.32, 0.92, 1.0) * pow(rim, 1.8) * 0.78;
          gl_FragColor = vec4(col, mix(0.62, 0.26, rim) * uFade);
        }
      `,
    })
    group.add(new THREE.Mesh(new THREE.SphereGeometry(1.08, 52, 52), coreMat))

    // 2) 24,000 Crisp Curl-Simplex Curved Dot-Matrix Wave Lattice
    const latRings = 154
    const positions: number[] = []
    const seeds: number[] = []
    const radius = 1.46

    for (let i = 1; i < latRings; i++) {
      const phi = (i / latRings) * Math.PI
      const sinPhi = Math.sin(phi)
      const cosPhi = Math.cos(phi)
      const cols = Math.max(16, Math.round(sinPhi * 244))
      for (let j = 0; j < cols; j++) {
        const theta = (j / cols) * Math.PI * 2
        positions.push(
          radius * sinPhi * Math.cos(theta),
          radius * cosPhi,
          radius * sinPhi * Math.sin(theta)
        )
        seeds.push((i / latRings) * 2.0 - 1.0, j / cols, Math.random())
      }
    }

    const waveGeo = new THREE.BufferGeometry()
    waveGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    waveGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 3))

    const waveMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uFade, uPointer, uPixelRatio, uCamZ },
      vertexShader: /* glsl */ `
        ${SIMPLEX_NOISE_GLSL}
        uniform float uTime;
        uniform vec2 uPointer;
        uniform float uPixelRatio;
        uniform float uCamZ;
        attribute vec3 aSeed;

        varying float vDisp;
        varying float vFresnel;
        varying float vDepth;
        varying float vLat;
        varying float vCrest;

        void main() {
          vec3 dir = normalize(position);
          float t = uTime * 0.44;

          float n1 = snoise(dir * 1.52 + vec3(t * 0.50, -t * 0.38, t * 0.32));
          float n2 = snoise(dir * 2.90 + vec3(-t * 0.34, t * 0.46, -t * 0.26)) * 0.42;
          float n3 = snoise(dir * 5.30 + vec3(t * 0.22, t * 0.28, -t * 0.30)) * 0.13;
          float wave = n1 + n2 + n3;

          vec3 up = abs(dir.y) < 0.96 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
          vec3 tanA = normalize(cross(up, dir));
          vec3 tanB = normalize(cross(dir, tanA));
          vec3 curlShift = (tanA * n2 + tanB * n1) * 0.13;

          vec3 ptrDir = normalize(vec3(uPointer.x * 0.92, uPointer.y * 0.92, 0.82));
          float ptrFocus = pow(max(dot(dir, ptrDir), 0.0), 3.4) * length(uPointer);
          float disp = wave * 0.36 + ptrFocus * 0.36;

          vec3 newPos = position + dir * disp + curlShift;

          vec4 mvPos = modelViewMatrix * vec4(newPos, 1.0);
          vec3 viewDir = normalize(-mvPos.xyz);
          vec3 viewNorm = normalize(normalMatrix * normalize(newPos));

          vDisp = clamp((disp + 0.44) / 0.92, 0.0, 1.0);
          vCrest = smoothstep(0.60, 1.0, vDisp);
          vFresnel = pow(1.0 - max(dot(viewNorm, viewDir), 0.0), 1.9);
          vDepth = smoothstep(-2.1, 1.75, mvPos.z + uCamZ);
          vLat = aSeed.x;

          float ptSize = (9.2 + vDisp * 6.0 + vFresnel * 4.5 + vCrest * 3.2) * uPixelRatio / max(-mvPos.z, 1.0);
          gl_PointSize = clamp(ptSize, 1.1, 7.6);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vDisp;
        varying float vFresnel;
        varying float vDepth;
        varying float vLat;
        varying float vCrest;

        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;

          float core = smoothstep(0.5, 0.05, d);
          float soft = pow(core, 1.32);

          vec3 cViolet = vec3(0.47, 0.29, 0.98);
          vec3 cBlue   = vec3(0.16, 0.60, 1.00);
          vec3 cCyan   = vec3(0.38, 0.95, 1.00);
          vec3 cPink   = vec3(1.00, 0.48, 0.84);

          vec3 col = mix(cViolet, cBlue, smoothstep(0.04, 0.50, vDisp));
          col = mix(col, cCyan, smoothstep(0.40, 0.90, vDisp));
          col = mix(col, cPink, clamp(vFresnel * 0.76 + max(0.0, -vLat) * 0.24, 0.0, 0.80));
          col += vec3(0.42, 0.46, 0.52) * vCrest * pow(core, 2.0);

          float alpha = soft * (0.24 + vDisp * 0.56 + vFresnel * 0.36) * mix(0.24, 1.0, vDepth) * uFade;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
    const wavePoints = new THREE.Points(waveGeo, waveMat)
    group.add(wavePoints)

    // 3) 4,200 Sweeping Curl-Noise Rim Plasma Sparks (Reference #3 aura)
    const haloCount = 4200
    const haloPos = new Float32Array(haloCount * 3)
    const haloSeed = new Float32Array(haloCount * 3)
    for (let i = 0; i < haloCount; i++) {
      const u = Math.random() * 2 - 1
      const theta = Math.random() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const isFlare = i < haloCount * 0.46
      const r = isFlare ? 1.52 + Math.random() * 0.22 : 1.66 + Math.pow(Math.random(), 1.45) * 0.52
      haloPos[i * 3] = r * s * Math.cos(theta)
      haloPos[i * 3 + 1] = r * u
      haloPos[i * 3 + 2] = r * s * Math.sin(theta)
      haloSeed[i * 3] = Math.random()
      haloSeed[i * 3 + 1] = Math.random()
      haloSeed[i * 3 + 2] = isFlare ? 1 : 0
    }
    const haloGeo = new THREE.BufferGeometry()
    haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3))
    haloGeo.setAttribute('aSeed', new THREE.BufferAttribute(haloSeed, 3))

    const haloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uFade, uPixelRatio },
      vertexShader: /* glsl */ `
        ${SIMPLEX_NOISE_GLSL}
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 aSeed;
        varying float vHue;
        varying float vRim;
        varying float vFlare;

        void main() {
          float t = uTime * 0.40;
          vec3 dir = normalize(position);
          vec3 flow = vec3(
            snoise(dir * 2.2 + vec3(t, 0.0, 0.0)),
            snoise(dir * 2.2 + vec3(0.0, t, 4.1)),
            snoise(dir * 2.2 + vec3(7.3, 0.0, t))
          );
          vec3 tangent = flow - dir * dot(flow, dir);
          vec3 pos = position + tangent * (aSeed.z > 0.5 ? 0.38 : 0.22) + dir * flow.x * 0.14;

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vec3 viewN = normalize(normalMatrix * normalize(pos));
          vec3 viewD = normalize(-mvPos.xyz);

          vRim = pow(1.0 - max(dot(viewN, viewD), 0.0), 1.55);
          vHue = aSeed.x;
          vFlare = aSeed.z;

          float sz = (4.8 + aSeed.y * 9.0 + vRim * 5.6) * uPixelRatio / max(-mvPos.z, 1.0);
          gl_PointSize = clamp(sz, 1.0, 7.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vHue;
        varying float vRim;
        varying float vFlare;

        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float glow = pow(smoothstep(0.5, 0.0, d), 1.8);

          vec3 col = vHue < 0.46
            ? vec3(0.16, 0.56, 1.00)
            : vHue < 0.76
            ? vec3(0.36, 0.94, 1.00)
            : vec3(1.00, 0.54, 0.88);
          if (vFlare > 0.5 && vRim > 0.52) {
            col = mix(col, vec3(1.0, 0.88, 0.98), 0.50);
          }

          float alpha = glow * (0.18 + vRim * 0.78) * uFade;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
    const haloPoints = new THREE.Points(haloGeo, haloMat)
    group.add(haloPoints)

    return {
      group,
      weight: 0,
      fadeUniforms: [uFade],
      timeUniforms: [uTime],
      pointerUniforms: [uPointer],
      pixelRatioUniforms: [uPixelRatio],
      camZUniforms: [uCamZ],
      update: (t) => {
        wavePoints.rotation.y = t * 0.14
        wavePoints.rotation.x = Math.sin(t * 0.22) * 0.18
        haloPoints.rotation.y = -t * 0.09
      },
    }
  }

  // ============================================================================
  // MODE 2: SOLAR_SYSTEM (COSMOS) — Ultra-Sleek Reference #1 Dotted Earth Globe
  //         Zero noisy spikes! Pure sapphire Fresnel atmosphere + razor dotted continents +
  //         2 ultra-delicate gliding orbital comet trails
  // ============================================================================
  private buildCosmosGlobeRig(): ModeRig {
    const group = new THREE.Group()
    const uTime = { value: 0 }
    const uFade = { value: 0 }
    const uPointer = { value: new THREE.Vector2(0, 0) }
    const uPixelRatio = { value: Math.min(window.devicePixelRatio || 1, 2) }
    const uCamZ = { value: 6.25 }

    const globeGroup = new THREE.Group()
    globeGroup.rotation.set(0.18, 0, -0.22)
    group.add(globeGroup)

    // 1) Pure midnight-obsidian Earth sphere with razor-clean Reference #1 icy-blue Fresnel rim
    const earthCoreMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: { uTime, uFade },
      vertexShader: /* glsl */ `
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vP;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          vP = normalize(position);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vP;
        void main() {
          float ndv = clamp(dot(vN, vV), 0.0, 1.0);
          float rim = pow(1.0 - ndv, 3.0);
          float innerGlow = pow(1.0 - ndv, 1.6) * 0.28;
          // Deep starry navy interior -> luminous electric-sapphire & ice-cyan rim (Reference #1!)
          vec3 deep = vec3(0.012, 0.024, 0.056);
          vec3 mid  = vec3(0.07, 0.24, 0.56);
          vec3 edge = vec3(0.46, 0.88, 1.00);
          vec3 col  = deep + mid * innerGlow + edge * rim * 1.15;
          gl_FragColor = vec4(col, mix(0.92, 1.0, rim) * uFade);
        }
      `,
    })
    globeGroup.add(new THREE.Mesh(new THREE.SphereGeometry(1.46, 64, 64), earthCoreMat))

    // Soft outer sapphire atmospheric halo shell (BackSide, seamless fade to 0 at edge)
    const haloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uFade },
      vertexShader: /* glsl */ `
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          float g = pow(clamp(dot(-vN, vV), 0.0, 1.0), 3.4);
          gl_FragColor = vec4(vec3(0.32, 0.78, 1.0), g * 0.72 * uFade);
        }
      `,
    })
    globeGroup.add(new THREE.Mesh(new THREE.SphereGeometry(1.74, 52, 52), haloMat))

    // 2) 20,000 Crisp Precision Dotted Continents & Glowing Coastlines (Reference #1!)
    //    Domain-warped 3D noise creates crisp natural continental archipelagos + subtle golden city lights
    const dotPos: number[] = []
    const dotMeta: number[] = [] // x=land(0..1), y=coastOrCity(0=none, 0.5=coast, 1=city), z=phase
    const rings = 136
    const R = 1.482

    for (let i = 1; i < rings; i++) {
      const phi = (i / rings) * Math.PI
      const sinP = Math.sin(phi)
      const cosP = Math.cos(phi)
      const cols = Math.max(16, Math.round(sinP * 236))
      for (let j = 0; j < cols; j++) {
        const theta = (j / cols) * Math.PI * 2
        const nx = sinP * Math.cos(theta)
        const ny = cosP
        const nz = sinP * Math.sin(theta)

        // Domain-warped organic continents with crisp coastline boundaries
        const wx = fbm3(nx * 1.4 + 2.1, ny * 1.4 - 0.9, nz * 1.4 + 1.3) - 0.5
        const wz = fbm3(nx * 1.4 - 1.7, ny * 1.4 + 2.4, nz * 1.4 - 0.8) - 0.5
        const elev = fbm3((nx + wx * 0.55) * 1.95, ny * 1.85, (nz + wz * 0.55) * 1.95)

        const land = elev > 0.525 ? Math.min(1, (elev - 0.525) / 0.16) : 0
        const isCoast = land > 0.02 && land < 0.28 ? 0.55 : 0
        const isCity = land > 0.45 && Math.random() < 0.018 ? 1.0 : 0

        // Keep oceans sleek and sparse (only subtle dotted graticule) so continents read razor-sharp!
        if (land <= 0 && (i % 6 !== 0 || j % 4 !== 0)) continue

        dotPos.push(nx * R, ny * R, nz * R)
        dotMeta.push(land, Math.max(isCoast, isCity), Math.random() * Math.PI * 2)
      }
    }

    const dotGeo = new THREE.BufferGeometry()
    dotGeo.setAttribute('position', new THREE.Float32BufferAttribute(dotPos, 3))
    dotGeo.setAttribute('aMeta', new THREE.Float32BufferAttribute(dotMeta, 3))

    const dotMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uFade, uPixelRatio, uCamZ },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uCamZ;
        attribute vec3 aMeta;
        varying float vLand;
        varying float vSpecial;
        varying float vPulse;
        varying float vFacing;
        varying float vRim;

        void main() {
          vec3 dir = normalize(position);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vec3 viewN = normalize(normalMatrix * dir);
          vec3 viewD = normalize(-mv.xyz);
          float ndv = dot(viewN, viewD);

          vLand = aMeta.x;
          vSpecial = aMeta.y;
          vPulse = 0.55 + 0.45 * sin(uTime * 2.4 + aMeta.z);
          vFacing = smoothstep(-0.08, 0.34, ndv);
          vRim = pow(1.0 - clamp(ndv, 0.0, 1.0), 2.0);

          float sz = (vLand > 0.01 ? mix(5.8, 7.8, vLand) : 3.2) * uPixelRatio / max(-mv.z, 1.0);
          if (vSpecial > 0.8) sz *= (1.35 + vPulse * 0.45);
          gl_PointSize = clamp(sz, 1.0, 7.6);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vLand;
        varying float vSpecial;
        varying float vPulse;
        varying float vFacing;
        varying float vRim;

        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float disc = smoothstep(0.5, 0.12, d);

          vec3 grid  = vec3(0.20, 0.44, 0.78);
          vec3 land  = mix(vec3(0.45, 0.84, 1.0), vec3(0.88, 0.96, 1.0), vLand);
          vec3 coast = vec3(0.68, 0.96, 1.0);
          vec3 city  = mix(vec3(1.0, 0.78, 0.40), vec3(1.0, 0.98, 0.86), vPulse);

          vec3 col = vLand > 0.01 ? land : grid;
          if (vSpecial > 0.3 && vSpecial < 0.8) col = mix(col, coast, 0.72);
          if (vSpecial > 0.8) col = city;
          col += vec3(0.25, 0.65, 1.0) * vRim * 0.32;

          float alpha = vSpecial > 0.8
            ? (0.85 * vPulse)
            : vLand > 0.01
            ? (0.46 + vLand * 0.44 + (vSpecial > 0.3 ? 0.18 : 0.0))
            : 0.18;

          gl_FragColor = vec4(col, disc * alpha * vFacing * uFade);
        }
      `,
    })
    const globeDots = new THREE.Points(dotGeo, dotMat)
    globeGroup.add(globeDots)

    // 3) Two Ultra-Clean Silky Orbital Comet Tracks (1,600 fine particles, zero visual clutter!)
    const trackCount = 1600
    const trackPos = new Float32Array(trackCount * 3)
    const trackMeta = new Float32Array(trackCount * 3) // x=angle, y=trackId(0/1), z=radius
    for (let i = 0; i < trackCount; i++) {
      const id = i < trackCount / 2 ? 0 : 1
      const th = ((i % (trackCount / 2)) / (trackCount / 2)) * Math.PI * 2
      const r = id === 0 ? 1.98 : 2.18
      trackPos[i * 3] = Math.cos(th) * r
      trackPos[i * 3 + 1] = 0
      trackPos[i * 3 + 2] = Math.sin(th) * r
      trackMeta[i * 3] = th
      trackMeta[i * 3 + 1] = id
      trackMeta[i * 3 + 2] = r
    }
    const trackGeo = new THREE.BufferGeometry()
    trackGeo.setAttribute('position', new THREE.BufferAttribute(trackPos, 3))
    trackGeo.setAttribute('aMeta', new THREE.BufferAttribute(trackMeta, 3))

    const trackMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uFade, uPixelRatio },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 aMeta;
        varying float vTrail;
        varying float vId;
        void main() {
          float id = aMeta.y;
          float ang = aMeta.x;
          float head = mod(uTime * (id < 0.5 ? 0.58 : -0.44) + id * 3.14, 6.28318);
          // Distance behind moving satellite head along ring
          float diff = mod(head - ang + 6.28318, 6.28318);
          if (id > 0.5) diff = mod(ang - head + 6.28318, 6.28318);
          float comet = exp(-diff * 2.2);

          vec3 p = position;
          // Tilt track 0 & track 1 along complementary clean planes
          float rx = id < 0.5 ? 0.42 : -0.62;
          float rz = id < 0.5 ? 0.24 : -0.34;
          float cx = cos(rx), sx = sin(rx);
          p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
          float cz = cos(rz), sz = sin(rz);
          p = vec3(p.x * cz - p.y * sz, p.x * sz + p.y * cz, p.z);

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vTrail = 0.14 + comet * 0.92;
          vId = id;
          gl_PointSize = clamp((3.0 + comet * 7.2) * uPixelRatio / max(-mv.z, 1.0), 1.0, 8.2);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vTrail;
        varying float vId;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = pow(smoothstep(0.5, 0.04, d), 1.6);
          vec3 col = vId < 0.5
            ? mix(vec3(0.32, 0.80, 1.0), vec3(0.95, 0.99, 1.0), vTrail)
            : mix(vec3(0.85, 0.62, 1.0), vec3(1.0, 0.88, 0.58), vTrail);
          gl_FragColor = vec4(col, g * vTrail * 0.85 * uFade);
        }
      `,
    })
    group.add(new THREE.Points(trackGeo, trackMat))

    return {
      group,
      weight: 0,
      fadeUniforms: [uFade],
      timeUniforms: [uTime],
      pointerUniforms: [uPointer],
      pixelRatioUniforms: [uPixelRatio],
      camZUniforms: [uCamZ],
      update: (t) => {
        globeDots.rotation.y = t * 0.12
      },
    }
  }

  // ============================================================================
  // MODE 3: ATLAS — Reference Image 5 ("Dala") Deeply-Folded 30K Micro-Triangle Cortex
  //         Two precision layers:
  //         1) 24K deeply-furrowed jewel-saturated cortex shards (Molten Gold rims, Amethyst Violet,
  //            Electric Magenta, Vivid Teal-Emerald, dark obsidian crevices — zero washed-out soup!)
  //         2) 6K bold razor-sharp hollow white & ice-cyan wireframe triangles (△) + drifting outer shards!
  // ============================================================================
  private buildAtlasOrbRig(): ModeRig {
    const group = new THREE.Group()
    const uTime = { value: 0 }
    const uFade = { value: 0 }
    const uPointer = { value: new THREE.Vector2(0, 0) }
    const uPixelRatio = { value: Math.min(window.devicePixelRatio || 1, 2) }

    const cloudGroup = new THREE.Group()
    group.add(cloudGroup)

    // Deep pitch-obsidian folded inner core so crevices stay velvety dark with rich 3D depth!
    const coreGeo = new THREE.SphereGeometry(1.16, 64, 52)
    const cPos = coreGeo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < cPos.count; i++) {
      const x = cPos.getX(i), y = cPos.getY(i), z = cPos.getZ(i)
      const f = fbm3(x * 1.8 + 1.1, y * 1.8 - 0.7, z * 1.8 + 0.5)
      const gyrus = 0.86 + Math.pow(Math.abs(Math.sin(f * 10.5)), 0.75) * 0.24
      cPos.setXYZ(i, x * gyrus * 1.16, y * gyrus * 0.94, z * gyrus * 1.02)
    }
    coreGeo.computeVertexNormals()
    const coreMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: { uFade },
      vertexShader: /* glsl */ `
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          float rim = pow(1.0 - clamp(dot(vN, vV), 0.0, 1.0), 3.2);
          vec3 col = vec3(0.010, 0.008, 0.018) + vec3(0.45, 0.28, 0.08) * rim * 0.55;
          gl_FragColor = vec4(col, 0.96 * uFade);
        }
      `,
    })
    cloudGroup.add(new THREE.Mesh(coreGeo, coreMat))

    // Shared 2D Equilateral Triangle SDF shader (supports crisp △ wireframe + saturated ▲ shards!)
    const buildTriangleLayer = (
      count: number,
      wireOnly: boolean,
      blending: THREE.Blending
    ): THREE.Points => {
      const pos = new Float32Array(count * 3)
      const col = new Float32Array(count * 3)
      const meta = new Float32Array(count * 4) // x=size, y=hollow, z=rotSeed, w=alpha

      const golden = Math.PI * (3 - Math.sqrt(5))
      for (let i = 0; i < count; i++) {
        const isDrift = wireOnly && i >= count - 950
        let nx: number, ny: number, nz: number
        if (isDrift) {
          const u = Math.random() * 2 - 1
          const th = Math.random() * Math.PI * 2
          const s = Math.sqrt(1 - u * u)
          nx = s * Math.cos(th); ny = u; nz = s * Math.sin(th)
        } else {
          const y = 1 - (i / (count - (wireOnly ? 950 : 0) - 1)) * 2
          const rXZ = Math.sqrt(Math.max(0, 1 - y * y))
          const th = golden * i + (wireOnly ? 1.7 : 0)
          nx = Math.cos(th) * rXZ; ny = y; nz = Math.sin(th) * rXZ
        }

        // Deeply convoluted cortical/continental gyri & sulci folds (exact Image 5 silhouette!)
        const wx = fbm3(nx * 2.1 + 2.4, ny * 2.1 - 1.2, nz * 2.1 + 0.6) - 0.5
        const wy = fbm3(nx * 2.1 - 1.5, ny * 2.1 + 2.6, nz * 2.1 - 0.8) - 0.5
        const wz = fbm3(nx * 2.1 + 0.9, ny * 2.1 - 2.0, nz * 2.1 + 1.9) - 0.5
        const fVal = fbm3((nx + wx * 0.72) * 2.8, (ny + wy * 0.72) * 2.8, (nz + wz * 0.72) * 2.8)
        const gyrus = Math.pow(Math.abs(Math.sin(fVal * 11.5)), 0.72) // sharp raised folds + dark crevices!

        // Subtle longitudinal brain/atlas cleft along X=0 top
        const cleft = Math.exp(-(nx * nx * 24.0)) * Math.max(0, ny) * 0.16

        const r = isDrift
          ? 1.74 + Math.random() * 1.1
          : (wireOnly ? 1.30 : 1.20) + gyrus * 0.44 - cleft + (Math.random() - 0.5) * 0.08

        pos[i * 3] = nx * r * 1.18
        pos[i * 3 + 1] = ny * r * 0.94
        pos[i * 3 + 2] = nz * r * 1.02

        const zone = fbm3(nx * 2.4 - 2.8, ny * 2.4 + 1.6, nz * 2.4 + 2.2)
        const polarRim = Math.abs(ny) > 0.52 || (gyrus > 0.78 && zone > 0.52)

        if (wireOnly) {
          if (isDrift && i % 3 === 0) {
            col[i * 3] = 1.0; col[i * 3 + 1] = 0.78; col[i * 3 + 2] = 0.18
          } else if (i % 7 === 0) {
            col[i * 3] = 0.55; col[i * 3 + 1] = 0.95; col[i * 3 + 2] = 1.0
          } else {
            // Crisp star-white hollow △ triangles (Image 5 signature overlay!)
            col[i * 3] = 0.96; col[i * 3 + 1] = 0.98; col[i * 3 + 2] = 1.0
          }
          meta[i * 4] = isDrift ? 0.55 + Math.random() * 0.75 : 0.95 + Math.random() * 0.95
          meta[i * 4 + 1] = 1.0
          meta[i * 4 + 2] = Math.random() * 6.28318
          meta[i * 4 + 3] = isDrift ? 0.42 : 0.58 + gyrus * 0.42
        } else {
          // Deeply shaded jewel-saturated cortex shards (zero washed-out white!)
          const shade = 0.28 + gyrus * 0.72
          if (polarRim) {
            // Blazing molten amber-gold ridge crests (Image 5 top/bottom rim!)
            col[i * 3] = 1.0 * shade
            col[i * 3 + 1] = (0.76 + Math.random() * 0.14) * shade
            col[i * 3 + 2] = (0.10 + Math.random() * 0.10) * shade
          } else if (zone < 0.36) {
            // Rich teal-emerald pockets
            col[i * 3] = 0.08 * shade
            col[i * 3 + 1] = (0.82 + Math.random() * 0.16) * shade
            col[i * 3 + 2] = (0.72 + Math.random() * 0.24) * shade
          } else if (zone < 0.56) {
            // Deep royal violet & indigo
            col[i * 3] = (0.54 + Math.random() * 0.20) * shade
            col[i * 3 + 1] = (0.18 + Math.random() * 0.14) * shade
            col[i * 3 + 2] = 0.98 * shade
          } else {
            // Vivid orchid-magenta accents
            col[i * 3] = 0.95 * shade
            col[i * 3 + 1] = (0.28 + Math.random() * 0.20) * shade
            col[i * 3 + 2] = (0.74 + Math.random() * 0.22) * shade
          }
          meta[i * 4] = 0.65 + gyrus * 0.75 + Math.random() * 0.45
          meta[i * 4 + 1] = i % 4 === 0 ? 1.0 : 0.0
          meta[i * 4 + 2] = Math.random() * 6.28318
          meta[i * 4 + 3] = 0.42 + gyrus * 0.58
        }
      }

      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
      geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 4))

      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending,
        uniforms: { uTime, uFade, uPointer, uPixelRatio },
        vertexShader: /* glsl */ `
          ${SIMPLEX_NOISE_GLSL}
          uniform float uTime;
          uniform vec2 uPointer;
          uniform float uPixelRatio;
          attribute vec3 aColor;
          attribute vec4 aMeta;

          varying vec3 vCol;
          varying float vHollow;
          varying float vRot;
          varying float vAlpha;

          void main() {
            vec3 dir = normalize(position + vec3(0.0001));
            float w = snoise(position * 1.25 + vec3(uTime * 0.22, -uTime * 0.16, uTime * 0.14));
            vec3 ptrDir = normalize(vec3(uPointer.x * 0.9, uPointer.y * 0.9, 0.85));
            float ptrPush = pow(max(dot(dir, ptrDir), 0.0), 3.4) * length(uPointer) * 0.24;
            vec3 p = position + dir * (w * 0.09 + ptrPush);

            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            float depthFade = smoothstep(-2.1, 1.5, mv.z + 6.25);

            vCol = aColor;
            vHollow = aMeta.y;
            vRot = aMeta.z + uTime * (0.28 + aMeta.y * 0.26);
            vAlpha = aMeta.w * mix(0.18, 1.0, depthFade);

            float sz = (14.5 * aMeta.x + w * 2.0) * uPixelRatio / max(-mv.z, 1.0);
            gl_PointSize = clamp(sz, 2.4 * uPixelRatio, 19.0 * uPixelRatio);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uFade;
          varying vec3 vCol;
          varying float vHollow;
          varying float vRot;
          varying float vAlpha;

          float sdEquilateralTriangle(vec2 p, float r) {
            const float k = 1.7320508;
            p.x = abs(p.x) - r;
            p.y = p.y + r / k;
            if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
            p.x -= clamp(p.x, -2.0 * r, 0.0);
            return -length(p) * sign(p.y);
          }

          void main() {
            vec2 uv = (gl_PointCoord - 0.5) * 2.0;
            float c = cos(vRot), s = sin(vRot);
            uv = mat2(c, -s, s, c) * uv;

            float d = sdEquilateralTriangle(uv, 0.70);
            float shape = 0.0;
            if (vHollow > 0.5) {
              shape = 1.0 - smoothstep(0.045, 0.13, abs(d));
            } else {
              shape = 1.0 - smoothstep(-0.04, 0.05, d);
            }
            if (shape < 0.02) discard;
            gl_FragColor = vec4(vCol, shape * vAlpha * 0.90 * uFade);
          }
        `,
      })
      return new THREE.Points(geo, mat)
    }

    cloudGroup.add(buildTriangleLayer(24000, false, THREE.NormalBlending))
    cloudGroup.add(buildTriangleLayer(6000, true, THREE.AdditiveBlending))

    return {
      group,
      weight: 0,
      fadeUniforms: [uFade],
      timeUniforms: [uTime],
      pointerUniforms: [uPointer],
      pixelRatioUniforms: [uPixelRatio],
      update: (t) => {
        cloudGroup.rotation.y = t * 0.13
        cloudGroup.rotation.x = Math.sin(t * 0.22) * 0.12
      },
    }
  }

  // ============================================================================
  // MODE 4: PUPPET (ROBOT) — Reference Images 1-4 ("Quicksilver") Studio HDRI Liquid Chrome
  //         Sleek aerodynamic faceless cyber-mask bust (zero uncanny nose/bun bumps!) +
  //         real procedural 4-Softbox Studio Strip-Light Chrome Reflection + Thin-Film Iridescence +
  //         radiant pure-white almond eyes + 5 seamless GPU-morphed liquid-mercury metaball droplets!
  // ============================================================================
  private buildPuppetOrbRig(): ModeRig {
    const group = new THREE.Group()
    const uTime = { value: 0 }
    const uFade = { value: 0 }
    const uPointer = { value: new THREE.Vector2(0, 0) }
    const uPixelRatio = { value: Math.min(window.devicePixelRatio || 1, 2) }

    const bustGroup = new THREE.Group()
    bustGroup.position.set(0, -0.02, 0)
    group.add(bustGroup)

    // Real Procedural Studio Softbox Environment Reflection + Thin-Film Quicksilver Iridescence!
    const QUICKSILVER_FRAG = /* glsl */ `
      uniform float uTime;
      uniform float uFade;
      uniform vec2 uPointer;
      varying vec3 vN;
      varying vec3 vV;
      varying vec3 vWorldP;

      vec3 sampleQuicksilverStudio(vec3 R) {
        // Pitch-black studio dome punctuated by 4 razor-crisp curved softbox light strips!
        float keyStrip = pow(smoothstep(0.45, 0.96, dot(R, normalize(vec3(0.55 + uPointer.x * 0.4, 0.65 + uPointer.y * 0.3, 0.52)))), 3.2);
        float rimLeft  = pow(smoothstep(0.30, 0.94, dot(R, normalize(vec3(-0.88, 0.28, 0.36)))), 2.8);
        float rimTop   = pow(smoothstep(0.55, 0.98, R.y), 3.5);
        float lowSweep = smoothstep(-0.35, 0.15, R.y) * smoothstep(0.65, 0.15, R.y);

        vec3 env = vec3(0.008, 0.012, 0.065);
        env += vec3(0.08, 0.15, 0.85) * lowSweep * 0.95;
        env += vec3(0.42, 0.32, 1.00) * rimLeft * 1.15;
        env += vec3(0.86, 0.94, 1.00) * keyStrip * 1.85;
        env += vec3(0.46, 0.86, 1.00) * rimTop * 0.95;
        return env;
      }

      void main() {
        vec3 N = normalize(vN);
        vec3 V = normalize(vV);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fres = pow(1.0 - ndv, 2.05);
        vec3 R = reflect(-V, N);

        // True thin-film optical interference bands (electric cobalt -> pearl cyan -> violet -> gold-rose!)
        float phase = fres * 1.55 + R.y * 0.58 + R.x * 0.32 + sin(uTime * 0.42) * 0.07;
        vec3 irid = 0.52 + 0.48 * cos(6.28318 * (vec3(0.00, 0.30, 0.62) + phase));

        vec3 studio = sampleQuicksilverStudio(R);
        vec3 col = mix(studio, studio * 0.45 + irid * vec3(0.68, 0.84, 1.18), clamp(fres * 0.78 + 0.16, 0.0, 0.88));
        // Razor pearlescent rim sheen
        col += vec3(0.55, 0.90, 1.0) * pow(fres, 3.0) * 0.95;

        // Seamless bottom studio fade into pure black void
        float bottomFade = smoothstep(-2.05, -1.28, vWorldP.y);
        gl_FragColor = vec4(col, bottomFade * uFade);
      }
    `

    const chromeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: { uTime, uFade, uPointer },
      vertexShader: /* glsl */ `
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vWorldP;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldP = wp.xyz;
          vec4 mv = viewMatrix * wp;
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: QUICKSILVER_FRAG,
    })

    // 1) Sleek Aerodynamic Faceless Cybernetic Mask Helmet (112x84 smooth parametric sculpture!)
    const maskGeo = new THREE.SphereGeometry(0.86, 112, 84)
    const mp = maskGeo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < mp.count; i++) {
      let x = mp.getX(i), y = mp.getY(i), z = mp.getZ(i)
      const nx = x / 0.86, ny = y / 0.86, nz = z / 0.86

      // Clean futuristic mannequin proportions: sleek crown -> sculpted cheekbones -> razor V-jawline
      x *= 0.83
      y *= 1.16
      z *= 0.98

      if (ny < 0) {
        const t = Math.pow(-ny, 1.22)
        x *= 1.0 - t * 0.36
        z *= 1.0 - t * 0.14
        if (nz > 0.2) z += Math.exp(-(((nx * 2.8) ** 2) + (((ny + 0.84) * 3.2) ** 2))) * 0.08
      }

      if (nz > 0.22) {
        // Subtle aerodynamic helmet visor brow sweep + recessed eye valley (zero uncanny bumps!)
        const brow = Math.exp(-(((nx * 1.45) ** 2) + (((ny - 0.26) * 5.8) ** 2))) * 0.055
        const eyeValley = Math.exp(-(((nx * 1.55) ** 2) + (((ny - 0.07) * 6.2) ** 2))) * 0.065
        const centerCrest = Math.exp(-(((nx * 11.0) ** 2) + (((ny + 0.06) * 2.4) ** 2))) * 0.055
        z += brow - eyeValley + centerCrest
      }

      // Sweeping sleek cyber-crown dorsal fin contour along top-back
      if (ny > 0.32) {
        const crownSweep = Math.exp(-((nx * 3.6) ** 2)) * Math.max(0, ny - 0.32) * 0.14
        y += crownSweep * 0.55
        z -= crownSweep * 0.45
      }

      mp.setXYZ(i, x, y, z)
    }
    maskGeo.computeVertexNormals()
    const maskMesh = new THREE.Mesh(maskGeo, chromeMat)
    maskMesh.position.set(0, 0.38, 0)
    bustGroup.add(maskMesh)

    // 2) Blazing Pure-White Curved Almond Cyber-Eyes (exact glowing eyes of Images 3 & 4!)
    const eyeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uFade },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uFade;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float yLim = 0.62 * (1.0 - p.x * p.x);
          float d = abs(p.y) - max(0.0, yLim);
          if (abs(p.x) > 1.0 || d > 0.35) discard;
          float core = 1.0 - smoothstep(-0.18, 0.05, d);
          float glow = exp(-max(d, 0.0) * 6.5) * 0.72;
          float blink = smoothstep(0.0, 0.05, abs(sin(uTime * 0.72 + 0.3)));
          vec3 col = mix(vec3(0.45, 0.78, 1.0), vec3(1.0, 1.0, 1.0), core);
          gl_FragColor = vec4(col * 1.55, clamp(core + glow, 0.0, 1.0) * (0.28 + 0.72 * blink) * uFade);
        }
      `,
    })
    for (const s of [-1, 1]) {
      const eyeMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.14), eyeMat)
      eyeMesh.position.set(s * 0.255, 0.44, 0.77)
      eyeMesh.rotation.y = s * 0.26
      eyeMesh.rotation.z = s * 0.08
      bustGroup.add(eyeMesh)
    }

    // 3) Seamless Continuous Sculpted Chrome Neck & Broad Collarbone Shoulders
    const neckPts = [
      new THREE.Vector2(0.44, -0.42),
      new THREE.Vector2(0.32, -0.15),
      new THREE.Vector2(0.29, 0.12),
      new THREE.Vector2(0.34, 0.34),
    ]
    const neckMesh = new THREE.Mesh(new THREE.LatheGeometry(neckPts, 56), chromeMat)
    neckMesh.position.set(0, -0.60, -0.04)
    bustGroup.add(neckMesh)

    const shoulderGeo = new THREE.SphereGeometry(1.22, 80, 56, 0, Math.PI * 2, 0, Math.PI * 0.56)
    shoulderGeo.scale(1.52, 0.90, 0.62)
    const shoulderMesh = new THREE.Mesh(shoulderGeo, chromeMat)
    shoulderMesh.position.set(0, -1.96, -0.04)
    bustGroup.add(shoulderMesh)

    // 4) 5 Seamless GPU-Morphed Liquid-Mercury Organic Droplets (ZERO glued cylinders!)
    const makeLiquidBlobMat = (phase: number) =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: true,
        uniforms: { uTime, uFade, uPointer, uPhase: { value: phase } },
        vertexShader: /* glsl */ `
          ${SIMPLEX_NOISE_GLSL}
          uniform float uTime;
          uniform float uPhase;
          varying vec3 vN;
          varying vec3 vV;
          varying vec3 vWorldP;

          vec3 displaceBlob(vec3 p) {
            vec3 dir = normalize(p);
            // Smooth tri-lobe harmonic metaball morphing + slow liquid Simplex flow!
            float lobe = 0.34 * sin(dir.x * 3.0 + uPhase) * cos(dir.y * 3.0 - uPhase * 0.7)
                       + 0.24 * cos(dir.z * 3.0 + uTime * 0.65 + uPhase)
                       + 0.16 * snoise(dir * 1.45 + vec3(uTime * 0.32, uPhase, -uTime * 0.24));
            return dir * (1.0 + lobe);
          }

          void main() {
            vec3 p0 = displaceBlob(position);
            // Finite-difference perturbed normal for razor-crisp liquid chrome reflections!
            vec3 dir = normalize(position);
            vec3 up = abs(dir.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
            vec3 t1 = normalize(cross(up, dir));
            vec3 t2 = normalize(cross(dir, t1));
            vec3 p1 = displaceBlob(normalize(position + t1 * 0.03));
            vec3 p2 = displaceBlob(normalize(position + t2 * 0.03));
            vec3 calcN = normalize(cross(p1 - p0, p2 - p0));
            if (dot(calcN, dir) < 0.0) calcN = -calcN;

            vec4 wp = modelMatrix * vec4(p0, 1.0);
            vWorldP = wp.xyz;
            vec4 mv = viewMatrix * wp;
            vN = normalize(normalMatrix * calcN);
            vV = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: QUICKSILVER_FRAG,
      })

    const blobGeo = new THREE.SphereGeometry(1, 56, 44)
    const dropSpecs: [number, number, number, number][] = [
      [-1.82, 0.78, 0.35, 0.24],
      [1.80, 0.86, 0.42, 0.28],
      [-1.60, -0.68, 0.65, 0.25],
      [1.56, -0.76, 0.50, 0.21],
      [1.04, 1.38, -0.15, 0.17],
    ]
    const droplets: { mesh: THREE.Mesh; base: THREE.Vector3; speed: number; phase: number }[] = []
    for (let i = 0; i < dropSpecs.length; i++) {
      const [dx, dy, dz, sc] = dropSpecs[i]
      const m = new THREE.Mesh(blobGeo, makeLiquidBlobMat(i * 1.9))
      m.position.set(dx, dy, dz)
      m.scale.setScalar(sc)
      group.add(m)
      droplets.push({
        mesh: m,
        base: new THREE.Vector3(dx, dy, dz),
        speed: 0.42 + i * 0.11,
        phase: i * 1.45,
      })
    }

    return {
      group,
      weight: 0,
      fadeUniforms: [uFade],
      timeUniforms: [uTime],
      pointerUniforms: [uPointer],
      pixelRatioUniforms: [uPixelRatio],
      update: (t) => {
        bustGroup.position.y = -0.02 + Math.sin(t * 1.1) * 0.06
        bustGroup.rotation.y = Math.sin(t * 0.40) * 0.16 + uPointer.value.x * 0.24
        bustGroup.rotation.x = -uPointer.value.y * 0.12
        for (const d of droplets) {
          d.mesh.position.y = d.base.y + Math.sin(t * d.speed + d.phase) * 0.14
          d.mesh.position.x = d.base.x + Math.cos(t * d.speed * 0.72 + d.phase) * 0.08
          d.mesh.rotation.x = t * 0.34 + d.phase
          d.mesh.rotation.y = t * 0.44 + d.phase
        }
      },
    }
  }

  // ============================================================================
  // MODE 3: ODYSSEY — Cinematic Interstellar Eclipse Singularity & Accretion Disk
  //         Pitch-black velvet event horizon ringed by razor-sharp golden photon fire —
  //         zero blinding yellow washout, insane contrast behind frosted glass typography!
  // ============================================================================
  private buildOdysseyEclipseRig(): ModeRig {
    const group = new THREE.Group()
    const uTime = { value: 0 }
    const uFade = { value: 0 }
    const uPointer = { value: new THREE.Vector2(0, 0) }
    const uPixelRatio = { value: Math.min(window.devicePixelRatio || 1, 2) }

    const eclipseGroup = new THREE.Group()
    eclipseGroup.rotation.set(0.32, 0, -0.18)
    group.add(eclipseGroup)

    // 1) Velvet Pitch-Black Event Horizon Sphere with razor-sharp molten-gold Einstein Photon Rim
    const bhMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: { uTime, uFade },
      vertexShader: /* glsl */ `
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vP;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          vP = normalize(position);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        ${SIMPLEX_NOISE_GLSL}
        uniform float uTime;
        uniform float uFade;
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vP;
        void main() {
          float ndv = clamp(dot(vN, vV), 0.0, 1.0);
          // Razor-sharp eclipse ring right at the silhouette limb; dead-black velvet inside!
          float photonRing = pow(1.0 - ndv, 5.2);
          float shimmer = 0.78 + 0.22 * snoise(vP * 5.0 + vec3(uTime * 0.4, -uTime * 0.3, 0.0));
          vec3 voidCore = vec3(0.008, 0.008, 0.014);
          vec3 goldFire = mix(vec3(1.0, 0.56, 0.14), vec3(1.0, 0.94, 0.74), pow(photonRing, 1.6));
          vec3 col = voidCore + goldFire * photonRing * shimmer * 1.65;
          gl_FragColor = vec4(col, uFade);
        }
      `,
    })
    eclipseGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.92, 64, 64), bhMat))

    // 2) 15,000 Swirling Relativistic Accretion Disk + Vertically Bent Lensing Arc Particles
    const count = 15000
    const pos = new Float32Array(count * 3)
    const meta = new Float32Array(count * 3) // x=r, y=rand, z=kind(0=disk, 1=lensingArc, 2=outerDust)

    for (let i = 0; i < count; i++) {
      if (i < count * 0.68) {
        const band = Math.pow(Math.random(), 0.72)
        const r = 1.02 + band * 1.68
        const arm = (i % 5) * ((Math.PI * 2) / 5)
        const th = arm + r * 2.8 + (Math.random() - 0.5) * 0.85
        const thick = (Math.random() - 0.5) * (0.035 + band * 0.075)
        pos[i * 3] = Math.cos(th) * r
        pos[i * 3 + 1] = thick
        pos[i * 3 + 2] = Math.sin(th) * r
        meta[i * 3] = r
        meta[i * 3 + 1] = Math.random()
        meta[i * 3 + 2] = 0
      } else if (i < count * 0.88) {
        // Relativistic gravitational lensing arch bending light gracefully over & under the black hole
        const th = Math.random() * Math.PI * 2
        const r = 0.98 + Math.pow(Math.random(), 1.6) * 0.42
        pos[i * 3] = Math.cos(th) * r
        pos[i * 3 + 1] = Math.sin(th) * r
        pos[i * 3 + 2] = (Math.random() - 0.5) * 0.14
        meta[i * 3] = r
        meta[i * 3 + 1] = Math.random()
        meta[i * 3 + 2] = 1
      } else {
        const u = Math.random() * 2 - 1
        const th = Math.random() * Math.PI * 2
        const s = Math.sqrt(1 - u * u)
        const r = 1.4 + Math.random() * 1.5
        pos[i * 3] = r * s * Math.cos(th)
        pos[i * 3 + 1] = r * u * 0.65
        pos[i * 3 + 2] = r * s * Math.sin(th)
        meta[i * 3] = r
        meta[i * 3 + 1] = Math.random()
        meta[i * 3 + 2] = 2
      }
    }

    const diskGeo = new THREE.BufferGeometry()
    diskGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    diskGeo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3))

    const diskMat = new THREE.ShaderMaterial({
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
        varying float vKind;

        void main() {
          float r = aMeta.x;
          vec3 p = position;
          if (aMeta.z < 0.5) {
            float ang = uTime * (0.62 / pow(max(r, 0.8), 0.85));
            float c = cos(ang), s = sin(ang);
            p = vec3(p.x * c - p.z * s, p.y + sin(uTime * 1.5 + r * 4.0 + aMeta.y * 6.28) * 0.022, p.x * s + p.z * c);
          } else if (aMeta.z < 1.5) {
            float ang = uTime * 0.48;
            float c = cos(ang), s = sin(ang);
            p = vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z);
          } else {
            float ang = uTime * 0.07;
            float c = cos(ang), s = sin(ang);
            p = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
          }

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vRad = clamp((r - 1.0) / 1.75, 0.0, 1.0);
          vRand = aMeta.y;
          vKind = aMeta.z;

          float sz = (vKind < 0.5 ? mix(8.6, 3.8, vRad) : vKind < 1.5 ? 6.4 : (3.6 + vRand * 5.2)) * uPixelRatio / max(-mv.z, 1.0);
          gl_PointSize = clamp(sz, 1.0, 7.2);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vRad;
        varying float vRand;
        varying float vKind;

        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float soft = pow(smoothstep(0.5, 0.04, d), 1.65);

          vec3 whiteGold = vec3(1.0, 0.94, 0.74);
          vec3 molten    = vec3(1.0, 0.58, 0.18);
          vec3 indigo    = vec3(0.46, 0.58, 1.0);
          vec3 violet    = vec3(0.76, 0.48, 1.0);

          vec3 col = mix(whiteGold, molten, smoothstep(0.0, 0.45, vRad));
          col = mix(col, mix(indigo, violet, vRand), smoothstep(0.46, 0.96, vRad));
          if (vKind > 0.5 && vKind < 1.5) col = mix(whiteGold, molten, smoothstep(0.0, 0.65, vRand));
          if (vKind > 1.5) col = mix(indigo, whiteGold, vRand * 0.65);

          float alpha = soft * (vKind < 0.5 ? mix(0.84, 0.34, vRad) : vKind < 1.5 ? 0.56 : 0.40) * uFade;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
    eclipseGroup.add(new THREE.Points(diskGeo, diskMat))

    return {
      group,
      weight: 0,
      fadeUniforms: [uFade],
      timeUniforms: [uTime],
      pointerUniforms: [uPointer],
      pixelRatioUniforms: [uPixelRatio],
      update: (t) => {
        eclipseGroup.rotation.z = -0.18 + Math.sin(t * 0.22) * 0.05
      },
    }
  }

  // ============================================================================
  // MODE 4: PHOTOBOOTH (STUDIO) — Sculpted Liquid-Chrome Iridescent Silk Knot
  //         + 16K Flowing Light-Stream Silk Wave Shell + 900 Crystal Bokeh Sparks
  // ============================================================================
  private buildPhotoboothRig(): ModeRig {
    const group = new THREE.Group()
    const uTime = { value: 0 }
    const uFade = { value: 0 }
    const uPointer = { value: new THREE.Vector2(0, 0) }
    const uPixelRatio = { value: Math.min(window.devicePixelRatio || 1, 2) }

    // 1) Ultra-smooth sculpted TorusKnot with flowing harmonic ribbon waves
    const knotGeo = new THREE.TorusKnotGeometry(0.92, 0.23, 280, 56, 2, 3)
    const knotMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: { uTime, uFade, uPointer },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform vec2 uPointer;
        varying vec3 vN;
        varying vec3 vV;
        varying vec2 vUv;
        varying vec3 vPos;
        varying float vWave;
        void main() {
          float w = sin(uv.x * 18.849 - uTime * 1.45) * 0.045 + cos(uv.y * 6.283 + uTime * 0.9) * 0.022;
          vec3 p = position + normal * w;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          vUv = uv;
          vPos = p;
          vWave = w;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uFade;
        varying vec3 vN;
        varying vec3 vV;
        varying vec2 vUv;
        varying vec3 vPos;
        varying float vWave;

        void main() {
          vec3 N = normalize(vN);
          vec3 V = normalize(vV);
          float ndv = clamp(dot(N, V), 0.0, 1.0);
          float fres = pow(1.0 - ndv, 2.15);

          vec3 L1 = normalize(vec3(0.76, 0.68, 0.58));
          vec3 L2 = normalize(vec3(-0.82, 0.30, 0.52));
          vec3 L3 = normalize(vec3(0.12, -0.88, 0.48));

          float d1 = max(dot(N, L1), 0.0);
          float d2 = max(dot(N, L2), 0.0);
          float d3 = max(dot(N, L3), 0.0);

          float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 68.0);
          float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 42.0);
          float spec3 = pow(max(dot(N, normalize(L3 + V)), 0.0), 34.0);

          float ribbonShift = 0.5 + 0.5 * sin(vUv.x * 12.566 + vPos.y * 2.4 - uTime * 0.72);
          vec3 col = vec3(0.022, 0.008, 0.052);
          col += vec3(0.42, 0.14, 0.74) * d1 * 0.52;
          col += vec3(0.18, 0.58, 1.00) * d2 * 0.44;
          col += vec3(0.98, 0.34, 0.68) * d3 * 0.46;

          vec3 iridRim = mix(vec3(1.00, 0.32, 0.74), vec3(0.48, 0.36, 1.00), ribbonShift);
          iridRim = mix(iridRim, vec3(1.00, 0.76, 0.48), smoothstep(0.45, 1.0, d3));
          col += iridRim * fres * 1.45;

          col += vec3(1.00, 0.94, 0.98) * spec1 * 1.35;
          col += vec3(0.55, 0.92, 1.00) * spec2 * 0.72;
          col += vec3(1.00, 0.78, 0.56) * spec3 * 0.62;

          gl_FragColor = vec4(col, mix(0.94, 1.0, fres) * uFade);
        }
      `,
    })
    const knotMesh = new THREE.Mesh(knotGeo, knotMat)
    group.add(knotMesh)

    // 2) 16,000 Flowing Luminous Silk-Wave Particles racing along the ribbon loops
    const posAttr = knotGeo.attributes.position
    const normAttr = knotGeo.attributes.normal
    const uvAttr = knotGeo.attributes.uv
    const pCount = posAttr.count
    const ptsPos = new Float32Array(pCount * 3)
    const ptsMeta = new Float32Array(pCount * 3)
    for (let i = 0; i < pCount; i++) {
      const lift = 0.06 + (i % 9) * 0.017
      ptsPos[i * 3] = posAttr.getX(i) + normAttr.getX(i) * lift
      ptsPos[i * 3 + 1] = posAttr.getY(i) + normAttr.getY(i) * lift
      ptsPos[i * 3 + 2] = posAttr.getZ(i) + normAttr.getZ(i) * lift
      ptsMeta[i * 3] = uvAttr.getX(i)
      ptsMeta[i * 3 + 1] = uvAttr.getY(i)
      ptsMeta[i * 3 + 2] = Math.random()
    }
    const ptsGeo = new THREE.BufferGeometry()
    ptsGeo.setAttribute('position', new THREE.BufferAttribute(ptsPos, 3))
    ptsGeo.setAttribute('aMeta', new THREE.BufferAttribute(ptsMeta, 3))

    const ptsMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uFade, uPixelRatio },
      vertexShader: /* glsl */ `
        ${SIMPLEX_NOISE_GLSL}
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 aMeta;
        varying float vHue;
        varying float vStream;
        void main() {
          vec3 dir = normalize(position);
          float w = snoise(position * 1.55 + vec3(uTime * 0.36, -uTime * 0.28, uTime * 0.22));
          vec3 p = position + dir * (w * 0.20 + 0.05);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vHue = fract(aMeta.x * 2.0 + w * 0.32 + uTime * 0.04);
          float pulse = pow(0.5 + 0.5 * sin(aMeta.x * 31.416 - uTime * 3.0), 2.2);
          vStream = 0.24 + 0.76 * pulse;
          float sz = (4.2 + pulse * 6.2) * uPixelRatio / max(-mv.z, 1.0);
          gl_PointSize = clamp(sz, 1.0, 6.8);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vHue;
        varying float vStream;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = pow(smoothstep(0.5, 0.04, d), 1.6);

          vec3 cViolet = vec3(0.62, 0.36, 1.00);
          vec3 cRose   = vec3(1.00, 0.40, 0.78);
          vec3 cGold   = vec3(1.00, 0.80, 0.50);
          vec3 cCyan   = vec3(0.42, 0.90, 1.00);

          vec3 col = mix(cViolet, cRose, smoothstep(0.0, 0.45, vHue));
          col = mix(col, cGold, smoothstep(0.45, 0.78, vHue));
          col = mix(col, cCyan, smoothstep(0.78, 1.0, vHue));

          gl_FragColor = vec4(col, g * vStream * 0.74 * uFade);
        }
      `,
    })
    const silkPoints = new THREE.Points(ptsGeo, ptsMat)
    group.add(silkPoints)

    // 3) 900 Soft floating rose-gold & lavender studio bokeh sparks orbiting outside the sculpture
    const bokehCount = 900
    const bokehPos = new Float32Array(bokehCount * 3)
    const bokehSeed = new Float32Array(bokehCount * 3)
    for (let i = 0; i < bokehCount; i++) {
      const u = Math.random() * 2 - 1
      const th = Math.random() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const r = 1.65 + Math.random() * 1.15
      bokehPos[i * 3] = r * s * Math.cos(th)
      bokehPos[i * 3 + 1] = r * u
      bokehPos[i * 3 + 2] = r * s * Math.sin(th)
      bokehSeed[i * 3] = Math.random()
      bokehSeed[i * 3 + 1] = Math.random()
      bokehSeed[i * 3 + 2] = Math.random() * Math.PI * 2
    }
    const bokehGeo = new THREE.BufferGeometry()
    bokehGeo.setAttribute('position', new THREE.BufferAttribute(bokehPos, 3))
    bokehGeo.setAttribute('aSeed', new THREE.BufferAttribute(bokehSeed, 3))
    const bokehMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uFade, uPixelRatio },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 aSeed;
        varying float vHue;
        varying float vTwinkle;
        void main() {
          float ang = uTime * (0.08 + aSeed.x * 0.12);
          float c = cos(ang), s = sin(ang);
          vec3 p = vec3(
            position.x * c - position.z * s,
            position.y + sin(uTime * 0.8 + aSeed.z) * 0.10,
            position.x * s + position.z * c
          );
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vHue = aSeed.y;
          vTwinkle = 0.4 + 0.6 * sin(uTime * 2.2 + aSeed.z);
          gl_PointSize = clamp((5.0 + aSeed.x * 8.5) * uPixelRatio / max(-mv.z, 1.0), 1.0, 7.2);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vHue;
        varying float vTwinkle;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = pow(smoothstep(0.5, 0.0, d), 2.1);
          vec3 col = vHue < 0.5 ? vec3(1.0, 0.52, 0.82) : vec3(1.0, 0.82, 0.56);
          gl_FragColor = vec4(col, g * vTwinkle * 0.65 * uFade);
        }
      `,
    })
    group.add(new THREE.Points(bokehGeo, bokehMat))

    return {
      group,
      weight: 0,
      fadeUniforms: [uFade],
      timeUniforms: [uTime],
      pointerUniforms: [uPointer],
      pixelRatioUniforms: [uPixelRatio],
      update: (t) => {
        knotMesh.rotation.y = t * 0.22
        knotMesh.rotation.x = Math.sin(t * 0.29) * 0.26
        silkPoints.rotation.y = t * 0.22
        silkPoints.rotation.x = Math.sin(t * 0.29) * 0.26
      },
    }
  }

  private loop(): void {
    if (this.disposed) return
    this.raf = requestAnimationFrame(() => this.loop())

    const dt = Math.min(this.clock.getDelta(), 0.05)
    const t = this.clock.elapsedTime

    this.smoothPointer.lerp(this.targetPointer, Math.min(1, dt * 4.5))
    this.stage.rotation.y = THREE.MathUtils.lerp(
      this.stage.rotation.y,
      this.smoothPointer.x * 0.38,
      Math.min(1, dt * 3.8)
    )
    this.stage.rotation.x = THREE.MathUtils.lerp(
      this.stage.rotation.x,
      -this.smoothPointer.y * 0.26,
      Math.min(1, dt * 3.8)
    )

    const fadeSpeed = Math.min(1, dt * 5.2)
    for (const k of Object.keys(this.rigs) as VisualMode[]) {
      const rig = this.rigs[k]
      if (!rig) continue
      const target = k === this.mode ? 1 : 0
      rig.weight += (target - rig.weight) * fadeSpeed
      if (Math.abs(target - rig.weight) < 0.002) rig.weight = target

      rig.group.visible = rig.weight > 0.004
      if (!rig.group.visible) continue

      const scale = 0.85 + rig.weight * 0.15
      rig.group.scale.setScalar(scale)

      for (const u of rig.fadeUniforms) u.value = rig.weight
      for (const u of rig.timeUniforms) u.value = t
      for (const u of rig.pointerUniforms) u.value.copy(this.smoothPointer)
      rig.update?.(t, dt)
    }

    this.renderer.render(this.scene, this.camera)
    if (!this.firstFrameFired) {
      this.firstFrameFired = true
      this.onFirstFrame?.()
    }
  }

  public dispose(): void {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.onResizeBound)
    window.removeEventListener('pointermove', this.onPointerMoveBound)
    window.removeEventListener('pointerleave', this.onPointerLeaveBound)

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose()
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose())
        } else {
          obj.material.dispose()
        }
      }
    })
    this.renderer.dispose()
  }
}
