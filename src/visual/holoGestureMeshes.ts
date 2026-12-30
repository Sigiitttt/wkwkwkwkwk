import * as THREE from 'three'

export type HoloGestureKey =
  | 'IDLE'
  | 'WAVE'
  | 'ECLIPSE'
  | 'HEART'
  | 'SILK'
  | 'VORTEX'
  | 'ISLAND'
  | 'EARTH'
  | 'DUAL'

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

function hash2(x: number, z: number): number {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123
  return n - Math.floor(n)
}

function noise2(x: number, z: number): number {
  const ix = Math.floor(x), iz = Math.floor(z)
  const fx = x - ix, fz = z - iz
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz)
  const a = hash2(ix, iz), b = hash2(ix + 1, iz)
  const c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1)
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz
}

export function ridgedFbm2(x: number, z: number): number {
  let sum = 0
  let amp = 0.56
  let freq = 1.0
  for (let i = 0; i < 4; i++) {
    const n = noise2(x * freq + i * 3.1, z * freq - i * 2.4)
    const r = 1.0 - Math.abs(n * 2.0 - 1.0)
    sum += r * r * amp
    freq *= 2.06
    amp *= 0.48
  }
  return sum
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-6, edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

// ============================================================================
// Pure Sculpted Glacial Arctic Iceberg Geometry Math (5 Jari — Open Air)
// Clean alpine ridge crest above + deep translucent sapphire iceberg keel below.
// Zero boxes, zero text labels, zero cartoon cones, zero neon clutter.
// ============================================================================
export const ISLAND_HALF_W = 1.56
export const ISLAND_HALF_D = 1.12
export const ISLAND_TILT_X = 0.16
export const ISLAND_SWAY_FREQ = 0.30
export const ISLAND_SWAY_AMP = 0.44

export function holoIslandMask(x: number, z: number): number {
  const nx = x / ISLAND_HALF_W
  const nz = z / ISLAND_HALF_D
  const ang = Math.atan2(nz, nx)
  const coastWarp =
    0.84 +
    0.14 * Math.sin(ang * 2.0 + 0.4) +
    0.09 * Math.cos(ang * 3.0 - 0.5) +
    0.06 * Math.sin(ang * 5.0 + 0.9)
  const dist = Math.sqrt(nx * nx + nz * nz) / coastWarp
  return Math.max(0, Math.min(1, 1.0 - Math.pow(dist, 2.55)))
}

export function holoIslandTopHeight(x: number, z: number): number {
  const mask = holoIslandMask(x, z)
  if (mask <= 0.02) return 0

  // Hero central crystalline glacier summit
  const dMain = Math.sqrt(((x - 0.02) * 1.10) ** 2 + ((z + 0.06) * 1.45) ** 2)
  const mainPeak = Math.pow(Math.max(0, 1.0 - dMain * 0.88), 1.42) * 1.38

  // Dramatic left shoulder ridge
  const dLeft = Math.sqrt(((x + 0.64) * 1.28) ** 2 + ((z - 0.08) * 1.55) ** 2)
  const leftPeak = Math.pow(Math.max(0, 1.0 - dLeft * 0.98), 1.52) * 0.92

  // Right glacier flank peak
  const dRight = Math.sqrt(((x - 0.58) * 1.32) ** 2 + ((z + 0.14) * 1.52) ** 2)
  const rightPeak = Math.pow(Math.max(0, 1.0 - dRight * 1.02), 1.48) * 0.86

  // Sculpted sharp ice ridges & crevasses
  const ridges = ridgedFbm2(x * 2.05 + 1.4, z * 2.05 - 0.9) * 0.46
  const detail = ridgedFbm2(x * 4.4 - 2.1, z * 4.4 + 1.8) * 0.11

  const h = (Math.max(mainPeak, leftPeak * 0.95, rightPeak * 0.94) + ridges * 0.68 + detail) * Math.pow(mask, 0.46)
  return Math.max(0, h * smoothstep(0.02, 0.11, mask))
}

export function holoIslandRootDepth(x: number, z: number): number {
  const mask = holoIslandMask(x, z)
  if (mask <= 0.03) return 0

  // Deep dramatic inverted translucent sapphire crystal iceberg keel
  const dMain = Math.sqrt(((x + 0.04) * 1.08) ** 2 + ((z + 0.04) * 1.42) ** 2)
  const mainKeel = Math.pow(Math.max(0, 1.0 - dMain * 0.86), 1.26) * 1.36

  const dL = Math.sqrt(((x + 0.58) * 1.38) ** 2 + ((z - 0.06) * 1.60) ** 2)
  const spurL = Math.pow(Math.max(0, 1.0 - dL * 1.02), 1.45) * 0.72

  const dR = Math.sqrt(((x - 0.52) * 1.36) ** 2 + ((z + 0.08) * 1.58) ** 2)
  const spurR = Math.pow(Math.max(0, 1.0 - dR * 1.02), 1.45) * 0.78

  const facets = ridgedFbm2(x * 2.25 - 1.9, z * 2.25 + 2.3) * 0.40
  const raw = (Math.max(mainKeel, spurL, spurR) + facets * 0.56) * Math.pow(mask, 0.50)
  return Math.max(0, raw * smoothstep(0.03, 0.13, mask))
}

// ============================================================================
// Smooth Watertight 3D Sculpted Liquid-Glass Heart Geometry (2 Jari)
// True pillowy rounded Venetian-glass / Tiffany sculpture — zero flat extrusion!
// ============================================================================
export const HEART_CENTER_Y = 0.88

export function createSculptedHeartGeometry(rings = 48, segs = 80, scale = 0.86): THREE.BufferGeometry {
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  const cy0 = 0.08 // strictly inside the star-shaped heart kernel

  for (let ir = 0; ir <= rings; ir++) {
    const v = ir / rings // 0 = front pole (+Z), 0.5 = equator rim (Z=0), 1 = back pole (-Z)
    const alpha = v * Math.PI
    const s = Math.sin(alpha) // 0 -> 1 -> 0
    const cosA = Math.cos(alpha)
    const zSign = cosA >= 0 ? 1 : -1
    const zDome = zSign * Math.pow(Math.abs(cosA), 0.78)

    for (let it = 0; it <= segs; it++) {
      const u = it / segs
      const t = u * Math.PI * 2
      const sinT = Math.sin(t)
      const cx = (16 * sinT * sinT * sinT) / 17.5
      const cy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.2) / 17.5

      const x = cx * s * scale
      const y = (cy0 + (cy - cy0) * s) * scale
      // Gently taper thickness toward bottom tip & cleft so the glass contour feels organic & tactile
      const tipPinch = 0.72 + 0.28 * smoothstep(-0.85, 0.35, cy)
      const cleftSoft = 1.0 - 0.14 * Math.exp(-cx * cx * 14.0) * smoothstep(0.0, 0.45, cy)
      const z = zDome * 0.40 * tipPinch * cleftSoft * scale

      positions.push(x, y, z)
      uvs.push(u, v)
    }
  }

  const stride = segs + 1
  for (let ir = 0; ir < rings; ir++) {
    for (let it = 0; it < segs; it++) {
      const a = ir * stride + it
      const b = (ir + 1) * stride + it
      const c = (ir + 1) * stride + (it + 1)
      const d = ir * stride + (it + 1)
      // Outward-facing winding verified via (d - a) x (b - a) = +Z on front hemisphere
      indices.push(a, d, b)
      indices.push(d, c, b)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// ============================================================================
// Shared Studio Softbox Reflection Helper (Matches Landing Quicksilver & Studio!)
// ============================================================================
const STUDIO_CHROME_UTILS = /* glsl */ `
vec3 sampleStudioDome(vec3 R, float shift) {
  float key1 = pow(smoothstep(0.42, 0.96, dot(R, normalize(vec3(0.62, 0.68, 0.50)))), 3.4);
  float rimL = pow(smoothstep(0.28, 0.94, dot(R, normalize(vec3(-0.88, 0.32, 0.34)))), 2.8);
  float rimT = pow(smoothstep(0.55, 0.98, R.y), 3.4);
  float fill = smoothstep(-0.38, 0.16, R.y) * smoothstep(0.62, 0.16, R.y);
  vec3 env = vec3(0.010, 0.012, 0.036);
  env += mix(vec3(0.08, 0.20, 0.72), vec3(0.42, 0.18, 0.78), shift) * fill * 0.68;
  env += vec3(0.46, 0.36, 1.00) * rimL * 0.95;
  env += vec3(0.92, 0.96, 1.00) * key1 * 1.55;
  env += vec3(0.52, 0.88, 1.00) * rimT * 0.72;
  return env;
}
`

export interface GestureMeshRig {
  group: THREE.Group
  assemble: number
  uAssemble: { value: number }
  uOpacity: { value: number }
  coreMaterials: THREE.Material[]
  update?: (t: number) => void
}

/**
 * Gallery-Grade 3D Sculptural Cores for Aurora AR.
 * Built in the exact studio aesthetic of HoloLandingEngine:
 *  - Pure sculptural shaders with deep obsidian contrast & real studio lighting
 *  - Zero cheap primitives (no boxes, torus rings, laser cones, wireframes, or text sprites)
 *  - Dynamic depthWrite gating so particles explode freely during shatter and occlude realistically once formed
 */
export class HoloGestureMeshes {
  public root: THREE.Group
  public rigs: Partial<Record<HoloGestureKey, GestureMeshRig>> = {}

  private uTime = { value: 0 }
  private uTintMode = { value: 0 }

  constructor() {
    this.root = new THREE.Group()
    this.rigs.WAVE = this.buildWaveRig()
    this.rigs.ECLIPSE = this.buildEclipseRig()
    this.rigs.HEART = this.buildHeartRig()
    this.rigs.SILK = this.buildSilkRig()
    this.rigs.VORTEX = this.buildVortexRig()
    this.rigs.ISLAND = this.buildIslandRig()
    this.rigs.EARTH = this.buildEarthRig()
    this.rigs.DUAL = this.buildDualRig()

    for (const k of Object.keys(this.rigs) as HoloGestureKey[]) {
      const rig = this.rigs[k]!
      rig.group.visible = false
      this.root.add(rig.group)
    }
  }

  // ============================================================================
  // 0 JARI: WAVE — Exact Locked Landing Page AURORA Midnight Plasma Core
  // ============================================================================
  private buildWaveRig(): GestureMeshRig {
    const group = new THREE.Group()
    const uAssemble = { value: 0 }
    const uOpacity = { value: 0 }

    const coreMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: { uTime: this.uTime, uAssemble, uOpacity },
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
        uniform float uAssemble;
        uniform float uOpacity;
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vP;
        void main() {
          float ndv = clamp(dot(vN, vV), 0.0, 1.0);
          float rim = pow(1.0 - ndv, 2.45);
          float f1 = snoise(vP * 2.4 + vec3(uTime * 0.24, -uTime * 0.18, uTime * 0.14));
          float f2 = snoise(vP * 4.6 - vec3(uTime * 0.18, uTime * 0.26, 0.0));
          float vein = smoothstep(0.08, 0.86, f1 * 0.65 + f2 * 0.35);

          vec3 base = vec3(0.008, 0.012, 0.036);
          vec3 plasma = mix(vec3(0.18, 0.44, 1.0), vec3(0.86, 0.38, 0.86), smoothstep(-0.3, 0.6, f2));
          vec3 col = base + plasma * vein * (0.20 + rim * 0.78);
          col += vec3(0.32, 0.90, 1.0) * pow(rim, 1.9) * 0.68;

          float reveal = smoothstep(0.0, 1.0, uAssemble);
          gl_FragColor = vec4(col, mix(0.72, 0.30, rim) * reveal * uOpacity);
        }
      `,
    })
    const coreMesh = new THREE.Mesh(new THREE.SphereGeometry(0.92, 52, 52), coreMat)
    coreMesh.renderOrder = 1
    group.add(coreMesh)

    return { group, assemble: 0, uAssemble, uOpacity, coreMaterials: [coreMat] }
  }

  // ============================================================================
  // 1 JARI: ECLIPSE — Exact Landing Page ODYSSEY Interstellar Singularity
  //         Pure velvet-black event horizon + razor champagne-gold Einstein ring
  //         (Zero laser cones, zero flat neon rings, zero arcade clutter!)
  // ============================================================================
  private buildEclipseRig(): GestureMeshRig {
    const outer = new THREE.Group()
    const rig = new THREE.Group()
    rig.rotation.set(0.32, 0, -0.18)
    outer.add(rig)

    const uAssemble = { value: 0 }
    const uOpacity = { value: 0 }

    const bhMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: { uTime: this.uTime, uAssemble, uOpacity },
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
        uniform float uAssemble;
        uniform float uOpacity;
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vP;
        void main() {
          float ndv = clamp(dot(vN, vV), 0.0, 1.0);
          float photonRing = pow(1.0 - ndv, 5.8);
          float shimmer = 0.80 + 0.20 * snoise(vP * 5.2 + vec3(uTime * 0.42, -uTime * 0.30, 0.0));
          vec3 voidCore = vec3(0.006, 0.006, 0.012);
          vec3 goldFire = mix(vec3(0.96, 0.56, 0.16), vec3(1.0, 0.94, 0.78), pow(photonRing, 1.5));
          vec3 col = voidCore + goldFire * photonRing * shimmer * 1.55;
          float reveal = smoothstep(0.0, 1.0, uAssemble);
          gl_FragColor = vec4(col, clamp(0.96 * reveal * uOpacity, 0.0, 1.0));
        }
      `,
    })
    const bhMesh = new THREE.Mesh(new THREE.SphereGeometry(0.62, 64, 64), bhMat)
    bhMesh.renderOrder = 1
    rig.add(bhMesh)

    // Whisper-soft outer golden gravitational halo around the photon limb
    const haloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uAssemble, uOpacity },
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
        uniform float uAssemble;
        uniform float uOpacity;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          float g = pow(clamp(dot(-vN, vV), 0.0, 1.0), 4.2);
          vec3 col = mix(vec3(0.92, 0.54, 0.22), vec3(1.0, 0.92, 0.74), g);
          gl_FragColor = vec4(col, g * 0.48 * uAssemble * uOpacity);
        }
      `,
    })
    const haloMesh = new THREE.Mesh(new THREE.SphereGeometry(0.84, 48, 48), haloMat)
    haloMesh.renderOrder = 2
    rig.add(haloMesh)

    return {
      group: outer,
      assemble: 0,
      uAssemble,
      uOpacity,
      coreMaterials: [bhMat],
      update: (t) => {
        rig.rotation.z = -0.18 + Math.sin(t * 0.24) * 0.04
      },
    }
  }

  // ============================================================================
  // 2 JARI: HEART — Sculpted Liquid Obsidian-Garnet Glass Heart (Zero Clipart!)
  //         Smooth 3D pillowy Venetian glass silhouette with studio softbox highlights
  //         (Zero wireframes, zero disco equalizer bars, zero flat rings!)
  // ============================================================================
  private buildHeartRig(): GestureMeshRig {
    const group = new THREE.Group()
    const holder = new THREE.Group()
    holder.position.set(0, HEART_CENTER_Y, 0)
    group.add(holder)

    const uAssemble = { value: 0 }
    const uOpacity = { value: 0 }

    const heartGeo = createSculptedHeartGeometry(48, 80, 0.84)
    const heartMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: { uTime: this.uTime, uAssemble, uOpacity },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vLocal;
        void main() {
          // Subtle living silk breath along the glass contour
          float ripple = sin(position.y * 5.2 - uTime * 1.6) * 0.012;
          vec3 p = position + normal * ripple;
          vLocal = p;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uAssemble;
        uniform float uOpacity;
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vLocal;

        void main() {
          vec3 N = normalize(vN);
          vec3 V = normalize(vV);
          float ndv = clamp(dot(N, V), 0.0, 1.0);
          float fres = pow(1.0 - ndv, 2.35);
          vec3 R = reflect(-V, N);

          // Studio softbox specular lighting (sleek dark burgundy glass + pearl-rose sheen)
          vec3 L1 = normalize(vec3(0.65, 0.72, 0.62));
          vec3 L2 = normalize(vec3(-0.78, 0.24, 0.56));
          vec3 L3 = normalize(vec3(0.10, -0.82, 0.52));

          float d1 = max(dot(N, L1), 0.0);
          float d2 = max(dot(N, L2), 0.0);
          float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 72.0);
          float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 38.0);
          float envBand = pow(smoothstep(0.35, 0.96, dot(R, normalize(vec3(0.5, 0.75, 0.45)))), 3.6);

          vec3 obsidianWine = vec3(0.032, 0.008, 0.024);
          vec3 velvetRose   = vec3(0.46, 0.06, 0.20);
          vec3 warmRose     = vec3(0.95, 0.34, 0.52);
          vec3 champagne    = vec3(1.00, 0.86, 0.78);

          vec3 col = obsidianWine + velvetRose * (d1 * 0.65 + d2 * 0.28);
          col += mix(warmRose, champagne, 0.38 + 0.28 * sin(uTime * 0.8 + vLocal.y * 2.5)) * fres * 1.18;
          col += champagne * (spec1 * 1.35 + envBand * 0.55);
          col += vec3(0.98, 0.62, 0.78) * spec2 * 0.48;

          // Subtle filmic compression so highlights read like polished glass, never neon plastic
          col = col / (1.0 + col * 0.24);

          float reveal = smoothstep(0.0, 1.0, uAssemble);
          gl_FragColor = vec4(col, mix(0.92, 0.98, fres) * reveal * uOpacity);
        }
      `,
    })
    const heartMesh = new THREE.Mesh(heartGeo, heartMat)
    heartMesh.renderOrder = 1
    holder.add(heartMesh)

    return {
      group,
      assemble: 0,
      uAssemble,
      uOpacity,
      coreMaterials: [heartMat],
      update: (t) => {
        const hb = Math.pow(0.5 + 0.5 * Math.sin(t * 4.2), 6)
        holder.scale.setScalar(1 + hb * 0.075)
        holder.rotation.y = Math.sin(t * 0.75) * 0.32
        holder.rotation.x = Math.cos(t * 0.52) * 0.07
      },
    }
  }

  // ============================================================================
  // 3 JARI: SILK — Opticore / Allera Sculpted Liquid-Chrome Iridescent Knot
  //         Exact studio aesthetic from Landing STUDIO & Quicksilver references!
  //         (Zero clipart rainbow, zero prism cone, zero white laser stick!)
  // ============================================================================
  private buildSilkRig(): GestureMeshRig {
    const group = new THREE.Group()
    const uAssemble = { value: 0 }
    const uOpacity = { value: 0 }

    const knotGeo = new THREE.TorusKnotGeometry(0.84, 0.21, 240, 48, 2, 3)
    const knotMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: { uTime: this.uTime, uAssemble, uOpacity },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vN;
        varying vec3 vV;
        varying vec2 vUv;
        varying vec3 vPos;
        void main() {
          float w = sin(uv.x * 18.849 - uTime * 1.35) * 0.042 + cos(uv.y * 6.283 + uTime * 0.85) * 0.018;
          vec3 p = position + normal * w;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          vUv = uv;
          vPos = p;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        ${STUDIO_CHROME_UTILS}
        uniform float uTime;
        uniform float uAssemble;
        uniform float uOpacity;
        varying vec3 vN;
        varying vec3 vV;
        varying vec2 vUv;
        varying vec3 vPos;

        void main() {
          vec3 N = normalize(vN);
          vec3 V = normalize(vV);
          float ndv = clamp(dot(N, V), 0.0, 1.0);
          float fres = pow(1.0 - ndv, 2.15);
          vec3 R = reflect(-V, N);

          float shift = 0.5 + 0.5 * sin(vUv.x * 12.566 + vPos.y * 2.2 - uTime * 0.65);
          vec3 studio = sampleStudioDome(R, shift);

          // True thin-film chrome interference (cobalt -> orchid-violet -> pearl-gold)
          float phase = fres * 1.35 + R.y * 0.52 + shift * 0.28;
          vec3 irid = 0.50 + 0.50 * cos(6.28318 * (vec3(0.02, 0.26, 0.58) + phase));
          vec3 tintedIrid = irid * vec3(0.84, 0.72, 1.12);

          vec3 col = mix(studio, studio * 0.48 + tintedIrid * 0.78, clamp(fres * 0.72 + 0.16, 0.0, 0.82));
          col += vec3(0.96, 0.92, 1.0) * pow(fres, 3.2) * 0.52;
          col = col / (1.0 + col * 0.22);

          float reveal = smoothstep(0.0, 1.0, uAssemble);
          gl_FragColor = vec4(col, mix(0.94, 1.0, fres) * reveal * uOpacity);
        }
      `,
    })
    const knotMesh = new THREE.Mesh(knotGeo, knotMat)
    knotMesh.renderOrder = 1
    group.add(knotMesh)

    return {
      group,
      assemble: 0,
      uAssemble,
      uOpacity,
      coreMaterials: [knotMat],
      update: (t) => {
        knotMesh.rotation.y = t * 0.22
        knotMesh.rotation.x = Math.sin(t * 0.28) * 0.22
      },
    }
  }

  // ============================================================================
  // 4 JARI: VORTEX — Pure Deep-Space Spiral Galaxy Core (JWST / Hubble Aesthetic)
  //         Whisper-soft incandescent galactic core + dark-lane nebula haze;
  //         30,000 micro-stars do the visual storytelling! (Zero plastic torus rings!)
  // ============================================================================
  private buildVortexRig(): GestureMeshRig {
    const outer = new THREE.Group()
    const tiltGroup = new THREE.Group()
    tiltGroup.rotation.set(0.60, 0, -0.18)
    outer.add(tiltGroup)

    const uAssemble = { value: 0 }
    const uOpacity = { value: 0 }

    // 1) Soft incandescent warm-ivory galactic bulge (pure smooth exponential falloff)
    const bulgeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uAssemble, uOpacity },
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
        uniform float uAssemble;
        uniform float uOpacity;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          float g = pow(clamp(dot(vN, vV), 0.0, 1.0), 2.8);
          vec3 col = mix(vec3(0.55, 0.72, 1.0), vec3(1.0, 0.94, 0.80), pow(g, 0.65));
          gl_FragColor = vec4(col, g * 0.78 * uAssemble * uOpacity);
        }
      `,
    })
    const bulge = new THREE.Mesh(new THREE.SphereGeometry(0.46, 36, 36), bulgeMat)
    bulge.scale.set(1.18, 0.62, 1.18)
    bulge.renderOrder = 2
    tiltGroup.add(bulge)

    // 2) Ultra-subtle dusty star-cloud glow sheet beneath the 30,000 crisp stars
    const hazeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: this.uTime, uAssemble, uOpacity },
      vertexShader: /* glsl */ `
        varying vec3 vP;
        void main() {
          vP = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        ${SIMPLEX_NOISE_GLSL}
        uniform float uTime;
        uniform float uAssemble;
        uniform float uOpacity;
        varying vec3 vP;
        void main() {
          float r = length(vP.xy) / 1.85;
          if (r > 1.0) discard;
          float ang = atan(vP.y, vP.x);
          float rotAng = ang - uTime * 0.16 + r * 4.6;
          // 2 primary spiral arms + subtle dust lane modulation
          float arm = pow(0.5 + 0.5 * cos(rotAng * 2.0), 3.2);
          float dust = 0.55 + 0.45 * snoise(vec3(cos(rotAng) * 2.4, sin(rotAng) * 2.4, r * 4.0));
          float core = exp(-r * 6.2);
          vec3 col = mix(vec3(1.0, 0.90, 0.72), vec3(0.36, 0.62, 0.98), smoothstep(0.06, 0.58, r));
          col = mix(col, vec3(0.22, 0.34, 0.72), smoothstep(0.55, 0.98, r));
          float mask = smoothstep(1.0, 0.25, r);
          float a = (core * 0.45 + arm * dust * 0.22) * mask * uAssemble * uOpacity;
          gl_FragColor = vec4(col, a);
        }
      `,
    })
    const hazeDisc = new THREE.Mesh(new THREE.CircleGeometry(1.85, 84), hazeMat)
    hazeDisc.rotation.x = Math.PI / 2
    hazeDisc.renderOrder = 2
    tiltGroup.add(hazeDisc)

    return { group: outer, assemble: 0, uAssemble, uOpacity, coreMaterials: [] }
  }

  // ============================================================================
  // 5 JARI: ISLAND — Pure Floating Glacial Arctic Iceberg (Direct Ref #2!)
  //         Chiseled frost-crested mountain peak + deep translucent sapphire keel
  //         + calm mirror-water ripple ring fading seamlessly to air.
  //         Zero boxes, zero labels, zero compass text, zero cartoon mini-cones!
  // ============================================================================
  private buildIslandRig(): GestureMeshRig {
    const outer = new THREE.Group()
    const turntable = new THREE.Group()
    outer.rotation.x = ISLAND_TILT_X
    outer.add(turntable)

    const uAssemble = { value: 0 }
    const uOpacity = { value: 0 }

    const makeGlacierMat = (isUnder: boolean) =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: true,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: this.uTime,
          uAssemble,
          uOpacity,
          uTintMode: this.uTintMode,
          uIsUnder: { value: isUnder ? 1.0 : 0.0 },
        },
        vertexShader: /* glsl */ `
          varying vec3 vLocalPos;
          varying vec3 vWorldNormal;
          varying vec3 vNormalV;
          varying vec3 vViewDir;
          void main() {
            vLocalPos = position;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vWorldNormal = normalize(normal);
            vNormalV = normalize(normalMatrix * normal);
            vViewDir = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uAssemble;
          uniform float uOpacity;
          uniform float uTintMode;
          uniform float uIsUnder;

          varying vec3 vLocalPos;
          varying vec3 vWorldNormal;
          varying vec3 vNormalV;
          varying vec3 vViewDir;

          void main() {
            if (uIsUnder < 0.5 && vLocalPos.y < 0.010) discard;
            if (uIsUnder > 0.5 && vLocalPos.y > -0.010) discard;

            vec3 N = normalize(vWorldNormal);
            if (uIsUnder > 0.5 && N.y > 0.0) N = -N;

            // Crisp museum top-left gallery spotlight + cool cyan subsurface bounce
            vec3 keyDir = normalize(vec3(-0.48, 0.82, 0.44));
            vec3 rimDir = normalize(vec3(0.76, 0.30, -0.45));
            float keyDiff = max(dot(N, keyDir), 0.0);
            float rimDiff = max(dot(N, rimDir), 0.0);
            float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
            float fresnel = pow(1.0 - clamp(ndv, 0.0, 1.0), 2.45);
            float spec = pow(max(dot(normalize(vNormalV), normalize(normalize(vViewDir) + keyDir)), 0.0), 28.0);

            // Whisper-fine architectural contour sheen (barely-there glass elevation ribs)
            float rib = (1.0 - smoothstep(0.0, 0.045, abs(fract(vLocalPos.y * 12.0) - 0.5))) * 0.14;

            vec3 col;
            if (uIsUnder > 0.5) {
              // Deep refractive underwater sapphire crystal keel (Ref #2!)
              float depthN = clamp(-vLocalPos.y / 1.36, 0.0, 1.0);
              vec3 abyss = vec3(0.012, 0.045, 0.125);
              vec3 glacierDeep = vec3(0.06, 0.30, 0.62);
              vec3 cyanEdge = vec3(0.42, 0.88, 1.00);
              col = mix(glacierDeep, abyss, depthN * 0.62) * (0.42 + keyDiff * 0.88);
              // Luminous crystalline edge refraction near tip & ridges
              col += cyanEdge * (fresnel * 0.72 + rimDiff * 0.28 + pow(depthN, 2.2) * 0.22 + rib);
            } else {
              // Pure sunlit arctic glacier massif with snow-white frost crests & cyan ice crevices!
              float hN = clamp(vLocalPos.y / 1.38, 0.0, 1.0);
              vec3 shadeIce = vec3(0.032, 0.14, 0.34);
              vec3 aquaIce  = vec3(0.18, 0.64, 0.88);
              vec3 frostSnow = vec3(0.84, 0.96, 1.00);

              vec3 base = mix(shadeIce, aquaIce, 0.22 + keyDiff * 0.78);
              // Subsurface icy glow near peaks and thin backlit facets
              float snow = smoothstep(0.32, 0.94, hN * 0.72 + keyDiff * 0.42);
              col = mix(base, frostSnow, snow * 0.82);
              col += vec3(0.56, 0.94, 1.0) * (fresnel * 0.46 + rimDiff * 0.22 + rib);
              col += vec3(0.95, 0.99, 1.0) * spec * 0.38;
            }

            // 2-hand subtle lighting atmosphere shift (Alpenglow Gold / Polar Dusk)
            if (uTintMode > 0.5 && uTintMode < 1.5) {
              col = mix(col, vec3(0.98, 0.74, 0.46) * (0.45 + keyDiff * 0.75), 0.36);
            } else if (uTintMode > 1.5) {
              col = mix(col, vec3(0.46, 0.42, 0.94) * (0.40 + fresnel * 0.75), 0.32);
            }

            col = col / (1.0 + col * 0.18);
            float reveal = smoothstep(0.0, 1.0, uAssemble);
            float alpha = (uIsUnder > 0.5 ? 0.74 : 0.92) * reveal * uOpacity;
            gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
          }
        `,
      })

    // 1) High-detail flat-faceted alpine glacier massif
    const rawTop = new THREE.PlaneGeometry(ISLAND_HALF_W * 2, ISLAND_HALF_D * 2, 84, 62)
    rawTop.rotateX(-Math.PI / 2)
    const tp = rawTop.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < tp.count; i++) {
      tp.setY(i, holoIslandTopHeight(tp.getX(i), tp.getZ(i)))
    }
    const topGeo = rawTop.toNonIndexed()
    rawTop.dispose()
    topGeo.computeVertexNormals()
    const topMat = makeGlacierMat(false)
    const topMesh = new THREE.Mesh(topGeo, topMat)
    topMesh.renderOrder = 1
    turntable.add(topMesh)

    // 2) High-detail inverted crystalline sapphire iceberg keel
    const rawBot = new THREE.PlaneGeometry(ISLAND_HALF_W * 2, ISLAND_HALF_D * 2, 68, 50)
    rawBot.rotateX(-Math.PI / 2)
    const bp = rawBot.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < bp.count; i++) {
      bp.setY(i, -holoIslandRootDepth(bp.getX(i), bp.getZ(i)))
    }
    const botGeo = rawBot.toNonIndexed()
    rawBot.dispose()
    botGeo.computeVertexNormals()
    const botMat = makeGlacierMat(true)
    const botMesh = new THREE.Mesh(botGeo, botMat)
    botMesh.renderOrder = 1
    turntable.add(botMesh)

    // 3) Minimal calm glass waterline surface fading seamlessly into air (NO compass, NO text!)
    const waterMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uTime: this.uTime, uAssemble, uOpacity },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uAssemble;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          // Delicate concentric glass water ripples radiating softly from the iceberg waterline
          float ripple = 0.5 + 0.5 * sin(r * 26.0 - uTime * 1.45);
          float shoreline = exp(-pow((r - 0.56) * 6.5, 2.0));
          float radialFade = smoothstep(1.0, 0.32, r) * smoothstep(0.18, 0.44, r);
          vec3 col = mix(vec3(0.08, 0.32, 0.56), vec3(0.68, 0.94, 1.0), shoreline * 0.72 + ripple * 0.25);
          float alpha = (radialFade * (0.14 + ripple * 0.14) + shoreline * 0.28) * uAssemble * uOpacity;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
    const waterDisc = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.6), waterMat)
    waterDisc.rotation.x = -Math.PI / 2
    waterDisc.position.set(0, 0.002, 0)
    waterDisc.renderOrder = 2
    turntable.add(waterDisc)

    return {
      group: outer,
      assemble: 0,
      uAssemble,
      uOpacity,
      coreMaterials: [topMat, botMat],
      update: (t) => {
        turntable.rotation.y = Math.sin(t * ISLAND_SWAY_FREQ) * ISLAND_SWAY_AMP
      },
    }
  }

  // ============================================================================
  // 5+5 JARI: EARTH — Exact Landing Page COSMOS Obsidian Sapphire Core & Halo
  // ============================================================================
  private buildEarthRig(): GestureMeshRig {
    const group = new THREE.Group()
    const uAssemble = { value: 0 }
    const uOpacity = { value: 0 }

    const earthMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: { uAssemble, uOpacity },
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
        uniform float uAssemble;
        uniform float uOpacity;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          float ndv = clamp(dot(vN, vV), 0.0, 1.0);
          float rim = pow(1.0 - ndv, 3.0);
          float inner = pow(1.0 - ndv, 1.6) * 0.26;
          vec3 col = vec3(0.010, 0.022, 0.052) + vec3(0.07, 0.24, 0.56) * inner + vec3(0.46, 0.88, 1.0) * rim * 1.12;
          float reveal = smoothstep(0.0, 1.0, uAssemble);
          gl_FragColor = vec4(col, mix(0.90, 0.98, rim) * reveal * uOpacity);
        }
      `,
    })
    const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(1.18, 60, 60), earthMat)
    earthMesh.renderOrder = 1
    group.add(earthMesh)

    const haloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uAssemble, uOpacity },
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
        uniform float uAssemble;
        uniform float uOpacity;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          float g = pow(clamp(dot(-vN, vV), 0.0, 1.0), 3.4);
          gl_FragColor = vec4(vec3(0.32, 0.78, 1.0), g * 0.62 * uAssemble * uOpacity);
        }
      `,
    })
    const haloMesh = new THREE.Mesh(new THREE.SphereGeometry(1.42, 44, 44), haloMat)
    haloMesh.renderOrder = 2
    group.add(haloMesh)

    return { group, assemble: 0, uAssemble, uOpacity, coreMaterials: [earthMat] }
  }

  // ============================================================================
  // 5+5 STRETCHED: DUAL — Twin Obsidian-Sapphire & Pearl-Violet Worlds
  // ============================================================================
  private buildDualRig(): GestureMeshRig {
    const group = new THREE.Group()
    const uAssemble = { value: 0 }
    const uOpacity = { value: 0 }
    const coreMaterials: THREE.Material[] = []

    const makeOrb = (cx: number, tint: THREE.Color) => {
      const m = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: true,
        uniforms: { uAssemble, uOpacity, uTint: { value: tint } },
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
          uniform float uAssemble;
          uniform float uOpacity;
          uniform vec3 uTint;
          varying vec3 vN;
          varying vec3 vV;
          void main() {
            float ndv = clamp(dot(vN, vV), 0.0, 1.0);
            float rim = pow(1.0 - ndv, 2.6);
            vec3 col = vec3(0.012, 0.018, 0.044) + uTint * (0.14 + rim * 1.08);
            float reveal = smoothstep(0.0, 1.0, uAssemble);
            gl_FragColor = vec4(col, mix(0.86, 0.98, rim) * reveal * uOpacity);
          }
        `,
      })
      coreMaterials.push(m)
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.68, 48, 48), m)
      mesh.position.set(cx, 0, 0)
      mesh.renderOrder = 1
      return mesh
    }

    group.add(makeOrb(-1.72, new THREE.Color(0.36, 0.86, 1.0)))
    group.add(makeOrb(1.72, new THREE.Color(0.76, 0.56, 1.0)))

    return { group, assemble: 0, uAssemble, uOpacity, coreMaterials }
  }

  public update(
    activeMode: HoloGestureKey,
    origin: THREE.Vector3,
    scale: number,
    morphProgress: number,
    masterOpacity: number,
    tintMode: number,
    t: number,
    dt: number
  ): void {
    this.uTime.value = t
    this.uTintMode.value = tintMode

    for (const k of Object.keys(this.rigs) as HoloGestureKey[]) {
      const rig = this.rigs[k]!
      const isTarget = k === activeMode
      const targetAssemble = isTarget
        ? THREE.MathUtils.smoothstep(morphProgress, 0.28, 0.92)
        : 0

      const rate = isTarget ? 9.0 : 14.0
      rig.assemble += (targetAssemble - rig.assemble) * Math.min(1, dt * rate)
      rig.uAssemble.value = rig.assemble
      rig.uOpacity.value = Math.min(1, rig.assemble * 1.15) * masterOpacity

      // Gate depthWrite so shattered particles fly unobstructed until the solid sculpture materializes
      const shouldWriteDepth = rig.assemble > 0.55 && masterOpacity > 0.35
      for (const m of rig.coreMaterials) {
        m.depthWrite = shouldWriteDepth
      }

      rig.group.visible = rig.assemble > 0.015 && masterOpacity > 0.02
      if (rig.group.visible) {
        if (isTarget) {
          rig.group.position.copy(origin)
          rig.group.scale.setScalar(scale)
        }
        rig.update?.(t)
      }
    }
  }

  public dispose(): void {
    this.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose()
        const mat = obj.material
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose())
        else mat.dispose()
      }
    })
  }
}
