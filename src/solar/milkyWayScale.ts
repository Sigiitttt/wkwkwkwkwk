import * as THREE from 'three'
import { SolarTextureGenerator as G } from './textures'

export type CosmicScaleId =
  | 'solar'
  | 'oort'
  | 'galaxy'
  | 'local_group'
  | 'laniakea'
  | 'cosmic_web'
  | 'universe'

export interface CosmicScaleStop {
  id: CosmicScaleId
  order: string
  label: string
  shortLabel: string
  spanLabel: string
  zoomLevel: number
  lessonId?: string
}

export const COSMIC_SCALE_STOPS: CosmicScaleStop[] = [
  {
    id: 'solar',
    order: '01',
    label: 'Tata Surya & Kuiper',
    shortLabel: 'Tata Surya',
    spanLabel: '~100 SA',
    zoomLevel: 0.48,
  },
  {
    id: 'oort',
    order: '02',
    label: 'Awan Oort & Bintang Lokal',
    shortLabel: 'Bintang Lokal',
    spanLabel: '~50 tc',
    zoomLevel: 1.6,
    lessonId: 'Awan Oort & Alpha Centauri',
  },
  {
    id: 'galaxy',
    order: '03',
    label: 'Galaksi Bima Sakti',
    shortLabel: 'Bima Sakti',
    spanLabel: '100.000 tc',
    zoomLevel: 2.65,
    lessonId: 'Bima Sakti',
  },
  {
    id: 'local_group',
    order: '04',
    label: 'Grup Lokal & Andromeda',
    shortLabel: 'Grup Lokal',
    spanLabel: '10 Juta tc',
    zoomLevel: 3.65,
    lessonId: 'Grup Lokal & Andromeda',
  },
  {
    id: 'laniakea',
    order: '05',
    label: 'Supergugus Laniakea',
    shortLabel: 'Laniakea',
    spanLabel: '520 Juta tc',
    zoomLevel: 4.65,
    lessonId: 'Supergugus Laniakea',
  },
  {
    id: 'cosmic_web',
    order: '06',
    label: 'Jaring Kosmik',
    shortLabel: 'Jaring Kosmik',
    spanLabel: '10 Miliar tc',
    zoomLevel: 5.65,
    lessonId: 'Jaring Kosmik',
  },
  {
    id: 'universe',
    order: '07',
    label: 'Alam Semesta Teramati (CMB)',
    shortLabel: 'Semesta 93M tc',
    spanLabel: '93 Miliar tc',
    zoomLevel: 6.5,
    lessonId: 'Alam Semesta Teramati',
  },
]

export const MAX_COSMIC_ZOOM_LEVEL = 6.65

export function scaleIdFromZoomLevel(z: number): CosmicScaleId {
  if (z < 1.12) return 'solar'
  if (z < 2.15) return 'oort'
  if (z < 3.15) return 'galaxy'
  if (z < 4.15) return 'local_group'
  if (z < 5.15) return 'laniakea'
  if (z < 6.08) return 'cosmic_web'
  return 'universe'
}

/** Smooth continuous astronomical span readout across ~20 orders of magnitude. */
export function formatCosmicSpan(z: number): string {
  // Piecewise log10(light-years) knots matching each octave stop accurately:
  // z=0 -> 30 AU (0.00047 ly), z=1 -> 130 AU (0.00205 ly), z=1.6 -> 50 ly,
  // z=2.65 -> 1e5 ly, z=3.65 -> 1e7 ly, z=4.65 -> 5.2e8 ly, z=5.65 -> 1e10 ly, z=6.5 -> 9.3e10 ly
  const knots: [number, number][] = [
    [0.0, -3.32],
    [1.0, -2.68],
    [1.6, 1.70],
    [2.65, 5.00],
    [3.65, 7.00],
    [4.65, 8.716],
    [5.65, 10.00],
    [6.5, 10.968],
    [6.7, 10.97],
  ]
  const cz = Math.max(0, Math.min(6.7, z))
  let logLy = knots[knots.length - 1][1]
  for (let i = 0; i < knots.length - 1; i++) {
    const [z0, l0] = knots[i]
    const [z1, l1] = knots[i + 1]
    if (cz >= z0 && cz <= z1) {
      const t = (cz - z0) / Math.max(1e-5, z1 - z0)
      logLy = l0 + (l1 - l0) * t
      break
    }
  }
  const ly = Math.pow(10, logLy)
  if (ly < 0.15) {
    const au = Math.max(25, Math.round(ly * 63241))
    if (au >= 1000) return `~${(au / 1000).toFixed(1)} rb SA`
    return `~${au} SA`
  }
  if (ly < 950) return `~${ly < 10 ? ly.toFixed(1) : Math.round(ly)} thn cahaya`
  if (ly < 995_000) return `~${Math.round(ly / 1000)} rb thn cahaya`
  if (ly < 995_000_000) {
    const m = ly / 1_000_000
    return `~${m < 12 ? m.toFixed(1) : Math.round(m)} juta thn cahaya`
  }
  const b = ly / 1_000_000_000
  return `~${b < 12 ? b.toFixed(1) : Math.min(93, Math.round(b))} miliar thn cahaya`
}

export function getOurPositionLabel(z: number): { title: string; sub: string } | null {
  if (z < 1.12) return null
  if (z < 2.15) return { title: 'Posisi Kita · Tata Surya', sub: 'Pusat Awan Oort' }
  if (z < 3.15) return { title: 'Posisi Kita · Lengan Orion', sub: '~26.670 tc dari Sgr A*' }
  if (z < 4.15) return { title: 'Posisi Kita · Bima Sakti', sub: '2,54 jt tc dari Andromeda' }
  if (z < 5.15) return { title: 'Posisi Kita · Grup Lokal', sub: 'Aliran Tepi Gugus Virgo' }
  if (z < 6.08) return { title: 'Posisi Kita · Supergugus Laniakea', sub: 'Simpul Jaring Kosmik' }
  return { title: 'Pusat Pengamat · Bumi', sub: 'Radius Kausal 46,5 Miliar tc' }
}

const SIMPLEX_GLSL = /* glsl */ `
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

interface OctaveLayer {
  group: THREE.Group
  centerZ: number
  inStart: number
  inEnd: number
  outStart: number
  outEnd: number
  fadeUniforms: { value: number }[]
  scaleUniforms: { value: number }[]
  lineMats: { mat: THREE.LineBasicMaterial; baseOp: number }[]
  hitMesh: THREE.Mesh
}

function makeStarCloudMaterial(
  uTime: { value: number },
  pixelRatio: number,
  spinRate = 0.0
): {
  mat: THREE.ShaderMaterial
  uFade: { value: number }
  uScale: { value: number }
} {
  const uFade = { value: 0 }
  const uScale = { value: 1 }
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime,
      uFade,
      uScale,
      uPixel: { value: pixelRatio },
      uSpin: { value: spinRate },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute vec3 aMeta;
      uniform float uTime;
      uniform float uScale;
      uniform float uPixel;
      uniform float uSpin;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        if (abs(uSpin) > 0.0001) {
          float ang = uTime * uSpin / (0.35 + aMeta.y);
          float c = cos(ang), s = sin(ang);
          p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
        }
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vColor = aColor;
        vAlpha = aMeta.z;
        float optScale = sqrt(clamp(uScale, 0.14, 1.85));
        float sz = (aMeta.x * 96.0 * optScale) * uPixel / max(-mv.z, 18.0);
        gl_PointSize = clamp(sz, 1.0 * uPixel, 6.2 * uPixel);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uFade;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float disc = pow(smoothstep(0.5, 0.04, d), 1.65);
        gl_FragColor = vec4(vColor * disc, disc * vAlpha * uFade);
      }
    `,
  })
  return { mat, uFade, uScale }
}

/**
 * 7-Level Powers-of-Ten Cosmic Hierarchy Engine (Float32-Safe, 60 FPS):
 *  - Inside Solar System (solarGroup): Kuiper Belt (30–50 AU) + Heliopause Bubble (120 AU)
 *  - Octave 1 (z=1.60): Spherical Oort Cloud + Alpha Centauri, Sirius & Nearby Stars (~50 ly)
 *  - Octave 2 (z=2.65): Barred Spiral Milky Way Galaxy + Sagittarius A* + Orion Arm (~100,000 ly)
 *  - Octave 3 (z=3.65): Local Group — Milky Way, Andromeda (M31), Triangulum (M33), LMC/SMC (~10M ly)
 *  - Octave 4 (z=4.65): Laniakea Supercluster — 100K galaxies flowing into Great Attractor (~520M ly)
 *  - Octave 5 (z=5.65): Filamentary Cosmic Web & Cosmic Voids (~10B ly)
 *  - Octave 6 (z=6.50): Observable Universe Causal Horizon Sphere & ESA Planck CMB Shell (~93B ly)
 *
 * Every single level is anchored so (0, 0, 0) is OUR TRUE POSITION (Earth / Solar System / Orion Arm /
 * Milky Way / Local Group / Laniakea / Observer Horizon Center), making zoom transitions 100% seamless!
 */
export class MilkyWayScaleRig {
  /** Attached inside solarRoot so Kuiper Belt scales down uniformly with the Solar System! */
  public readonly solarKuiperGroup = new THREE.Group()
  /** Attached directly to scene at (0,0,0) for octaves 1..6 */
  public readonly macroRoot = new THREE.Group()

  public readonly kuiperHitMesh: THREE.Mesh
  private heliopauseMesh: THREE.Mesh
  private heliopauseMat: THREE.ShaderMaterial
  private uHelioFade = { value: 0 }

  private layers: OctaveLayer[] = []
  private originBeaconMesh: THREE.Mesh
  private originBeaconMat: THREE.ShaderMaterial
  private uOriginBeaconFade = { value: 0 }
  private uTime = { value: 0 }

  constructor(scene: THREE.Scene, solarParent: THREE.Object3D, pixelRatio: number) {
    solarParent.add(this.solarKuiperGroup)
    scene.add(this.macroRoot)

    // 1. Kuiper Belt + Heliopause inside solarParent
    this.buildKuiperBelt()
    this.kuiperHitMesh = new THREE.Mesh(
      new THREE.TorusGeometry(89, 5.5, 10, 64),
      new THREE.MeshBasicMaterial({ visible: false })
    )
    this.kuiperHitMesh.rotation.x = Math.PI / 2
    this.kuiperHitMesh.name = 'Sabuk Kuiper'
    this.solarKuiperGroup.add(this.kuiperHitMesh)

    this.heliopauseMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uFade: this.uHelioFade },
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
          float rim = pow(clamp(dot(-vN, vV), 0.0, 1.0), 3.0);
          float shell = pow(1.0 - clamp(dot(-vN, vV), 0.0, 1.0), 2.2) * 0.42 + rim * 0.36;
          vec3 col = mix(vec3(0.18, 0.56, 0.96), vec3(0.56, 0.90, 1.0), rim);
          gl_FragColor = vec4(col, shell * 0.30 * uFade);
        }
      `,
    })
    this.heliopauseMesh = new THREE.Mesh(new THREE.SphereGeometry(110, 44, 32), this.heliopauseMat)
    this.heliopauseMesh.visible = false
    this.solarKuiperGroup.add(this.heliopauseMesh)

    // 2. Build Octaves 1..6
    this.layers.push(
      this.buildOortAndNearbyStarsLayer(pixelRatio),
      this.buildMilkyWayLayer(pixelRatio),
      this.buildLocalGroupLayer(pixelRatio),
      this.buildLaniakeaLayer(pixelRatio),
      this.buildCosmicWebLayer(pixelRatio),
      this.buildObservableUniverseLayer(pixelRatio)
    )
    for (const l of this.layers) {
      l.group.visible = false
      this.macroRoot.add(l.group)
    }

    // 3. Crisp Pulsing "Posisi Kita" Origin Beacon at (0, 0, 0) for Macro Scales
    this.originBeaconMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: this.uTime, uFade: this.uOriginBeaconFade },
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
          float r = length((vUv - 0.5) * 2.0);
          if (r > 1.0) discard;
          float core = exp(-r * r * 26.0);
          float ring = exp(-pow((r - 0.44) * 18.0, 2.0));
          float pulseT = fract(uTime * 0.48);
          float wave = exp(-pow((r - pulseT) * 15.0, 2.0)) * (1.0 - pulseT);
          vec3 col = mix(vec3(0.45, 0.86, 1.0), vec3(1.0, 0.98, 0.90), core);
          float a = (core * 0.95 + ring * 0.52 + wave * 0.55) * uFade;
          gl_FragColor = vec4(col, a);
        }
      `,
    })
    this.originBeaconMesh = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), this.originBeaconMat)
    this.originBeaconMesh.visible = false
    this.macroRoot.add(this.originBeaconMesh)
  }

  private buildKuiperBelt() {
    const perVariant = 520
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const col = new THREE.Color()

    for (let vIdx = 0; vIdx < 2; vIdx++) {
      const geo = new THREE.IcosahedronGeometry(1, 0)
      const p = geo.attributes.position
      const vec = new THREE.Vector3()
      for (let i = 0; i < p.count; i++) {
        vec.fromBufferAttribute(p, i).normalize()
        const n = G.fbm3(vec.x * 1.9 + vIdx * 5.1, vec.y * 1.9, vec.z * 1.9, 2)
        vec.multiplyScalar(0.75 + n * 0.55)
        p.setXYZ(i, vec.x, vec.y, vec.z)
      }
      geo.computeVertexNormals()

      const mat = new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        roughness: 0.72,
        metalness: 0.08,
        emissive: new THREE.Color(0x38bdf8),
        emissiveIntensity: 0.12,
        flatShading: true,
      })

      const inst = new THREE.InstancedMesh(geo, mat, perVariant)
      for (let i = 0; i < perVariant; i++) {
        const a = Math.random() * Math.PI * 2
        const r = 80.5 + Math.pow(Math.random(), 0.85) * 18.0
        const y = (Math.random() - 0.5) * (3.2 + (r - 80) * 0.22)
        const pos = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)
        e.set(Math.random() * 6, Math.random() * 6, Math.random() * 6)
        q.setFromEuler(e)
        const sc = 0.08 + Math.pow(Math.random(), 2.6) * 0.36
        m.compose(pos, q, new THREE.Vector3(sc * 1.15, sc * 0.85, sc))
        inst.setMatrixAt(i, m)

        const shade = 0.62 + Math.random() * 0.38
        col.setRGB(shade * 0.82, shade * 0.92, shade)
        inst.setColorAt(i, col)
      }
      inst.instanceMatrix.needsUpdate = true
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true
      this.solarKuiperGroup.add(inst)
    }
  }

  // ====================================================================
  // OCTAVE 1 (z = 1.60): SPHERICAL OORT CLOUD + NEARBY STARS (~50 ly)
  // ====================================================================
  private buildOortAndNearbyStarsLayer(pixelRatio: number): OctaveLayer {
    const group = new THREE.Group()
    const count = 9000
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const meta = new Float32Array(count * 3)

    // 1a) Inner Hills torus + Outer isotropic Oort Cloud icy comet shell (r = 14..38)
    const oortN = 8600
    for (let i = 0; i < oortN; i++) {
      const isHills = i < 2400
      const u = (Math.random() * 2 - 1) * (isHills ? 0.36 : 1.0)
      const th = Math.random() * Math.PI * 2
      const s = Math.sqrt(Math.max(0, 1 - u * u))
      const r = isHills ? 13 + Math.random() * 9 : 21 + Math.pow(Math.random(), 0.7) * 18
      pos[i * 3] = r * s * Math.cos(th)
      pos[i * 3 + 1] = r * u
      pos[i * 3 + 2] = r * s * Math.sin(th)

      col[i * 3] = 0.56
      col[i * 3 + 1] = 0.84
      col[i * 3 + 2] = 1.0
      meta[i * 3] = 0.52
      meta[i * 3 + 1] = r / 40
      meta[i * 3 + 2] = isHills ? 0.42 : 0.28
    }

    // 1b) Real Nearby Star Systems + Background Local Bubble Stars
    const realStars: { p: [number, number, number]; c: [number, number, number]; sz: number }[] = [
      { p: [42, 11, -24], c: [1.0, 0.94, 0.76], sz: 2.8 }, // Alpha Centauri A/B (4.37 ly)
      { p: [40, 9.5, -22.5], c: [1.0, 0.56, 0.42], sz: 1.7 }, // Proxima Centauri (4.24 ly)
      { p: [-36, 32, 22], c: [1.0, 0.58, 0.44], sz: 1.8 }, // Barnard's Star (5.96 ly)
      { p: [-58, -18, 44], c: [0.78, 0.92, 1.0], sz: 3.2 }, // Sirius A/B (8.60 ly)
      { p: [62, -26, 38], c: [1.0, 0.82, 0.60], sz: 2.1 }, // Epsilon Eridani (10.5 ly)
      { p: [28, -48, -56], c: [1.0, 0.90, 0.72], sz: 2.2 }, // Tau Ceti (11.9 ly)
      { p: [-72, 46, -34], c: [0.80, 0.93, 1.0], sz: 2.9 }, // Vega (25.0 ly)
      { p: [78, 28, 48], c: [1.0, 0.52, 0.40], sz: 1.8 }, // TRAPPIST-1 (40.7 ly)
    ]

    const linePts: THREE.Vector3[] = []
    realStars.forEach((st, idx) => {
      const i = oortN + idx
      pos.set(st.p, i * 3)
      col.set(st.c, i * 3)
      meta.set([st.sz, 0.5, 0.98], i * 3)
      linePts.push(new THREE.Vector3(0, 0, 0), new THREE.Vector3(...st.p))
    })

    for (let i = oortN + realStars.length; i < count; i++) {
      const u = Math.random() * 2 - 1
      const th = Math.random() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const r = 42 + Math.random() * 68
      pos[i * 3] = r * s * Math.cos(th)
      pos[i * 3 + 1] = r * u
      pos[i * 3 + 2] = r * s * Math.sin(th)
      const warm = i % 3 === 0
      col[i * 3] = warm ? 1.0 : 0.76
      col[i * 3 + 1] = warm ? 0.86 : 0.88
      col[i * 3 + 2] = warm ? 0.68 : 1.0
      meta[i * 3] = 0.85 + Math.random() * 0.95
      meta[i * 3 + 1] = 0.8
      meta[i * 3 + 2] = 0.78
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3))

    const { mat, uFade, uScale } = makeStarCloudMaterial(this.uTime, pixelRatio, 0.008)
    const pts = new THREE.Points(geo, mat)
    pts.frustumCulled = false
    group.add(pts)

    // ESA Gaia-style 3D astrometric radial vectors to nearest stars
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    })
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(linePts), lineMat)
    group.add(lines)

    const hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(78, 18, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    )
    hitMesh.name = 'Awan Oort & Alpha Centauri'
    group.add(hitMesh)

    return {
      group,
      centerZ: 1.6,
      inStart: 0.82,
      inEnd: 1.32,
      outStart: 2.15,
      outEnd: 2.68,
      fadeUniforms: [uFade],
      scaleUniforms: [uScale],
      lineMats: [{ mat: lineMat, baseOp: 0.22 }],
      hitMesh,
    }
  }

  // ====================================================================
  // OCTAVE 2 (z = 2.65): BARRED SPIRAL MILKY WAY GALAXY (~100,000 ly)
  // Solar System is at (0, 0, 0) in Orion Arm; Sagittarius A* is at (-36, 0, -22)!
  // ====================================================================
  private buildMilkyWayLayer(pixelRatio: number): OctaveLayer {
    const group = new THREE.Group()
    const galCenter = new THREE.Vector3(-36, 0, -22)
    const discHolder = new THREE.Group()
    discHolder.position.copy(galCenter)
    group.add(discHolder)

    const sunRelX = -galCenter.x
    const sunRelZ = -galCenter.z
    const sunR = Math.hypot(sunRelX, sunRelZ) // ~42.19 (52% of R_max = 82)
    const sunAng = Math.atan2(sunRelZ, sunRelX)
    const pitchK = 2.45
    const orionBase = sunAng - Math.log(1 + (sunR / 82) * 3.4) * pitchK

    const count = 24000
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const meta = new Float32Array(count * 3)

    for (let i = 0; i < count; i++) {
      if (i < 5400) {
        // SBbc Elongated Golden Galactic Bar & Bulge
        const barAng = sunAng - 0.48
        const along = (Math.random() * 2 - 1) * Math.pow(Math.random(), 0.65) * 21
        const across = (Math.random() * 2 - 1) * Math.pow(Math.random(), 1.3) * 7.5
        const height = (Math.random() * 2 - 1) * Math.pow(Math.random(), 1.5) * 5.5
        const cb = Math.cos(barAng), sb = Math.sin(barAng)
        const gx = along * cb - across * sb
        const gz = along * sb + across * cb
        pos[i * 3] = gx
        pos[i * 3 + 1] = height
        pos[i * 3 + 2] = gz
        const rn = Math.min(1, Math.hypot(gx, gz) / 22)
        col[i * 3] = 1.0
        col[i * 3 + 1] = 0.82 + (1 - rn) * 0.14
        col[i * 3 + 2] = 0.56 + (1 - rn) * 0.28
        meta[i * 3] = 0.72 + (1 - rn) * 0.75
        meta[i * 3 + 1] = rn * 0.25
        meta[i * 3 + 2] = 0.78
      } else if (i < 21200) {
        const isOrion = i % 7 === 0
        const f = isOrion ? 0.42 + (Math.random() - 0.5) * 0.30 : Math.pow(Math.random(), 0.78)
        const r = THREE.MathUtils.clamp(8 + f * 76, 7, 86)
        const rf = r / 82
        const armOffset = isOrion ? 0 : ((i % 4) * Math.PI) / 2 + 0.36
        const scatter = (Math.random() - 0.5) * (isOrion ? 0.15 : 0.26 + rf * 0.36)
        const th = orionBase + armOffset + Math.log(1 + rf * 3.4) * pitchK + scatter
        pos[i * 3] = Math.cos(th) * r
        pos[i * 3 + 1] = (Math.random() - 0.5) * (3.0 * (1 - rf * 0.65))
        pos[i * 3 + 2] = Math.sin(th) * r

        const isHII = !isOrion && i % 31 === 0
        const isOB = i % 11 === 0
        if (isHII) {
          col[i * 3] = 0.98; col[i * 3 + 1] = 0.54; col[i * 3 + 2] = 0.76
        } else if (rf < 0.24) {
          col[i * 3] = 1.0; col[i * 3 + 1] = 0.88; col[i * 3 + 2] = 0.70
        } else if (isOB) {
          col[i * 3] = 0.88; col[i * 3 + 1] = 0.95; col[i * 3 + 2] = 1.0
        } else {
          col[i * 3] = 0.56 - rf * 0.14
          col[i * 3 + 1] = 0.76 - rf * 0.10
          col[i * 3 + 2] = 1.0
        }
        meta[i * 3] = isHII ? 1.15 : isOB ? 0.95 : 0.52 + (1 - rf) * 0.25
        meta[i * 3 + 1] = rf
        meta[i * 3 + 2] = 0.68
      } else {
        const u = Math.random() * 2 - 1
        const th = Math.random() * Math.PI * 2
        const s = Math.sqrt(1 - u * u)
        const r = 20 + Math.random() * 72
        pos[i * 3] = r * s * Math.cos(th)
        pos[i * 3 + 1] = r * u * 0.42
        pos[i * 3 + 2] = r * s * Math.sin(th)
        col[i * 3] = 0.78; col[i * 3 + 1] = 0.84; col[i * 3 + 2] = 0.98
        meta[i * 3] = 0.44; meta[i * 3 + 1] = 0.9; meta[i * 3 + 2] = 0.42
      }
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3))
    const { mat, uFade, uScale } = makeStarCloudMaterial(this.uTime, pixelRatio, 0.014)
    const pts = new THREE.Points(geo, mat)
    pts.frustumCulled = false
    discHolder.add(pts)

    // Soft Sagittarius A* Galactic Bulge Glow
    const bulgeFade = { value: 0 }
    const bulgeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uFade: bulgeFade },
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
          float g = pow(clamp(dot(vN, vV), 0.0, 1.0), 3.0);
          vec3 col = mix(vec3(0.96, 0.62, 0.28), vec3(1.0, 0.96, 0.84), g);
          gl_FragColor = vec4(col, g * 0.68 * uFade);
        }
      `,
    })
    const bulge = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 24), bulgeMat)
    bulge.scale.set(1.25, 0.48, 1.05)
    discHolder.add(bulge)

    // Solar System 230-Myr Galactic Orbit Ring passing right through (0, 0, 0)
    const orbPts: THREE.Vector3[] = []
    for (let i = 0; i < 128; i++) {
      const a = (i / 128) * Math.PI * 2
      orbPts.push(new THREE.Vector3(Math.cos(a) * sunR, 0, Math.sin(a) * sunR))
    }
    const orbMat = new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    })
    discHolder.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(orbPts), orbMat))

    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(78, 78, 14, 36),
      new THREE.MeshBasicMaterial({ visible: false })
    )
    hitMesh.position.copy(galCenter)
    hitMesh.name = 'Bima Sakti'
    group.add(hitMesh)

    return {
      group,
      centerZ: 2.65,
      inStart: 1.75,
      inEnd: 2.35,
      outStart: 3.25,
      outEnd: 3.85,
      fadeUniforms: [uFade, bulgeFade],
      scaleUniforms: [uScale],
      lineMats: [{ mat: orbMat, baseOp: 0.30 }],
      hitMesh,
    }
  }

  // ====================================================================
  // OCTAVE 3 (z = 3.65): LOCAL GROUP — MILKY WAY + ANDROMEDA M31 + M33 (~10M ly)
  // ====================================================================
  private buildLocalGroupLayer(pixelRatio: number): OctaveLayer {
    const group = new THREE.Group()
    const count = 18500
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const meta = new Float32Array(count * 3)

    let idx = 0
    const addMiniSpiral = (
      cx: number,
      cy: number,
      cz: number,
      rad: number,
      nStars: number,
      tiltX: number,
      tiltZ: number,
      warmTint: number
    ) => {
      const eul = new THREE.Euler(tiltX, 0.3, tiltZ)
      const v = new THREE.Vector3()
      for (let i = 0; i < nStars && idx < count; i++) {
        const isBulge = i < nStars * 0.25
        const f = Math.pow(Math.random(), isBulge ? 1.5 : 0.78)
        const r = isBulge ? f * rad * 0.30 : (0.12 + f * 0.88) * rad
        const arm = i % 2
        const th = isBulge
          ? Math.random() * Math.PI * 2
          : arm * Math.PI + Math.log(1 + (r / rad) * 3.2) * 2.4 + (Math.random() - 0.5) * 0.45
        v.set(
          Math.cos(th) * r,
          (Math.random() - 0.5) * rad * (isBulge ? 0.14 : 0.045),
          Math.sin(th) * r
        ).applyEuler(eul)
        pos[idx * 3] = cx + v.x
        pos[idx * 3 + 1] = cy + v.y
        pos[idx * 3 + 2] = cz + v.z

        if (isBulge) {
          col[idx * 3] = 1.0; col[idx * 3 + 1] = 0.88; col[idx * 3 + 2] = 0.68
        } else {
          col[idx * 3] = 0.56 + warmTint * 0.25
          col[idx * 3 + 1] = 0.76 + warmTint * 0.10
          col[idx * 3 + 2] = 1.0
        }
        meta[idx * 3] = isBulge ? 0.88 : 0.58
        meta[idx * 3 + 1] = r / rad
        meta[idx * 3 + 2] = 0.78
        idx++
      }
    }

    // Andromeda M31 (2.54M ly away — larger tilted grand spiral!)
    const m31Center = new THREE.Vector3(48, 14, 34)
    addMiniSpiral(m31Center.x, m31Center.y, m31Center.z, 21, 9800, 0.92, -0.38, 0.28)
    // Triangulum M33 (2.73M ly away)
    addMiniSpiral(24, -16, 54, 10.5, 3600, 0.35, 0.52, 0.0)
    // LMC & SMC dwarf irregular satellites near our Milky Way at (0, 0, 0)
    addMiniSpiral(7.5, -4.5, 4.2, 3.4, 1200, 0.5, 0.2, 0.1)
    addMiniSpiral(5.2, -7.2, -3.5, 2.2, 700, -0.4, 0.3, 0.05)

    // ~75 Dwarf Spheroidal Galaxies & Local Group Halo clusters
    const dwarfCenters: THREE.Vector3[] = []
    for (let d = 0; d < 64; d++) {
      const u = Math.random() * 2 - 1
      const th = Math.random() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const r = 12 + Math.random() * 78
      dwarfCenters.push(new THREE.Vector3(r * s * Math.cos(th) + 16, r * u * 0.65, r * s * Math.sin(th) + 12))
    }
    for (; idx < count; idx++) {
      const dc = dwarfCenters[idx % dwarfCenters.length]
      const spread = Math.pow(Math.random(), 1.6) * 1.9
      const th = Math.random() * Math.PI * 2
      const u = Math.random() * 2 - 1
      const s = Math.sqrt(1 - u * u)
      pos[idx * 3] = dc.x + spread * s * Math.cos(th)
      pos[idx * 3 + 1] = dc.y + spread * u
      pos[idx * 3 + 2] = dc.z + spread * s * Math.sin(th)
      col[idx * 3] = 0.84; col[idx * 3 + 1] = 0.88; col[idx * 3 + 2] = 1.0
      meta[idx * 3] = 0.55; meta[idx * 3 + 1] = 0.7; meta[idx * 3 + 2] = 0.62
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3))
    const { mat, uFade, uScale } = makeStarCloudMaterial(this.uTime, pixelRatio, 0.0)
    const pts = new THREE.Points(geo, mat)
    pts.frustumCulled = false
    group.add(pts)

    // Subtle Milky Way <-> Andromeda gravitational infall trajectory line
    const infallMat = new THREE.LineBasicMaterial({
      color: 0xa5b4fc,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    })
    const infallLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), m31Center]),
      infallMat
    )
    group.add(infallLine)

    const hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(85, 18, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    )
    hitMesh.name = 'Grup Lokal & Andromeda'
    group.add(hitMesh)

    return {
      group,
      centerZ: 3.65,
      inStart: 2.82,
      inEnd: 3.35,
      outStart: 4.22,
      outEnd: 4.78,
      fadeUniforms: [uFade],
      scaleUniforms: [uScale],
      lineMats: [{ mat: infallMat, baseOp: 0.28 }],
      hitMesh,
    }
  }

  // ====================================================================
  // OCTAVE 4 (z = 4.65): LANIAKEA SUPERCLUSTER (~520M ly)
  // 100,000 galaxies flowing along curved gravitational watershed streamlines
  // from our Local Group (0,0,0) -> Virgo Cluster -> The Great Attractor!
  // ====================================================================
  private buildLaniakeaLayer(pixelRatio: number): OctaveLayer {
    const group = new THREE.Group()
    const attractor = new THREE.Vector3(-28, -5, -18)
    const virgo = new THREE.Vector3(-11, -2, -7)

    // Generate 135 organic curved gravitational streamlines converging on the Great Attractor
    const curves: THREE.CatmullRomCurve3[] = []
    // Streamline #0 passes directly through (0,0,0) [Local Group] -> Virgo -> Great Attractor!
    curves.push(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(24, 9, 18),
        new THREE.Vector3(0, 0, 0),
        virgo,
        attractor,
      ])
    )

    for (let s = 1; s < 135; s++) {
      const u = Math.random() * 2 - 1
      const th = Math.random() * Math.PI * 2
      const sinP = Math.sqrt(1 - u * u)
      const rStart = 42 + Math.random() * 56
      const p0 = new THREE.Vector3(
        attractor.x + rStart * sinP * Math.cos(th),
        attractor.y + rStart * u * 0.62,
        attractor.z + rStart * sinP * Math.sin(th)
      )
      const mid1 = p0.clone().lerp(attractor, 0.36)
      mid1.x += Math.sin(s * 2.1) * 14
      mid1.y += Math.cos(s * 1.7) * 9
      mid1.z += Math.sin(s * 3.3) * 14
      const mid2 = p0.clone().lerp(attractor, 0.72)
      mid2.x += Math.cos(s * 2.9) * 7
      mid2.z -= Math.sin(s * 2.4) * 7
      curves.push(new THREE.CatmullRomCurve3([p0, mid1, mid2, attractor]))
    }

    const count = 22000
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const meta = new Float32Array(count * 3)

    const pTmp = new THREE.Vector3()
    for (let i = 0; i < count; i++) {
      const curve = curves[i % curves.length]
      // Concentrate galaxy density closer to the Great Attractor & Virgo knots
      const t = Math.pow(Math.random(), 0.78)
      curve.getPoint(t, pTmp)
      const spread = (1.0 - t * 0.72) * 3.2 + 0.45
      pos[i * 3] = pTmp.x + (Math.random() - 0.5) * spread
      pos[i * 3 + 1] = pTmp.y + (Math.random() - 0.5) * spread * 0.75
      pos[i * 3 + 2] = pTmp.z + (Math.random() - 0.5) * spread

      // Tully Laniakea color ramp: ice-cyan outer tributaries -> pearl-white -> molten gold Great Attractor
      if (t > 0.72) {
        const k = (t - 0.72) / 0.28
        col[i * 3] = 1.0
        col[i * 3 + 1] = 0.78 + k * 0.18
        col[i * 3 + 2] = 0.36 + k * 0.38
      } else {
        const k = t / 0.72
        col[i * 3] = 0.42 + k * 0.58
        col[i * 3 + 1] = 0.80 + k * 0.08
        col[i * 3 + 2] = 1.0 - k * 0.52
      }
      meta[i * 3] = t > 0.82 ? 0.92 : 0.48 + t * 0.32
      meta[i * 3 + 1] = 1 - t
      meta[i * 3 + 2] = 0.46 + t * 0.48
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3))
    const { mat, uFade, uScale } = makeStarCloudMaterial(this.uTime, pixelRatio, 0.0)
    const pts = new THREE.Points(geo, mat)
    pts.frustumCulled = false
    group.add(pts)

    // Delicate glowing peculiar-velocity watershed filament lines (every 3rd streamline)
    const streamSegs: THREE.Vector3[] = []
    for (let s = 0; s < curves.length; s += 2) {
      const cPts = curves[s].getPoints(18)
      for (let k = 0; k < cPts.length - 1; k++) {
        streamSegs.push(cPts[k], cPts[k + 1])
      }
    }
    const streamMat = new THREE.LineBasicMaterial({
      color: 0xfcd34d,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    })
    group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(streamSegs), streamMat))

    const hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(86, 18, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    )
    hitMesh.name = 'Supergugus Laniakea'
    group.add(hitMesh)

    return {
      group,
      centerZ: 4.65,
      inStart: 3.82,
      inEnd: 4.35,
      outStart: 5.22,
      outEnd: 5.78,
      fadeUniforms: [uFade],
      scaleUniforms: [uScale],
      lineMats: [{ mat: streamMat, baseOp: 0.14 }],
      hitMesh,
    }
  }

  // ====================================================================
  // OCTAVE 5 (z = 5.65): FILAMENTARY COSMIC WEB & COSMIC VOIDS (~10B ly)
  // 3D Dark-Matter & Supercluster network surrounding dark spherical Voids!
  // ====================================================================
  private buildCosmicWebLayer(pixelRatio: number): OctaveLayer {
    const group = new THREE.Group()

    // Node #0 is Laniakea right at (0, 0, 0)!
    const nodes: THREE.Vector3[] = [new THREE.Vector3(0, 0, 0)]
    for (let i = 1; i < 46; i++) {
      const u = Math.random() * 2 - 1
      const th = Math.random() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const r = 20 + Math.pow(Math.random(), 0.72) * 74
      nodes.push(new THREE.Vector3(r * s * Math.cos(th), r * u * 0.78, r * s * Math.sin(th)))
    }

    // Connect nearby supercluster nodes into a true 3D Voronoi-like filament network
    const edges: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = []
    for (let i = 0; i < nodes.length; i++) {
      const dists = nodes
        .map((n, j) => ({ j, d: nodes[i].distanceTo(n) }))
        .filter((x) => x.j > i && x.d < 46)
        .sort((a, b) => a.d - b.d)
        .slice(0, 4)
      for (const nb of dists) {
        const a = nodes[i]
        const b = nodes[nb.j]
        const mid = a.clone().lerp(b, 0.5)
        // Slight organic bow around intervening cosmic voids
        mid.x += Math.sin(i * 3.1 + nb.j) * 4.5
        mid.y += Math.cos(i * 2.3 - nb.j) * 4.5
        mid.z += Math.sin(i * 1.7 + nb.j * 2) * 4.5
        edges.push([a, mid, b])
      }
    }

    const count = 26000
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const meta = new Float32Array(count * 3)

    for (let i = 0; i < count; i++) {
      const edge = edges[i % Math.max(1, edges.length)]
      // Bias slightly toward supercluster nodes (t near 0 or 1)
      const raw = Math.random()
      const t = raw < 0.32 ? Math.pow(Math.random(), 2.2) * 0.25 : raw > 0.68 ? 1 - Math.pow(Math.random(), 2.2) * 0.25 : Math.random()
      const omt = 1 - t
      const px = omt * omt * edge[0].x + 2 * omt * t * edge[1].x + t * t * edge[2].x
      const py = omt * omt * edge[0].y + 2 * omt * t * edge[1].y + t * t * edge[2].y
      const pz = omt * omt * edge[0].z + 2 * omt * t * edge[1].z + t * t * edge[2].z

      const knotProximity = Math.max(1 - t * 3.2, 1 - (1 - t) * 3.2, 0)
      const tubeSpread = (1.6 - knotProximity * 0.9) * Math.pow(Math.random(), 0.7) * 2.8
      const a = Math.random() * Math.PI * 2
      const u = Math.random() * 2 - 1
      const s = Math.sqrt(1 - u * u)

      pos[i * 3] = px + tubeSpread * s * Math.cos(a)
      pos[i * 3 + 1] = py + tubeSpread * u
      pos[i * 3 + 2] = pz + tubeSpread * s * Math.sin(a)

      // Millennium / IllustrisTNG palette: deep indigo-violet dark-matter filaments -> warm gold supercluster knots
      if (knotProximity > 0.35) {
        const k = (knotProximity - 0.35) / 0.65
        col[i * 3] = 0.68 + k * 0.32
        col[i * 3 + 1] = 0.66 + k * 0.26
        col[i * 3 + 2] = 1.0 - k * 0.26
      } else {
        col[i * 3] = 0.44 + knotProximity * 0.5
        col[i * 3 + 1] = 0.48 + knotProximity * 0.4
        col[i * 3 + 2] = 0.98
      }
      meta[i * 3] = 0.42 + knotProximity * 0.52
      meta[i * 3 + 1] = 0.5
      meta[i * 3 + 2] = 0.38 + knotProximity * 0.52
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3))
    const { mat, uFade, uScale } = makeStarCloudMaterial(this.uTime, pixelRatio, 0.003)
    const pts = new THREE.Points(geo, mat)
    pts.frustumCulled = false
    group.add(pts)

    const webSegs: THREE.Vector3[] = []
    for (const [a, mid, b] of edges) {
      webSegs.push(a, mid, mid, b)
    }
    const webLineMat = new THREE.LineBasicMaterial({
      color: 0x818cf8,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    })
    group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(webSegs), webLineMat))

    const hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(88, 18, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    )
    hitMesh.name = 'Jaring Kosmik'
    group.add(hitMesh)

    return {
      group,
      centerZ: 5.65,
      inStart: 4.82,
      inEnd: 5.35,
      outStart: 6.18,
      outEnd: 6.72,
      fadeUniforms: [uFade],
      scaleUniforms: [uScale],
      lineMats: [{ mat: webLineMat, baseOp: 0.13 }],
      hitMesh,
    }
  }

  // ====================================================================
  // OCTAVE 6 (z = 6.50): OBSERVABLE UNIVERSE & ESA PLANCK CMB SHELL (~93B ly)
  // Causal Particle Horizon Sphere (r = 46.5B ly around Earth at (0,0,0))!
  // ====================================================================
  private buildObservableUniverseLayer(pixelRatio: number): OctaveLayer {
    const group = new THREE.Group()

    // 1) Interior homogeneous isotropic cosmic-foam galaxies (~2 trillion galaxies represented inside r < 70)
    const foamN = 12000
    const pos = new Float32Array(foamN * 3)
    const col = new Float32Array(foamN * 3)
    const meta = new Float32Array(foamN * 3)
    for (let i = 0; i < foamN; i++) {
      const u = Math.random() * 2 - 1
      const th = Math.random() * Math.PI * 2
      const s = Math.sqrt(1 - u * u)
      const r = Math.cbrt(Math.random()) * 68
      // Subtle cellular void modulation
      const cell = Math.abs(Math.sin(r * 0.22 + th * 3) * Math.cos(u * 9))
      const rad = r * (0.92 + cell * 0.08)
      pos[i * 3] = rad * s * Math.cos(th)
      pos[i * 3 + 1] = rad * u
      pos[i * 3 + 2] = rad * s * Math.sin(th)

      const redshift = rad / 68 // outer early galaxies shifted toward warm amber-red!
      col[i * 3] = 0.56 + redshift * 0.42
      col[i * 3 + 1] = 0.72 - redshift * 0.24
      col[i * 3 + 2] = 1.0 - redshift * 0.55
      meta[i * 3] = 0.36
      meta[i * 3 + 1] = redshift
      meta[i * 3 + 2] = 0.34 * (1 - redshift * 0.35)
    }
    const foamGeo = new THREE.BufferGeometry()
    foamGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    foamGeo.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    foamGeo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3))
    const { mat: foamMat, uFade: uFoamFade, uScale } = makeStarCloudMaterial(
      this.uTime,
      pixelRatio,
      0.002
    )
    const foamPts = new THREE.Points(foamGeo, foamMat)
    foamPts.frustumCulled = false
    group.add(foamPts)

    // 2) Authentic 3D ESA Planck Cosmic Microwave Background (CMB) Last-Scattering Shell (r = 74)
    const uCmbFade = { value: 0 }
    const cmbMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: this.uTime, uFade: uCmbFade },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          vDir = normalize(position);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        ${SIMPLEX_GLSL}
        uniform float uTime;
        uniform float uFade;
        varying vec3 vDir;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          // Multi-scale acoustic peak anisotropies (ΔT/T ~ 10^-5 mapped to Planck thermal palette)
          float n1 = snoise(vDir * 4.5);
          float n2 = snoise(vDir * 11.0 + vec3(2.3)) * 0.55;
          float n3 = snoise(vDir * 24.0 - vec3(4.1)) * 0.28;
          float temp = clamp(0.5 + (n1 + n2 + n3) * 0.36, 0.0, 1.0);

          vec3 coldDeep = vec3(0.06, 0.24, 0.72);
          vec3 coolCyan = vec3(0.24, 0.76, 0.96);
          vec3 warmGold = vec3(0.98, 0.78, 0.36);
          vec3 hotAmber = vec3(0.92, 0.38, 0.16);

          vec3 cmb = mix(coldDeep, coolCyan, smoothstep(0.0, 0.46, temp));
          cmb = mix(cmb, warmGold, smoothstep(0.44, 0.74, temp));
          cmb = mix(cmb, hotAmber, smoothstep(0.72, 1.0, temp));

          float ndv = abs(dot(normalize(vN), normalize(vV)));
          float rim = pow(1.0 - clamp(ndv, 0.0, 1.0), 1.85);
          // Semi-translucent interior + luminous Planck horizon limb so Cosmic Web inside stays visible!
          float alpha = (0.14 + rim * 0.62) * uFade;
          gl_FragColor = vec4(cmb * (0.65 + rim * 0.75), alpha);
        }
      `,
    })
    const cmbSphere = new THREE.Mesh(new THREE.SphereGeometry(74, 64, 48), cmbMat)
    group.add(cmbSphere)

    // Thin Cosmological Horizon Equatorial & Meridian Rings (93.0 Billion Light-Years)
    const ringPts: THREE.Vector3[] = []
    for (let i = 0; i < 128; i++) {
      const a0 = (i / 128) * Math.PI * 2
      const a1 = ((i + 1) / 128) * Math.PI * 2
      ringPts.push(
        new THREE.Vector3(Math.cos(a0) * 74.6, 0, Math.sin(a0) * 74.6),
        new THREE.Vector3(Math.cos(a1) * 74.6, 0, Math.sin(a1) * 74.6)
      )
      ringPts.push(
        new THREE.Vector3(Math.cos(a0) * 74.6, Math.sin(a0) * 74.6, 0),
        new THREE.Vector3(Math.cos(a1) * 74.6, Math.sin(a1) * 74.6, 0)
      )
    }
    const horizonRingMat = new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    })
    group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ringPts), horizonRingMat))

    const hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(75, 20, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    )
    hitMesh.name = 'Alam Semesta Teramati'
    group.add(hitMesh)

    return {
      group,
      centerZ: 6.5,
      inStart: 5.72,
      inEnd: 6.25,
      outStart: 9.0,
      outEnd: 10.0,
      fadeUniforms: [uFoamFade, uCmbFade],
      scaleUniforms: [uScale],
      lineMats: [{ mat: horizonRingMat, baseOp: 0.24 }],
      hitMesh,
    }
  }

  /** Returns active macro-scale hit mesh for raycasting at the current zoomLevel. */
  public getActiveMacroHitMeshes(zoomLevel: number): THREE.Mesh[] {
    if (zoomLevel < 1.15) return []
    let best: OctaveLayer | null = null
    let bestDist = Infinity
    for (const l of this.layers) {
      if (!l.group.visible) continue
      const d = Math.abs(zoomLevel - l.centerZ)
      if (d < bestDist) {
        bestDist = d
        best = l
      }
    }
    return best ? [best.hitMesh] : []
  }

  public update(delta: number, zoomLevel: number, cameraDistance: number, camera: THREE.Camera) {
    this.uTime.value += delta
    this.solarKuiperGroup.rotation.y += delta * 0.008

    // Heliopause shell visible around the outer Kuiper Belt -> Oort transition (z = 0.65..1.85)
    const helioIn = THREE.MathUtils.smoothstep(cameraDistance, 86, 136)
    const helioOut = 1 - THREE.MathUtils.smoothstep(zoomLevel, 1.35, 1.95)
    const hFade = helioIn * helioOut
    this.uHelioFade.value = hFade
    this.heliopauseMesh.visible = hFade > 0.01

    // Update Powers-of-Ten octave scale & visibility (only 1-2 active octaves render per frame!)
    for (const l of this.layers) {
      const fadeIn = THREE.MathUtils.smoothstep(zoomLevel, l.inStart, l.inEnd)
      const fadeOut = 1 - THREE.MathUtils.smoothstep(zoomLevel, l.outStart, l.outEnd)
      const alpha = fadeIn * fadeOut

      if (alpha <= 0.008) {
        l.group.visible = false
        continue
      }

      l.group.visible = true
      const sc = Math.pow(0.18, zoomLevel - l.centerZ)
      l.group.scale.setScalar(sc)

      for (const u of l.fadeUniforms) u.value = alpha
      for (const u of l.scaleUniforms) u.value = sc
      for (const lm of l.lineMats) lm.mat.opacity = lm.baseOp * alpha
    }

    // Pulsing "Posisi Kita" Origin Beacon at (0, 0, 0) for all macro scales (z > 1.1)
    const beaconFade = THREE.MathUtils.smoothstep(zoomLevel, 1.08, 1.45)
    this.uOriginBeaconFade.value = beaconFade
    this.originBeaconMesh.visible = beaconFade > 0.02
    if (this.originBeaconMesh.visible) {
      this.originBeaconMesh.quaternion.copy(camera.quaternion)
    }
  }
}
