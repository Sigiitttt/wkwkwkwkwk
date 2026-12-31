import * as THREE from 'three'
import { InteriorLayer, SolarLesson } from './solarLessons'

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

/**
 * Interactive 3D Planetary & Relativistic Interior Cutaway Rig.
 *  - 'sphere' mode: Carves out the upper-front (+X, +Y, +Z) 1/8 octant of the focused world,
 *    revealing 3 perpendicular concentric geological/astrophysical cross-section walls +
 *    a solid 3D protruding inner core sphere.
 *  - 'blackhole' mode: Renders concentric 3D relativistic boundary shells (Event Horizon R_s,
 *    Photon Sphere 1.5 R_s, and ISCO 3 R_s) around Sagittarius A*.
 */
export class PlanetCutaway {
  public readonly group = new THREE.Group()

  private sphereRig = new THREE.Group()
  private bhRig = new THREE.Group()

  private outerMat: THREE.ShaderMaterial
  private wallMats: THREE.ShaderMaterial[] = []
  private coreMesh: THREE.Mesh
  private coreMat: THREE.ShaderMaterial

  private bhShells: THREE.Mesh[] = []

  private uTime = { value: 0 }
  private uSpin = { value: 0 }
  private uSurfaceMap = { value: null as THREE.Texture | null }
  private uHasMap = { value: 0 }
  private uBaseColor = { value: new THREE.Color(0x94a3b8) }
  private uIsSun = { value: 0 }
  private uSunWorld = { value: new THREE.Vector3(0, 0, 0) }

  private uLayerCount = { value: 3 }
  private uRadii = { value: new THREE.Vector4(1.0, 0.7, 0.3, 0.0) }
  private uMolten = { value: new THREE.Vector4(0, 0, 0, 0) }
  private uCol0 = { value: new THREE.Color('#38bdf8') }
  private uCol1 = { value: new THREE.Color('#b45309') }
  private uCol2 = { value: new THREE.Color('#f97316') }
  private uCol3 = { value: new THREE.Color('#fef08a') }

  private fallbackTex: THREE.DataTexture

  constructor(scene: THREE.Scene) {
    this.fallbackTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
    this.fallbackTex.needsUpdate = true
    this.uSurfaceMap.value = this.fallbackTex

    // ------------------------------------------------------------------
    // 1. 7/8 Outer Planet Shell (discards local x > 0 && y > 0 && z > 0)
    // ------------------------------------------------------------------
    this.outerMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: this.uSurfaceMap,
        uHasMap: this.uHasMap,
        uBaseColor: this.uBaseColor,
        uIsSun: this.uIsSun,
        uSpin: this.uSpin,
        uSunWorld: this.uSunWorld,
      },
      vertexShader: /* glsl */ `
        varying vec3 vLocal;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        void main() {
          vLocal = position;
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uHasMap;
        uniform vec3 uBaseColor;
        uniform float uIsSun;
        uniform float uSpin;
        uniform vec3 uSunWorld;

        varying vec3 vLocal;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;

        void main() {
          if (vLocal.x > 0.0 && vLocal.y > 0.0 && vLocal.z > 0.0) discard;

          vec2 spunUv = vec2(fract(vUv.x - uSpin), vUv.y);
          vec3 surf = uHasMap > 0.5 ? texture2D(uMap, spunUv).rgb : uBaseColor;

          if (uIsSun > 0.5) {
            gl_FragColor = vec4(surf * 1.12, 1.0);
            return;
          }

          vec3 N = normalize(vWorldNormal);
          vec3 L = normalize(uSunWorld - vWorldPos);
          vec3 V = normalize(cameraPosition - vWorldPos);
          float diff = max(dot(N, L), 0.0);
          // Studio fill so night-side cutaway stays readable and sculptural
          float fill = 0.24 + 0.16 * max(dot(N, V), 0.0);
          float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.8);
          vec3 col = surf * (fill + diff * 0.92) + vec3(0.45, 0.78, 1.0) * rim * 0.16;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
    const outerMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), this.outerMat)
    this.sphereRig.add(outerMesh)

    // ------------------------------------------------------------------
    // 2. Three Perpendicular Quarter-Disc Cross-Section Walls
    // ------------------------------------------------------------------
    const makeWallMat = (wallShade: number) =>
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: {
          uTime: this.uTime,
          uLayerCount: this.uLayerCount,
          uRadii: this.uRadii,
          uMolten: this.uMolten,
          uCol0: this.uCol0,
          uCol1: this.uCol1,
          uCol2: this.uCol2,
          uCol3: this.uCol3,
          uWallShade: { value: wallShade },
        },
        vertexShader: /* glsl */ `
          varying vec2 vDisc;
          varying vec3 vLocal3;
          void main() {
            vDisc = position.xy;
            vLocal3 = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          ${SIMPLEX_GLSL}
          uniform float uTime;
          uniform float uLayerCount;
          uniform vec4 uRadii;
          uniform vec4 uMolten;
          uniform vec3 uCol0;
          uniform vec3 uCol1;
          uniform vec3 uCol2;
          uniform vec3 uCol3;
          uniform float uWallShade;

          varying vec2 vDisc;
          varying vec3 vLocal3;

          void main() {
            float r = length(vDisc);
            if (r > 1.0) discard;

            vec3 col = uCol0;
            float isMolten = uMolten.x;
            float rIn = uRadii.y;
            float rOut = uRadii.x;

            if (uLayerCount > 3.5 && r <= uRadii.w) {
              col = uCol3;
              isMolten = uMolten.w;
              rIn = 0.0;
              rOut = uRadii.w;
            } else if (uLayerCount > 2.5 && r <= uRadii.z) {
              col = uCol2;
              isMolten = uMolten.z;
              rIn = uLayerCount > 3.5 ? uRadii.w : 0.0;
              rOut = uRadii.z;
            } else if (r <= uRadii.y) {
              col = uCol1;
              isMolten = uMolten.y;
              rIn = uLayerCount > 2.5 ? uRadii.z : 0.0;
              rOut = uRadii.y;
            }

            // Radial depth gradient within each concentric shell
            float shellT = clamp((r - rIn) / max(rOut - rIn, 0.001), 0.0, 1.0);
            col *= (1.10 - shellT * 0.20);

            // Subtle animated magma / plasma / subsurface ocean convection
            if (isMolten > 0.5) {
              float conv = snoise(vec3(vDisc * 7.5, uTime * 0.45));
              float conv2 = snoise(vec3(vDisc * 15.0 - uTime * 0.3, uTime * 0.25));
              col *= (0.90 + 0.22 * (conv * 0.65 + conv2 * 0.35));
              col += vec3(0.18, 0.09, 0.02) * max(conv, 0.0);
            } else {
              float grain = snoise(vec3(vDisc * 18.0, uWallShade * 3.1));
              col *= (0.96 + 0.06 * grain);
            }

            // Crisp hairline shell boundaries
            float b1 = 1.0 - smoothstep(0.0, 0.011, abs(r - uRadii.y));
            float b2 = uLayerCount > 2.5 ? (1.0 - smoothstep(0.0, 0.011, abs(r - uRadii.z))) : 0.0;
            float b3 = uLayerCount > 3.5 ? (1.0 - smoothstep(0.0, 0.011, abs(r - uRadii.w))) : 0.0;
            float rimLine = 1.0 - smoothstep(0.0, 0.012, abs(1.0 - r));
            float seam = smoothstep(0.022, 0.0, min(vDisc.x, vDisc.y)) * 0.18;

            col *= uWallShade;
            col = mix(col, vec3(1.0, 0.96, 0.88), clamp((b1 + b2 + b3) * 0.55 + rimLine * 0.35, 0.0, 0.75));
            col += vec3(1.0) * seam;

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      })

    const qGeo = new THREE.CircleGeometry(1, 64, 0, Math.PI / 2)

    // Wall A: XY plane (z = 0, x >= 0, y >= 0) — brightest front-left face
    const matXY = makeWallMat(1.04)
    const wallXY = new THREE.Mesh(qGeo, matXY)
    this.sphereRig.add(wallXY)

    // Wall B: ZY plane (x = 0, y >= 0, z >= 0) — shaded right-vertical face
    const matZY = makeWallMat(0.86)
    const wallZY = new THREE.Mesh(qGeo, matZY)
    wallZY.rotation.y = -Math.PI / 2
    this.sphereRig.add(wallZY)

    // Wall C: XZ plane (y = 0, x >= 0, z >= 0) — top-lit equatorial shelf
    const matXZ = makeWallMat(0.95)
    const wallXZ = new THREE.Mesh(qGeo, matXZ)
    wallXZ.rotation.x = Math.PI / 2
    this.sphereRig.add(wallXZ)

    this.wallMats.push(matXY, matZY, matXZ)

    // ------------------------------------------------------------------
    // 3. Solid 3D Protruding Inner Core Sphere at (0, 0, 0)
    // ------------------------------------------------------------------
    this.coreMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: this.uTime,
        uCoreCol: { value: new THREE.Color('#fef08a') },
      },
      vertexShader: /* glsl */ `
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vP;
        void main() {
          vP = position;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        ${SIMPLEX_GLSL}
        uniform float uTime;
        uniform vec3 uCoreCol;
        varying vec3 vN;
        varying vec3 vV;
        varying vec3 vP;
        void main() {
          float ndv = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
          float pulse = 0.90 + 0.10 * snoise(vP * 4.5 + vec3(uTime * 0.5));
          vec3 col = uCoreCol * (0.65 + 0.55 * pow(ndv, 0.7)) * pulse;
          col += vec3(1.0, 0.97, 0.90) * pow(1.0 - ndv, 2.2) * 0.45;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
    this.coreMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 36), this.coreMat)
    this.coreMesh.scale.setScalar(0.22)
    this.sphereRig.add(this.coreMesh)

    this.group.add(this.sphereRig)

    // ------------------------------------------------------------------
    // 4. Relativistic Black Hole Diagram Shells (R_s, 1.5 R_s, 3 R_s)
    // ------------------------------------------------------------------
    const shellSpecs: { r: number; color: number; opacity: number }[] = [
      { r: 1.03, color: 0x38bdf8, opacity: 0.42 }, // Event Horizon R_s
      { r: 1.52, color: 0xfde68a, opacity: 0.30 }, // Photon Sphere 1.5 R_s
      { r: 3.00, color: 0xf97316, opacity: 0.24 }, // ISCO 3 R_s
    ]
    for (const s of shellSpecs) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(s.r, 28, 20),
        new THREE.MeshBasicMaterial({
          color: s.color,
          wireframe: true,
          transparent: true,
          opacity: s.opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
      this.bhShells.push(m)
      this.bhRig.add(m)
    }
    this.group.add(this.bhRig)

    this.group.visible = false
    scene.add(this.group)
  }

  public configure(
    lesson: SolarLesson,
    radius: number,
    surfaceMap: THREE.Texture | null,
    baseColor: THREE.Color,
    cameraPos: THREE.Vector3,
    targetWorldPos: THREE.Vector3
  ) {
    if (lesson.cutawayKind === 'structure') {
      this.group.visible = false
      return
    }

    this.group.visible = true
    this.group.position.copy(targetWorldPos)

    if (lesson.cutawayKind === 'blackhole') {
      this.sphereRig.visible = false
      this.bhRig.visible = true
      this.group.scale.setScalar(radius)
      this.group.rotation.set(0, 0, 0)
      return
    }

    this.sphereRig.visible = true
    this.bhRig.visible = false
    this.group.scale.setScalar(radius)

    // Orient the (+X, +Y, +Z) open octant symmetrically toward the camera viewer on open
    const toCam = cameraPos.clone().sub(targetWorldPos)
    const yaw = Math.atan2(toCam.x, toCam.z) - Math.PI * 0.25
    this.group.rotation.set(0.12, yaw, 0)

    this.uSurfaceMap.value = surfaceMap ?? this.fallbackTex
    this.uHasMap.value = surfaceMap ? 1 : 0
    this.uBaseColor.value.copy(baseColor)
    this.uIsSun.value = lesson.id === 'Matahari' ? 1 : 0

    const layers: InteriorLayer[] = lesson.interior.slice(0, 4)
    const count = Math.max(2, layers.length)
    this.uLayerCount.value = count

    const r0 = layers[0]?.rOuter ?? 1.0
    const r1 = layers[1]?.rOuter ?? 0.65
    const r2 = layers[2]?.rOuter ?? 0.28
    const r3 = layers[3]?.rOuter ?? 0.15
    this.uRadii.value.set(r0, r1, r2, r3)

    this.uMolten.value.set(
      layers[0]?.molten ? 1 : 0,
      layers[1]?.molten ? 1 : 0,
      layers[2]?.molten ? 1 : 0,
      layers[3]?.molten ? 1 : 0
    )

    this.uCol0.value.set(layers[0]?.color ?? '#38bdf8')
    this.uCol1.value.set(layers[1]?.color ?? '#b45309')
    this.uCol2.value.set(layers[2]?.color ?? '#f97316')
    this.uCol3.value.set(layers[3]?.color ?? '#fef08a')

    const innermost = layers[count - 1]
    const coreRad = Math.max(0.12, Math.min(0.55, (innermost?.rOuter ?? 0.22) * 0.92))
    this.coreMesh.scale.setScalar(coreRad)
    ;(this.coreMat.uniforms.uCoreCol.value as THREE.Color).set(innermost?.color ?? '#fef08a')
  }

  public hide() {
    this.group.visible = false
  }

  public update(delta: number, targetWorldPos: THREE.Vector3, spinSpeed = 0.04) {
    if (!this.group.visible) return
    this.uTime.value += delta
    this.uSpin.value = (this.uSpin.value + delta * spinSpeed) % 1
    this.group.position.copy(targetWorldPos)

    if (this.bhRig.visible) {
      this.bhShells.forEach((s, i) => {
        s.rotation.y += delta * (0.18 - i * 0.04)
      })
    }
  }
}
