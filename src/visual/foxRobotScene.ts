import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RobotAction } from '@/lib/robotAudio'

export interface PuppetFingerOffsets {
  headX: number
  headY: number
  leftArmY: number
  rightArmY: number
  leftLegY: number
  rightLegY: number
  handTracked: boolean
}

export interface ProjectedJoints {
  head: { x: number; y: number }
  headTop: { x: number; y: number }
  leftHand: { x: number; y: number }
  rightHand: { x: number; y: number }
  leftFoot: { x: number; y: number }
  rightFoot: { x: number; y: number }
  rootX: number
  rootY: number
  rotDeg: number
  actionProgress: number
}

// Durasi RUN disesuaikan dengan audio "Rodo minggir bolo!" (~5.47 detik)
export const ACTION_DURATIONS: Record<RobotAction, number> = {
  IDLE: 0,
  RUN: 5.50,
  FLIP: 1.50,
  STRETCH: 2.35,
  HELLO: 2.20,
  FUCK_YOU: 2.25,
}

/**
 * Wajah Vinyl Putih Bersih (TANPA kotak layar hitam!).
 * Ekspresi tinta hitam pekat + pipi merona pastel + kilau mata imut
 * tergambar langsung di atas permukaan kepala putih mutiara mulus.
 */
class CuteVinylFace {
  public canvas: HTMLCanvasElement
  public texture: THREE.CanvasTexture
  private ctx: CanvasRenderingContext2D

  constructor() {
    this.canvas = document.createElement('canvas')
    this.canvas.width = 512
    this.canvas.height = 256
    this.ctx = this.canvas.getContext('2d')!
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.draw('IDLE', 0, 0)
  }

  private drawBlush(ctx: CanvasRenderingContext2D, alpha = 0.42): void {
    ctx.save()
    ctx.fillStyle = `rgba(255, 138, 178, ${alpha})`
    ctx.beginPath()
    ctx.ellipse(106, 162, 26, 14, -0.08, 0, Math.PI * 2)
    ctx.ellipse(406, 162, 26, 14, 0.08, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  private drawSparkleEye(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx = 27,
    ry = 34
  ): void {
    ctx.fillStyle = '#111524'
    ctx.beginPath()
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()

    // Kilau mata besar + kecil ala maskot chibi imut
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(cx - 8, cy - 12, 8.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(cx + 9, cy + 10, 4.2, 0, Math.PI * 2)
    ctx.fill()
  }

  public draw(action: RobotAction, t: number, elapsed: number): void {
    const ctx = this.ctx
    const w = this.canvas.width
    const h = this.canvas.height
    ctx.clearRect(0, 0, w, h)

    ctx.save()
    ctx.fillStyle = '#111524'
    ctx.strokeStyle = '#111524'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    const eyeLX = 166
    const eyeRX = 346
    const eyeY = 122

    if (action === 'IDLE') {
      this.drawBlush(ctx, 0.42)
      const blink = t % 3.8 > 3.64
      if (blink) {
        ctx.lineWidth = 15
        for (const cx of [eyeLX, eyeRX]) {
          ctx.beginPath()
          ctx.arc(cx, eyeY + 14, 28, Math.PI * 1.15, Math.PI * 1.85)
          ctx.stroke()
        }
      } else {
        this.drawSparkleEye(ctx, eyeLX, eyeY, 27, 34)
        this.drawSparkleEye(ctx, eyeRX, eyeY, 27, 34)
      }
      // Senyum kucing/rubah kecil imut
      ctx.lineWidth = 9
      ctx.beginPath()
      ctx.arc(240, 174, 15, Math.PI * 0.12, Math.PI * 0.92)
      ctx.arc(272, 174, 15, Math.PI * 0.08, Math.PI * 0.88)
      ctx.stroke()
    } else if (action === 'HELLO') {
      // Mata melengkung ceria "^ ^" untuk Halo Bolooo!
      this.drawBlush(ctx, 0.56)
      ctx.lineWidth = 19
      for (const cx of [eyeLX, eyeRX]) {
        ctx.beginPath()
        ctx.arc(cx, eyeY + 26, 36, Math.PI * 1.14, Math.PI * 1.86)
        ctx.stroke()
      }
      // Mulut terbuka ceria imut
      ctx.fillStyle = '#111524'
      ctx.beginPath()
      ctx.arc(256, 166, 22, 0, Math.PI)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#ff9bb8'
      ctx.beginPath()
      ctx.ellipse(256, 181, 12, 6, 0, 0, Math.PI * 2)
      ctx.fill()
    } else if (action === 'RUN') {
      // Mata berbinar heboh lucu sambil teriak "Rodo minggir bolo!"
      this.drawBlush(ctx, 0.54)
      this.drawSparkleEye(ctx, eyeLX, eyeY - 2, 28, 30)
      this.drawSparkleEye(ctx, eyeRX, eyeY - 2, 28, 30)
      // Mulut terbuka heboh
      const bounce = 1 + Math.sin(elapsed * 16) * 0.22
      ctx.fillStyle = '#111524'
      ctx.beginPath()
      ctx.ellipse(256, 178, 17, 15 * bounce, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ff9bb8'
      ctx.beginPath()
      ctx.ellipse(256, 186 * (1 + (bounce - 1) * 0.04), 10, 5.5, 0, 0, Math.PI * 2)
      ctx.fill()
    } else if (action === 'FLIP') {
      this.drawBlush(ctx, 0.5)
      if (elapsed < 1.02) {
        // Ekspresi "> <" seru saat salto!
        ctx.lineWidth = 17
        ctx.beginPath()
        ctx.moveTo(eyeLX - 26, eyeY - 18)
        ctx.lineTo(eyeLX + 24, eyeY + 2)
        ctx.lineTo(eyeLX - 26, eyeY + 22)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(eyeRX + 26, eyeY - 18)
        ctx.lineTo(eyeRX - 24, eyeY + 2)
        ctx.lineTo(eyeRX + 26, eyeY + 22)
        ctx.stroke()
        ctx.lineWidth = 10
        ctx.beginPath()
        ctx.arc(256, 178, 12, 0, Math.PI * 2)
        ctx.stroke()
      } else {
        // Mendarat manis + kedip lucu ;)
        this.drawSparkleEye(ctx, eyeLX, eyeY, 27, 34)
        ctx.lineWidth = 17
        ctx.beginPath()
        ctx.arc(eyeRX, eyeY + 20, 32, Math.PI * 1.16, Math.PI * 1.84)
        ctx.stroke()
        ctx.lineWidth = 9.5
        ctx.beginPath()
        ctx.arc(240, 174, 15, Math.PI * 0.12, Math.PI * 0.92)
        ctx.arc(272, 174, 15, Math.PI * 0.08, Math.PI * 0.88)
        ctx.stroke()
      }
    } else if (action === 'STRETCH') {
      // Mata merem nyaman "u u" + menguap kecil
      this.drawBlush(ctx, 0.45)
      ctx.lineWidth = 16
      for (const cx of [eyeLX, eyeRX]) {
        ctx.beginPath()
        ctx.arc(cx, eyeY - 6, 30, Math.PI * 0.16, Math.PI * 0.84)
        ctx.stroke()
      }
      ctx.lineWidth = 9.5
      const open = 1 + Math.sin(elapsed * 2.8) * 0.25
      ctx.beginPath()
      ctx.ellipse(256, 178, 14 * open, 11 * open, 0, 0, Math.PI * 2)
      ctx.stroke()
    } else if (action === 'FUCK_YOU') {
      // Ekspresi chibi setengah mengantuk/tengil LUCU (bukan seram!)
      this.drawBlush(ctx, 0.38)
      for (const [idx, cx] of [eyeLX, eyeRX].entries()) {
        const s = idx === 0 ? 1 : -1
        ctx.fillStyle = '#111524'
        ctx.beginPath()
        ctx.ellipse(cx + 4, eyeY + 8, 25, 22, 0, 0, Math.PI * 2)
        ctx.fill()
        // Potong kelopak atas transparan supaya warna wajah putih menyatu mulus
        ctx.clearRect(cx - 42, eyeY - 38, 88, 36)
        ctx.lineWidth = 14
        ctx.beginPath()
        ctx.moveTo(cx - 32, eyeY - (s > 0 ? 2 : 8))
        ctx.lineTo(cx + 32, eyeY - (s > 0 ? 8 : 2))
        ctx.stroke()
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(cx - 2, eyeY + 8, 6, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.lineWidth = 10
      ctx.beginPath()
      ctx.moveTo(226, 180)
      ctx.quadraticCurveTo(260, 185, 288, 170)
      ctx.stroke()
    }

    ctx.restore()
    this.texture.needsUpdate = true
  }

  public dispose(): void {
    this.texture.dispose()
  }
}

/** Tekstur badan onesie rubah biru langit–putih dengan perut putih melengkung khas referensi */
function createOnesieBodyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')!
  // Dasar biru langit lembut imut
  ctx.fillStyle = '#5ea2ff'
  ctx.fillRect(0, 0, 512, 512)

  // Gradasi lembut di pinggang supaya tampak empuk & bervolume
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 512)
  bgGrad.addColorStop(0, '#6cb0ff')
  bgGrad.addColorStop(0.55, '#599af7')
  bgGrad.addColorStop(1, '#4b86eb')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, 512, 512)

  // Area perut putih bulat lembut di bagian depan (UV LatheGeometry pusat depan berada di u=0.25)
  ctx.fillStyle = '#f6f8fd'
  ctx.beginPath()
  ctx.ellipse(256, 310, 118, 220, 0, 0, Math.PI * 2)
  ctx.fill()

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  return tex
}

/** Tekstur lengan & kaki dengan transisi bulu zig-zag biru langit ke putih seperti gambar referensi */
function createZigZagLimbTexture(blueRatio = 0.54): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#f6f8fd'
  ctx.fillRect(0, 0, 256, 256)

  const splitY = Math.round(256 * blueRatio)
  ctx.fillStyle = '#5ea2ff'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(256, 0)
  ctx.lineTo(256, splitY)
  const teeth = 4
  const step = 256 / teeth
  for (let i = teeth; i >= 0; i--) {
    const xMid = i * step - step * 0.5
    const xLeft = (i - 1) * step
    if (i > 0) {
      ctx.lineTo(xMid, splitY + 34)
      ctx.lineTo(xLeft, splitY - 12)
    }
  }
  ctx.closePath()
  ctx.fill()

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  return tex
}

/** Tekstur ekor rubah besar berujung putih dengan motif bulu zig-zag ikonik */
function createFoxTailTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 512
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#5ea2ff'
  ctx.fillRect(0, 0, 256, 512)

  // Bagian ujung putih (v = 1 -> y = 0 pada canvas) dengan tepi zig-zag bulu lembut
  ctx.fillStyle = '#f6f8fd'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(256, 0)
  ctx.lineTo(256, 195)
  const teeth = 5
  const step = 256 / teeth
  for (let i = teeth; i > 0; i--) {
    ctx.lineTo(i * step - step * 0.5, 252)
    ctx.lineTo((i - 1) * step, 178)
  }
  ctx.closePath()
  ctx.fill()

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  return tex
}

/** Lencana dada putih bulat dengan ikon ombak biru langit persis seperti referensi */
function createChestBadgeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#f7f9fe'
  ctx.fillRect(0, 0, 256, 256)

  const g = ctx.createLinearGradient(56, 90, 200, 170)
  g.addColorStop(0, '#38bdf8')
  g.addColorStop(0.5, '#60a5fa')
  g.addColorStop(1, '#a78bfa')

  ctx.strokeStyle = g
  ctx.lineWidth = 34
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(58, 152)
  ctx.quadraticCurveTo(96, 86, 130, 134)
  ctx.quadraticCurveTo(164, 176, 198, 108)
  ctx.stroke()

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60)
  g.addColorStop(0, 'rgba(15, 23, 42, 0.56)')
  g.addColorStop(0.55, 'rgba(15, 23, 42, 0.20)')
  g.addColorStop(1, 'rgba(15, 23, 42, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

/** Telinga rubah bulat & empuk (ExtrudeGeometry ber-bevel tebal, super imut!) */
function createPlushEarGeo(scaleW: number, scaleH: number, depth: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape()
  s.moveTo(-0.32 * scaleW, 0)
  s.bezierCurveTo(-0.38 * scaleW, 0.34 * scaleH, -0.22 * scaleW, 0.74 * scaleH, 0, 0.90 * scaleH)
  s.bezierCurveTo(0.22 * scaleW, 0.74 * scaleH, 0.38 * scaleW, 0.34 * scaleH, 0.32 * scaleW, 0)
  s.quadraticCurveTo(0, -0.06 * scaleH, -0.32 * scaleW, 0)

  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.72,
    bevelSize: 0.055 * scaleW,
    bevelSegments: 8,
    curveSegments: 28,
  })
  g.translate(0, 0, -depth * 0.5)
  return g
}

/** Pita jejak gerakan halus saat lari / salto */
class MotionRibbon {
  public mesh: THREE.Mesh
  private maxPts: number
  private width: number
  private history: THREE.Vector3[] = []
  private positions: Float32Array
  private mat: THREE.ShaderMaterial

  constructor(maxPts = 20, width = 0.09, colorHex = 0xbae6fd) {
    this.maxPts = maxPts
    this.width = width
    this.positions = new Float32Array(maxPts * 2 * 3)
    const uvs = new Float32Array(maxPts * 2 * 2)
    const indices: number[] = []

    for (let i = 0; i < maxPts; i++) {
      const u = i / (maxPts - 1)
      uvs[i * 4] = u
      uvs[i * 4 + 1] = 0
      uvs[i * 4 + 2] = u
      uvs[i * 4 + 3] = 1
      if (i < maxPts - 1) {
        const a = i * 2, b = i * 2 + 1, c = i * 2 + 2, d = i * 2 + 3
        indices.push(a, b, c, b, d, c)
      }
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3))
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
    geo.setIndex(indices)

    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(colorHex) },
        uOpacity: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float lengthFade = pow(1.0 - vUv.x, 1.8) * smoothstep(0.0, 0.14, vUv.x);
          float edgeFade = sin(vUv.y * 3.14159265);
          gl_FragColor = vec4(uColor, lengthFade * edgeFade * uOpacity);
        }
      `,
    })

    this.mesh = new THREE.Mesh(geo, this.mat)
    this.mesh.frustumCulled = false
  }

  public pushPoint(worldPos: THREE.Vector3, activeOpacity: number): void {
    this.mat.uniforms.uOpacity.value += (activeOpacity - this.mat.uniforms.uOpacity.value) * 0.22
    this.history.unshift(worldPos.clone())
    if (this.history.length > this.maxPts) this.history.pop()
    while (this.history.length < this.maxPts) this.history.push(worldPos.clone())

    const tangent = new THREE.Vector3()
    const side = new THREE.Vector3()
    const camDir = new THREE.Vector3(0, 0, 1)

    for (let i = 0; i < this.maxPts; i++) {
      const curr = this.history[i]
      const prev = this.history[Math.max(0, i - 1)]
      const next = this.history[Math.min(this.maxPts - 1, i + 1)]
      tangent.subVectors(next, prev)
      if (tangent.lengthSq() < 1e-6) tangent.set(0, 1, 0)
      else tangent.normalize()
      side.crossVectors(tangent, camDir).normalize()

      const taper = (1 - i / (this.maxPts - 1)) * this.width
      const p0 = i * 6
      this.positions[p0] = curr.x + side.x * taper
      this.positions[p0 + 1] = curr.y + side.y * taper
      this.positions[p0 + 2] = curr.z + side.z * taper
      this.positions[p0 + 3] = curr.x - side.x * taper
      this.positions[p0 + 4] = curr.y - side.y * taper
      this.positions[p0 + 5] = curr.z - side.z * taper
    }
    ;(this.mesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true
  }

  public dispose(): void {
    this.mesh.geometry.dispose()
    this.mat.dispose()
  }
}

interface DustMote {
  pos: THREE.Vector3
  vel: THREE.Vector3
  life: number
  maxLife: number
  size: number
}

/**
 * FOXY-01 Cute Designer-Toy Edition (terinspirasi langsung dari referensi fox-hoodie biru-putih imut!).
 *  - Proporsi chibi menggemaskan (kepala bulat besar + badan onesie empuk + kaki pendek imut + ekor besar!)
 *  - Pencahayaan studio lembut PBR (RoomEnvironment + satin soft-vinyl clearcoat)
 *  - Wajah putih mulus TANPA kotak hitam, ekspresi tinta hitam + pipi merona pastel + kilau mata!
 *  - Hoodie putih dengan telinga biru langit–lavender, 2 mata titik + hidung rubah mungil di dahi hood,
 *    syal biru dengan tali hoodie putih & lencana dada ombak!
 *  - Efek studio halus & bersih (bayangan lantai, pita jejak gerakan lembut, riak lantai, debu kilau tipis).
 */
export class FoxRobotScene {
  private canvas: HTMLCanvasElement
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private envRT: THREE.WebGLRenderTarget

  private vinylFace: CuteVinylFace
  private shadowTex: THREE.CanvasTexture
  private texturesToDispose: THREE.Texture[] = []

  // Rig sendi artikulasi lengkap
  private stageRoot: THREE.Group
  private robotRoot: THREE.Group
  private pelvisGroup: THREE.Group
  private chestPivot: THREE.Group
  private headPivot: THREE.Group
  private earL: THREE.Group
  private earR: THREE.Group

  private shoulderL: THREE.Group
  private elbowL: THREE.Group
  private shoulderR: THREE.Group
  private elbowR: THREE.Group
  private rightNormalPaw: THREE.Group
  private rightAttitudeHand: THREE.Group

  private hipL: THREE.Group
  private kneeL: THREE.Group
  private hipR: THREE.Group
  private kneeR: THREE.Group

  private tailPivot: THREE.Group
  private tailTipPivot: THREE.Group

  // Titik sambung 5 tali marionette
  private jointHead: THREE.Object3D
  private jointHeadTop: THREE.Object3D
  private jointHandL: THREE.Object3D
  private jointHandR: THREE.Object3D
  private jointFootL: THREE.Object3D
  private jointFootR: THREE.Object3D

  // Efek studio bersih & manis
  private contactShadow: THREE.Mesh
  private floorRipple: THREE.Mesh
  private rippleLife = 1.0
  private ribbonL: MotionRibbon
  private ribbonR: MotionRibbon
  private moteGeo: THREE.BufferGeometry
  private moteMat: THREE.ShaderMaterial
  private motePositions: Float32Array
  private moteAlphas: Float32Array
  private moteSizes: Float32Array
  private motes: DustMote[] = []
  private readonly MAX_MOTES = 120
  private moteColor = new THREE.Color(0xbae6fd)

  private action: RobotAction = 'IDLE'
  private actionStartTime = 0
  private flipLandedFired = false
  private brakeFired = false
  private moteSpawnAccum = 0
  private camZoomBoost = 0
  private camShake = 0

  private fingers: PuppetFingerOffsets = {
    headX: 0,
    headY: 0,
    leftArmY: 0,
    rightArmY: 0,
    leftLegY: 0,
    rightLegY: 0,
    handTracked: false,
  }
  private smoothFingers: PuppetFingerOffsets = { ...this.fingers }

  private raf = 0
  private clock = new THREE.Clock()
  private disposed = false
  private onFrame?: (joints: ProjectedJoints) => void
  private onActionComplete?: (completed: RobotAction) => void
  private onResizeBound: () => void

  constructor(
    canvas: HTMLCanvasElement,
    onFrame?: (joints: ProjectedJoints) => void,
    onActionComplete?: (completed: RobotAction) => void
  ) {
    this.canvas = canvas
    this.onFrame = onFrame
    this.onActionComplete = onActionComplete

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.12

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40)
    this.camera.position.set(0, 0.24, 9.4)

    // Pencahayaan studio hangat & lembut seperti foto figure designer toy
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    const room = new RoomEnvironment()
    this.envRT = pmrem.fromScene(room, 0.05)
    this.scene.environment = this.envRT.texture
    this.scene.environmentIntensity = 0.85
    room.dispose()
    pmrem.dispose()

    const key = new THREE.DirectionalLight(0xfffaf2, 1.35)
    key.position.set(3.2, 5.2, 6.2)
    this.scene.add(key)

    const fill = new THREE.DirectionalLight(0xdbeafe, 0.9)
    fill.position.set(-4.2, 2.2, 3.8)
    this.scene.add(fill)

    const rim = new THREE.DirectionalLight(0x93c5fd, 1.15)
    rim.position.set(-3.4, 3.4, -3.8)
    this.scene.add(rim)

    this.vinylFace = new CuteVinylFace()
    this.shadowTex = createSoftShadowTexture()

    const onesieTex = createOnesieBodyTexture()
    const armTex = createZigZagLimbTexture(0.56)
    const legTex = createZigZagLimbTexture(0.54)
    const tailTex = createFoxTailTexture()
    const badgeTex = createChestBadgeTexture()
    this.texturesToDispose.push(onesieTex, armTex, legTex, tailTex, badgeTex)

    this.stageRoot = new THREE.Group()
    this.scene.add(this.stageRoot)

    this.robotRoot = new THREE.Group()
    this.stageRoot.add(this.robotRoot)

    // Material satin vinyl empuk (BUKAN logam gelap tajam!)
    const matPearlWhite = new THREE.MeshPhysicalMaterial({
      color: 0xf8faff,
      roughness: 0.34,
      metalness: 0.0,
      clearcoat: 0.42,
      clearcoatRoughness: 0.28,
    })
    const matSkyBlue = new THREE.MeshPhysicalMaterial({
      color: 0x5ea2ff,
      roughness: 0.38,
      metalness: 0.02,
      clearcoat: 0.34,
      clearcoatRoughness: 0.32,
    })
    const matSoftLavender = new THREE.MeshPhysicalMaterial({
      color: 0xc4b5fd,
      roughness: 0.42,
      metalness: 0.0,
      clearcoat: 0.25,
    })
    const matInkBlack = new THREE.MeshPhysicalMaterial({
      color: 0x161b29,
      roughness: 0.28,
      metalness: 0.05,
      clearcoat: 0.55,
    })
    const matOnesie = new THREE.MeshPhysicalMaterial({
      map: onesieTex,
      roughness: 0.38,
      metalness: 0.0,
      clearcoat: 0.30,
      clearcoatRoughness: 0.34,
    })
    const matArmOnesie = new THREE.MeshPhysicalMaterial({
      map: armTex,
      roughness: 0.38,
      metalness: 0.0,
      clearcoat: 0.30,
    })
    const matLegOnesie = new THREE.MeshPhysicalMaterial({
      map: legTex,
      roughness: 0.38,
      metalness: 0.0,
      clearcoat: 0.30,
    })
    const matTailFur = new THREE.MeshPhysicalMaterial({
      map: tailTex,
      roughness: 0.44,
      metalness: 0.0,
      clearcoat: 0.20,
    })
    const matBadgeFace = new THREE.MeshPhysicalMaterial({
      map: badgeTex,
      roughness: 0.28,
      clearcoat: 0.60,
    })
    const matFaceInk = new THREE.MeshPhysicalMaterial({
      map: this.vinylFace.texture,
      transparent: true,
      alphaTest: 0.02,
      roughness: 0.16,
      metalness: 0.0,
      clearcoat: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })

    // ======================== 1) BADAN ONESIE CHIBI EMPUK ========================
    this.pelvisGroup = new THREE.Group()
    this.pelvisGroup.position.set(0, -0.58, 0)
    this.robotRoot.add(this.pelvisGroup)

    this.chestPivot = new THREE.Group()
    this.chestPivot.position.set(0, 0.0, 0)
    this.pelvisGroup.add(this.chestPivot)

    // Bentuk badan empuk membulat imut (persis siluet maskot rubah chibi referensi!)
    const bodyPts = [
      new THREE.Vector2(0.01, -0.26),
      new THREE.Vector2(0.42, -0.24),
      new THREE.Vector2(0.60, -0.02),
      new THREE.Vector2(0.62, 0.26),
      new THREE.Vector2(0.55, 0.56),
      new THREE.Vector2(0.42, 0.78),
      new THREE.Vector2(0.24, 0.86),
    ]
    const bodyGeo = new THREE.LatheGeometry(bodyPts, 52)
    // Putar 180° agar perut putih (u=0.5 / -Z) menghadap lurus +Z (depan kamera!)
    bodyGeo.rotateY(Math.PI)
    const bodyMesh = new THREE.Mesh(bodyGeo, matOnesie)
    bodyMesh.scale.set(1.06, 1.0, 0.90)
    this.chestPivot.add(bodyMesh)

    // Syal / kerah hoodie biru langit tebal & imut
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.105, 22, 48), matSkyBlue)
    collar.rotation.x = Math.PI / 2
    collar.scale.set(1.08, 0.94, 0.92)
    collar.position.set(0, 0.79, 0.02)
    this.chestPivot.add(collar)

    // Tali hoodie putih menjuntai di kiri & kanan + ujung aglet kecil imut
    for (const s of [-1, 1]) {
      const cordCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.24, 0.78, 0.34),
        new THREE.Vector3(s * 0.30, 0.56, 0.45),
        new THREE.Vector3(s * 0.32, 0.34, 0.42),
      ])
      const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 16, 0.028, 12, false), matPearlWhite)
      this.chestPivot.add(cord)

      const aglet = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.055, 8, 12), matInkBlack)
      aglet.position.set(s * 0.32, 0.30, 0.415)
      this.chestPivot.add(aglet)
    }

    // Lencana dada kotak membulat putih dengan ikon ombak biru langit!
    const badgeBody = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.28, 0.11, 6, 0.06), matPearlWhite)
    badgeBody.position.set(0, 0.58, 0.50)
    badgeBody.rotation.x = -0.14
    this.chestPivot.add(badgeBody)

    const badgeArt = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.22), matBadgeFace)
    badgeArt.position.set(0, 0.58, 0.558)
    badgeArt.rotation.x = -0.14
    this.chestPivot.add(badgeArt)

    // ======================== 2) KEPALA CHIBI BULAT BESAR + HOODIE RUBAH IMUT ========================
    this.headPivot = new THREE.Group()
    this.headPivot.position.set(0, 0.84, 0)
    this.chestPivot.add(this.headPivot)

    // Kepala dalam putih mutiara bulat lembut (tanpa kotak hitam!)
    const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.76, 56, 44), matPearlWhite)
    headSphere.scale.set(1.12, 0.94, 0.96)
    headSphere.position.set(0, 0.64, 0.08)
    this.headPivot.add(headSphere)

    // Ekspresi mata & mulut tinta hitam + pipi merona langsung di atas wajah putih!
    const faceInkGeo = new THREE.SphereGeometry(
      0.772,
      48,
      30,
      -Math.PI * 0.36,
      Math.PI * 0.72,
      Math.PI * 0.28,
      Math.PI * 0.44
    )
    const faceInkMesh = new THREE.Mesh(faceInkGeo, matFaceInk)
    faceInkMesh.scale.set(1.11, 0.93, 0.96)
    faceInkMesh.position.set(0, 0.64, 0.095)
    faceInkMesh.rotation.y = Math.PI / 2
    this.headPivot.add(faceInkMesh)

    // Ear-cup bulat biru langit lucu di sisi dalam hoodie (aksen robot menggemaskan dari referensi!)
    for (const s of [-1, 1]) {
      const muff = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.14, 28), matSkyBlue)
      muff.rotation.z = Math.PI / 2
      muff.position.set(s * 0.77, 0.58, 0.12)
      this.headPivot.add(muff)
    }

    // Lapisan HOODIE RUBAH PUTIH memeluk kepala (muka depan tetap terbuka lebar!)
    const hoodWhite = new THREE.Mesh(
      new THREE.SphereGeometry(0.89, 56, 44, -Math.PI * 0.62, Math.PI * 1.24, 0.0, Math.PI * 0.88),
      matPearlWhite
    )
    hoodWhite.rotation.y = -Math.PI / 2 // Bagian terbuka menghadap +Z (depan)
    hoodWhite.scale.set(1.14, 1.0, 1.06)
    hoodWhite.position.set(0, 0.68, -0.02)
    this.headPivot.add(hoodWhite)

    // Bagian belakang hoodie berwarna biru langit lembut (pusat -X diputar -PI/2 -> -Z belakang!)
    const hoodBackBlue = new THREE.Mesh(
      new THREE.SphereGeometry(0.912, 48, 36, -Math.PI * 0.44, Math.PI * 0.88, 0.04, Math.PI * 0.80),
      matSkyBlue
    )
    hoodBackBlue.rotation.y = -Math.PI / 2 // Menutup belakang (-Z) dengan simetris!
    hoodBackBlue.scale.set(1.12, 0.99, 1.04)
    hoodBackBlue.position.set(0, 0.69, -0.06)
    this.headPivot.add(hoodBackBlue)

    // Pinggiran bibir hood tebal membulat putih tepat di tepi bukaan wajah (±68° -> z ≈ 0.31)
    const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.77, 0.135, 24, 60), matPearlWhite)
    hoodRim.scale.set(1.13, 0.97, 1.0)
    hoodRim.position.set(0, 0.66, 0.30)
    this.headPivot.add(hoodRim)

    // Detail ikonik di dahi hoodie: 2 mata titik hitam bulat + hidung rubah mungil (tepat di permukaan hood!)
    for (const s of [-1, 1]) {
      const hoodDot = new THREE.Mesh(new THREE.SphereGeometry(0.056, 18, 14), matInkBlack)
      hoodDot.scale.set(1.0, 1.12, 0.72)
      hoodDot.position.set(s * 0.24, 1.36, 0.61)
      hoodDot.rotation.x = -0.62
      this.headPivot.add(hoodDot)
    }
    const hoodNose = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.10, 0.08, 5, 0.04), matInkBlack)
    hoodNose.position.set(0, 1.28, 0.74)
    hoodNose.rotation.x = -0.38
    hoodNose.rotation.z = Math.PI * 0.25
    hoodNose.scale.set(0.95, 0.92, 0.9)
    this.headPivot.add(hoodNose)

    // Telinga rubah besar empuk (biru langit luar + putih pinggir + lavender lembut dalam!)
    const outerEarGeo = createPlushEarGeo(1.08, 1.05, 0.11)
    const whiteTrimGeo = createPlushEarGeo(0.84, 0.84, 0.06)
    const innerLavGeo = createPlushEarGeo(0.56, 0.60, 0.04)

    const buildCuteEar = (side: -1 | 1): THREE.Group => {
      const g = new THREE.Group()
      g.position.set(side * 0.50, 1.34, -0.02)
      g.rotation.z = side * -0.28
      g.rotation.y = side * -0.14

      const outer = new THREE.Mesh(outerEarGeo, matSkyBlue)
      g.add(outer)

      const trim = new THREE.Mesh(whiteTrimGeo, matPearlWhite)
      trim.position.set(0, 0.02, 0.055)
      g.add(trim)

      const inner = new THREE.Mesh(innerLavGeo, matSoftLavender)
      inner.position.set(0, 0.04, 0.088)
      g.add(inner)

      return g
    }
    this.earL = buildCuteEar(-1)
    this.earR = buildCuteEar(1)
    this.headPivot.add(this.earL, this.earR)

    // ======================== 3) LENGAN CHIBI EMPUK & PAW PAD BIRU IMUT ========================
    // Disusun dari bawah (v=0 PUTIH / pergelangan) ke atas (v=1 BIRU / bahu) agar zig-zag pas!
    const armPts = [
      new THREE.Vector2(0.15, -0.48),
      new THREE.Vector2(0.19, -0.38),
      new THREE.Vector2(0.22, -0.16),
      new THREE.Vector2(0.20, 0.05),
      new THREE.Vector2(0.01, 0.14),
    ]
    const armGeo = new THREE.LatheGeometry(armPts, 32)

    const buildCuteArm = (side: -1 | 1) => {
      const shoulder = new THREE.Group()
      shoulder.position.set(side * 0.54, 0.58, 0.04)

      const elbow = new THREE.Group()
      elbow.position.set(side * 0.04, -0.22, 0)
      shoulder.add(elbow)

      // Pangkal lengan atas bulat biru langit
      const upperBall = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 20), matSkyBlue)
      shoulder.add(upperBall)

      const armBody = new THREE.Mesh(armGeo, matArmOnesie)
      elbow.add(armBody)

      // Telapak tangan bulat empuk (mitten paw imut) + bantalan kaki biru muda!
      const paw = new THREE.Group()
      paw.position.set(0, -0.44, 0.02)
      const pawSphere = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 20), matPearlWhite)
      pawSphere.scale.set(0.95, 1.08, 0.85)
      paw.add(pawSphere)

      // Bantalan jari biru langit imut di sisi dalam telapak (terlihat saat melambai "Halo Bolooo"!)
      const mainPad = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), matSkyBlue)
      mainPad.scale.set(1.15, 0.92, 0.35)
      mainPad.position.set(0, -0.02, 0.145)
      paw.add(mainPad)
      for (const [tx, ty] of [
        [-0.072, 0.072],
        [0, 0.095],
        [0.072, 0.072],
      ]) {
        const toe = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), matSkyBlue)
        toe.scale.set(1, 1.05, 0.42)
        toe.position.set(tx, ty, 0.148)
        paw.add(toe)
      }
      elbow.add(paw)

      // Tangan khusus komedi lucu untuk gestur 5 jari (F*ck You)
      let attitudeHand: THREE.Group | null = null
      if (side === 1) {
        attitudeHand = new THREE.Group()
        attitudeHand.position.set(0, -0.44, 0.04)
        attitudeHand.visible = false

        const fist = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.20, 0.17, 6, 0.075), matPearlWhite)
        attitudeHand.add(fist)

        for (const fx of [-0.072, 0.072, 0.12]) {
          const curl = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 14), matPearlWhite)
          curl.position.set(fx, 0.06, 0.08)
          attitudeHand.add(curl)
        }
        const tTuck = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.09, 8, 14), matPearlWhite)
        tTuck.rotation.z = Math.PI * 0.42
        tTuck.position.set(-0.07, 0.02, 0.108)
        attitudeHand.add(tTuck)

        const midFinger = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.28, 14, 20), matPearlWhite)
        midFinger.position.set(0, 0.24, 0.02)
        attitudeHand.add(midFinger)

        const padDot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), matSkyBlue)
        padDot.scale.set(1.0, 1.0, 0.4)
        padDot.position.set(0, 0.36, 0.058)
        attitudeHand.add(padDot)

        elbow.add(attitudeHand)
      }

      const handMarker = new THREE.Object3D()
      handMarker.position.set(0, -0.44, 0)
      elbow.add(handMarker)

      return { shoulder, elbow, paw, attitudeHand, handMarker }
    }

    const leftArm = buildCuteArm(-1)
    const rightArm = buildCuteArm(1)
    this.shoulderL = leftArm.shoulder
    this.elbowL = leftArm.elbow
    this.shoulderR = rightArm.shoulder
    this.elbowR = rightArm.elbow
    this.rightNormalPaw = rightArm.paw
    this.rightAttitudeHand = rightArm.attitudeHand!
    this.jointHandL = leftArm.handMarker
    this.jointHandR = rightArm.handMarker
    this.chestPivot.add(this.shoulderL, this.shoulderR)

    // ======================== 4) KAKI CHIBI PENDEK & SEPATU PAW BULAT ========================
    // Disusun dari bawah (v=0 PUTIH / pergelangan kaki) ke atas (v=1 BIRU / paha) agar zig-zag pas!
    const legPts = [
      new THREE.Vector2(0.18, -0.54),
      new THREE.Vector2(0.23, -0.46),
      new THREE.Vector2(0.26, -0.24),
      new THREE.Vector2(0.24, -0.04),
      new THREE.Vector2(0.01, 0.04),
    ]
    const legGeo = new THREE.LatheGeometry(legPts, 32)

    const buildCuteLeg = (side: -1 | 1) => {
      const hip = new THREE.Group()
      hip.position.set(side * 0.28, -0.14, 0.02)

      const legBody = new THREE.Mesh(legGeo, matLegOnesie)
      hip.add(legBody)

      const knee = new THREE.Group()
      knee.position.set(0, -0.34, 0)
      hip.add(knee)

      // Sepatu/paw bulat empuk putih mutiara dengan alas biru langit
      const foot = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.26, 0.48, 6, 0.11), matPearlWhite)
      foot.position.set(0, -0.22, 0.08)
      knee.add(foot)

      const sole = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.06, 0.42, 4, 0.03), matSkyBlue)
      sole.position.set(0, -0.33, 0.08)
      knee.add(sole)

      const footMarker = new THREE.Object3D()
      footMarker.position.set(0, -0.36, 0.08)
      knee.add(footMarker)

      return { hip, knee, footMarker }
    }

    const leftLeg = buildCuteLeg(-1)
    const rightLeg = buildCuteLeg(1)
    this.hipL = leftLeg.hip
    this.kneeL = leftLeg.knee
    this.hipR = rightLeg.hip
    this.kneeR = rightLeg.knee
    this.jointFootL = leftLeg.footMarker
    this.jointFootR = rightLeg.footMarker
    this.pelvisGroup.add(this.hipL, this.hipR)

    // ======================== 5) EKOR RUBAH BESAR EMPUK ZIG-ZAG BIRU-PUTIH ========================
    this.tailPivot = new THREE.Group()
    this.tailPivot.position.set(0.14, -0.02, -0.38)
    this.tailPivot.rotation.set(0.38, 0.45, -0.22)
    this.pelvisGroup.add(this.tailPivot)

    const tailPts = [
      new THREE.Vector2(0.08, 0.0),
      new THREE.Vector2(0.28, 0.22),
      new THREE.Vector2(0.46, 0.56),
      new THREE.Vector2(0.48, 0.84),
      new THREE.Vector2(0.34, 1.12),
      new THREE.Vector2(0.12, 1.32),
      new THREE.Vector2(0.01, 1.38),
    ]
    const tailGeo = new THREE.LatheGeometry(tailPts, 40)
    tailGeo.rotateX(-Math.PI * 0.42)
    const tailMesh = new THREE.Mesh(tailGeo, matTailFur)
    this.tailPivot.add(tailMesh)

    this.tailTipPivot = new THREE.Group()
    this.tailTipPivot.position.set(0, 0.3, -1.2)
    this.tailPivot.add(this.tailTipPivot)

    // Titik sambung tali ke kepala & atas kepala
    this.jointHead = new THREE.Object3D()
    this.jointHead.position.set(0, 1.05, 0.14)
    this.headPivot.add(this.jointHead)

    this.jointHeadTop = new THREE.Object3D()
    this.jointHeadTop.position.set(0, 2.28, 0)
    this.headPivot.add(this.jointHeadTop)

    // ======================== 6) EFEK STUDIO HALUS & BERSIH ========================
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    })
    this.contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.15), shadowMat)
    this.contactShadow.rotation.x = -Math.PI / 2
    this.contactShadow.position.set(0, -1.42, 0)
    this.stageRoot.add(this.contactShadow)

    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    this.floorRipple = new THREE.Mesh(new THREE.RingGeometry(0.92, 0.96, 64), rippleMat)
    this.floorRipple.rotation.x = -Math.PI / 2
    this.floorRipple.position.set(0, -1.40, 0)
    this.stageRoot.add(this.floorRipple)

    this.ribbonL = new MotionRibbon(20, 0.09, 0x93c5fd)
    this.ribbonR = new MotionRibbon(20, 0.09, 0xffffff)
    this.scene.add(this.ribbonL.mesh, this.ribbonR.mesh)

    this.motePositions = new Float32Array(this.MAX_MOTES * 3)
    this.moteAlphas = new Float32Array(this.MAX_MOTES)
    this.moteSizes = new Float32Array(this.MAX_MOTES)
    this.moteGeo = new THREE.BufferGeometry()
    this.moteGeo.setAttribute('position', new THREE.BufferAttribute(this.motePositions, 3))
    this.moteGeo.setAttribute('aAlpha', new THREE.BufferAttribute(this.moteAlphas, 1))
    this.moteGeo.setAttribute('aSize', new THREE.BufferAttribute(this.moteSizes, 1))

    this.moteMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: this.moteColor },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: /* glsl */ `
        uniform float uPixelRatio;
        attribute float aAlpha;
        attribute float aSize;
        varying float vAlpha;
        void main() {
          vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * uPixelRatio / max(-mv.z, 1.0), 1.0, 9.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          if (vAlpha < 0.01) discard;
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = pow(smoothstep(0.5, 0.04, d), 1.8);
          gl_FragColor = vec4(uColor, g * vAlpha);
        }
      `,
    })
    const motePoints = new THREE.Points(this.moteGeo, this.moteMat)
    motePoints.frustumCulled = false
    this.stageRoot.add(motePoints)

    this.onResizeBound = () => this.resize()
    this.resize()
    window.addEventListener('resize', this.onResizeBound)

    this.clock.start()
    this.loop()
  }

  public triggerAction(next: RobotAction): void {
    this.action = next
    this.actionStartTime = this.clock.elapsedTime
    this.flipLandedFired = false
    this.brakeFired = false

    if (next === 'FUCK_YOU') {
      this.camZoomBoost = 0.62
      this.camShake = 0.065
      this.moteColor.setHex(0xf1f5f9)
      this.triggerFloorRipple(0xe2e8f0)
      this.spawnMotes(20, 0, -1.20, 1.9, 0.65)
    } else if (next === 'FLIP') {
      this.moteColor.setHex(0x93c5fd)
      this.triggerFloorRipple(0x93c5fd)
      this.spawnMotes(20, 0, -1.25, 1.7, 1.3)
    } else if (next === 'RUN') {
      this.moteColor.setHex(0xbae6fd)
      this.triggerFloorRipple(0x7dd3fc)
      this.spawnMotes(18, 0.15, -1.28, 2.2, 0.5)
    } else if (next === 'STRETCH') {
      this.moteColor.setHex(0xe0f2fe)
      this.spawnMotes(14, 0, -0.2, 0.55, 1.0)
    } else if (next === 'HELLO') {
      this.moteColor.setHex(0xfbcfe8)
      this.spawnMotes(14, -0.5, 0.6, 0.85, 1.0)
    }
  }

  public setFingerOffsets(offsets: PuppetFingerOffsets): void {
    this.fingers = offsets
  }

  private triggerFloorRipple(hex: number): void {
    ;(this.floorRipple.material as THREE.MeshBasicMaterial).color.setHex(hex)
    this.rippleLife = 0
  }

  private spawnMotes(count: number, ox: number, oy: number, speed: number, lift: number): void {
    for (let i = 0; i < count; i++) {
      if (this.motes.length >= this.MAX_MOTES) this.motes.shift()
      const a = Math.random() * Math.PI * 2
      const r = 0.16 + Math.random() * 0.48
      this.motes.push({
        pos: new THREE.Vector3(ox + Math.cos(a) * r, oy + (Math.random() - 0.5) * 0.24, Math.sin(a) * r),
        vel: new THREE.Vector3(
          Math.cos(a) * speed * (0.4 + Math.random() * 0.75),
          lift * (0.4 + Math.random() * 0.9),
          Math.sin(a) * speed * 0.45
        ),
        life: 0,
        maxLife: 0.65 + Math.random() * 0.5,
        size: 16 + Math.random() * 16,
      })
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
    this.moteMat.uniforms.uPixelRatio.value = pr

    const halfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) * this.camera.position.z
    const halfW = halfH * this.camera.aspect
    const stageX = this.camera.aspect < 0.9 ? 0 : -Math.min(2.25, halfW * 0.48)
    this.stageRoot.position.set(stageX, -0.22, 0)
  }

  private projectToScreen(obj: THREE.Object3D): { x: number; y: number } {
    const v = new THREE.Vector3()
    obj.getWorldPosition(v)
    v.project(this.camera)
    const w = this.canvas.clientWidth || window.innerWidth
    const h = this.canvas.clientHeight || window.innerHeight
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
    }
  }

  private loop(): void {
    if (this.disposed) return
    this.raf = requestAnimationFrame(() => this.loop())

    const dt = Math.min(this.clock.getDelta(), 0.05)
    const t = this.clock.elapsedTime
    let elapsed = Math.max(0, t - this.actionStartTime)

    const totalDur = ACTION_DURATIONS[this.action]
    if (this.action !== 'IDLE' && totalDur > 0 && elapsed >= totalDur) {
      const finished = this.action
      this.action = 'IDLE'
      this.actionStartTime = t
      elapsed = 0
      this.onActionComplete?.(finished)
    }
    const actionProgress = totalDur > 0 ? Math.min(1, elapsed / totalDur) : 0

    const sf = this.smoothFingers
    const tf = this.fingers
    const fLerp = Math.min(1, dt * 11)
    sf.headX += (tf.headX - sf.headX) * fLerp
    sf.headY += (tf.headY - sf.headY) * fLerp
    sf.leftArmY += (tf.leftArmY - sf.leftArmY) * fLerp
    sf.rightArmY += (tf.rightArmY - sf.rightArmY) * fLerp
    sf.leftLegY += (tf.leftLegY - sf.leftLegY) * fLerp
    sf.rightLegY += (tf.rightLegY - sf.rightLegY) * fLerp

    let rootX = 0, rootY = Math.sin(t * 2.2) * 0.05
    let rootRotX = 0, rootRotY = 0.14, rootRotZ = 0
    let chestRotX = 0, chestRotY = 0, chestRotZ = 0
    let headRotX = 0, headRotY = 0, headRotZ = Math.sin(t * 1.4) * 0.04
    let earTilt = 0

    let shLX = 0, shLZ = -0.34, elLX = -0.10, elLZ = 0
    let shRX = 0, shRZ = 0.34, elRX = -0.10, elRZ = 0
    let showAttitudeHand = false

    let hipLX = 0, hipLZ = -0.04, knLX = 0.06
    let hipRX = 0, hipRZ = 0.04, knRX = 0.06

    let tailY = Math.sin(t * 3.6) * 0.32
    let tailX = 0.28
    let ribbonOpacity = 0

    if (this.action === 'IDLE') {
      rootX = sf.headX * 0.38
      rootY = sf.headY * 0.36 + Math.sin(t * 2.2) * 0.05
      rootRotY = 0.14 + sf.headX * 0.34
      headRotY = sf.headX * 0.44
      headRotX = -sf.headY * 0.26
      headRotZ = -sf.headX * 0.14 + Math.sin(t * 1.6) * 0.04

      shLZ = -0.32 - Math.max(-0.35, sf.leftArmY) * 1.2
      shRZ = 0.32 + Math.max(-0.35, sf.rightArmY) * 1.2
      hipLX = -sf.leftLegY * 0.58
      hipRX = -sf.rightLegY * 0.58
    } else if (this.action === 'RUN') {
      // Lari ceria 5.5 detik penuh mengikuti audio "Rodo minggir bolo, rodo minggir!"
      const stride = elapsed * 14.8
      if (elapsed < 4.95) {
        ribbonOpacity = 0.48
        const s = Math.sin(stride)
        const c = Math.cos(stride)
        rootX = Math.sin(elapsed * 2.6) * 0.22
        rootY = Math.abs(s) * 0.26 - 0.06
        rootRotY = -0.46 + Math.sin(elapsed * 2.1) * 0.16
        rootRotX = 0.24
        chestRotY = -s * 0.22
        chestRotZ = s * 0.08
        headRotY = 0.36
        headRotX = -0.18
        earTilt = -0.38 + s * 0.08

        shLX = s * 1.05
        elLX = -0.65 - Math.max(0, s) * 0.35
        shRX = -s * 1.05
        elRX = -0.65 - Math.max(0, -s) * 0.35
        shLZ = -0.24
        shRZ = 0.24

        hipLX = -s * 0.92
        knLX = Math.max(0.08, (c + 0.5) * 0.92)
        hipRX = s * 0.92
        knRX = Math.max(0.08, (-c + 0.5) * 0.92)

        tailX = 0.02
        tailY = s * 0.42

        this.moteSpawnAccum += dt
        if (this.moteSpawnAccum > 0.09) {
          this.moteSpawnAccum = 0
          this.spawnMotes(2, rootX + 0.2, -1.30, 2.4, 0.38)
        }
      } else {
        // Rem lucu di akhir "hei hei hei!"
        const b = (elapsed - 4.95) / 0.55
        if (!this.brakeFired) {
          this.brakeFired = true
          this.triggerFloorRipple(0xbae6fd)
          this.spawnMotes(18, rootX, -1.30, 2.2, 0.55)
        }
        const ease = Math.sin(b * Math.PI)
        rootRotY = -0.46 * (1 - b) + 0.14 * b
        rootRotX = -0.18 * ease
        rootY = -0.10 * ease
        hipLX = -0.45 * ease
        hipRX = 0.32 * ease
        shLZ = -0.82 * ease - 0.30
        shRZ = 0.82 * ease + 0.30
      }
    } else if (this.action === 'FLIP') {
      if (elapsed < 0.24) {
        const f = elapsed / 0.24
        const e = Math.sin(f * Math.PI * 0.5)
        rootY = -0.26 * e
        chestRotX = 0.26 * e
        hipLX = -0.48 * e
        hipRX = -0.48 * e
        shLX = 0.85 * e
        shRX = 0.85 * e
      } else if (elapsed < 1.02) {
        ribbonOpacity = 0.62
        const f = (elapsed - 0.24) / 0.78
        rootY = Math.sin(f * Math.PI) * 1.24
        rootRotX = -f * Math.PI * 2.0
        rootRotY = 0.18 + Math.sin(f * Math.PI) * 0.24
        hipLX = -0.92
        knLX = 1.25
        hipRX = -0.92
        knRX = 1.25
        shLX = -0.78
        shRX = -0.78
        tailX = 0.58
      } else {
        if (!this.flipLandedFired) {
          this.flipLandedFired = true
          this.camShake = 0.06
          this.triggerFloorRipple(0xe0f2fe)
          this.spawnMotes(24, 0, -1.32, 2.4, 0.75)
        }
        const f = (elapsed - 1.02) / 0.48
        const absorb = Math.sin(Math.min(1, f * 1.45) * Math.PI)
        rootY = -0.22 * absorb
        rootRotX = 0
        chestRotX = 0.14 * absorb
        hipLX = -0.38 * absorb
        hipRX = -0.38 * absorb
        shLZ = -0.34 - 0.68 * absorb
        shRZ = 0.34 + 0.68 * absorb
      }
    } else if (this.action === 'STRETCH') {
      const env = Math.sin(Math.min(1, elapsed / 2.35) * Math.PI)
      rootY = 0.04 + env * 0.14
      chestRotX = -0.18 * env
      chestRotZ = Math.sin(elapsed * 2.8) * 0.10 * env
      headRotX = -0.20 * env
      earTilt = 0.22 * env

      shLZ = -0.34 - env * 2.15
      shRZ = 0.34 + env * 2.15
      elLZ = 0.22 * env
      elRZ = -0.22 * env

      hipLZ = -0.04 - 0.08 * env
      hipRZ = 0.04 + 0.08 * env
      tailY = Math.sin(elapsed * 3.8) * 0.46
    } else if (this.action === 'HELLO') {
      // Pose ikonik persis referensi! Melambai dengan paw biru terlihat manis + kepala miring imut!
      const env = Math.min(1, elapsed / 0.20) * Math.min(1, (2.20 - elapsed) / 0.26)
      rootY = Math.sin(elapsed * 4.8) * 0.07 * env
      rootRotY = 0.20 * env
      chestRotZ = -0.10 * env
      headRotZ = 0.18 * env
      headRotY = -0.12 * env

      // Angkat lengan kiri ke depan-atas agar bantalan telapak biru langit menghadap kamera!
      shLZ = -0.34 - 2.02 * env
      shLX = -0.38 * env
      elLZ = Math.sin(elapsed * 11.5) * 0.42 * env
      elLX = -0.28 * env

      shRZ = 0.36 * env
      tailY = Math.sin(elapsed * 10.0) * 0.62
    } else if (this.action === 'FUCK_YOU') {
      const snapIn = Math.min(1, elapsed / 0.14)
      const easeOut = Math.min(1, (2.25 - elapsed) / 0.24)
      const env = snapIn * easeOut
      const microBob = Math.sin(elapsed * 10.0) * 0.04 * env

      rootRotY = -0.22 * env
      chestRotY = -0.10 * env
      headRotY = 0.26 * env
      headRotZ = -0.10 * env
      earTilt = -0.24 * env

      shLZ = -0.45 * env - 0.30
      elLX = -0.45 * env

      shRX = -1.48 * env + microBob
      shRZ = 0.22 * env
      elRX = -0.18 * env
      showAttitudeHand = env > 0.35

      tailY = Math.sin(elapsed * 8.0) * 0.28
    }

    const rLerp = Math.min(1, dt * 13)
    this.robotRoot.position.x += (rootX - this.robotRoot.position.x) * rLerp
    this.robotRoot.position.y += (rootY - this.robotRoot.position.y) * rLerp
    if (this.action === 'FLIP' && elapsed >= 0.24 && elapsed < 1.02) {
      this.robotRoot.rotation.x = rootRotX
    } else {
      this.robotRoot.rotation.x += (rootRotX - this.robotRoot.rotation.x) * rLerp
    }
    this.robotRoot.rotation.y += (rootRotY - this.robotRoot.rotation.y) * rLerp
    this.robotRoot.rotation.z += (rootRotZ - this.robotRoot.rotation.z) * rLerp

    this.chestPivot.rotation.x += (chestRotX - this.chestPivot.rotation.x) * rLerp
    this.chestPivot.rotation.y += (chestRotY - this.chestPivot.rotation.y) * rLerp
    this.chestPivot.rotation.z += (chestRotZ - this.chestPivot.rotation.z) * rLerp

    this.headPivot.rotation.x += (headRotX - this.headPivot.rotation.x) * rLerp
    this.headPivot.rotation.y += (headRotY - this.headPivot.rotation.y) * rLerp
    this.headPivot.rotation.z += (headRotZ - this.headPivot.rotation.z) * rLerp

    this.earL.rotation.x += (earTilt - this.earL.rotation.x) * rLerp
    this.earR.rotation.x += (earTilt - this.earR.rotation.x) * rLerp

    this.shoulderL.rotation.x += (shLX - this.shoulderL.rotation.x) * rLerp
    this.shoulderL.rotation.z += (shLZ - this.shoulderL.rotation.z) * rLerp
    this.elbowL.rotation.x += (elLX - this.elbowL.rotation.x) * rLerp
    this.elbowL.rotation.z += (elLZ - this.elbowL.rotation.z) * rLerp

    this.shoulderR.rotation.x += (shRX - this.shoulderR.rotation.x) * rLerp
    this.shoulderR.rotation.z += (shRZ - this.shoulderR.rotation.z) * rLerp
    this.elbowR.rotation.x += (elRX - this.elbowR.rotation.x) * rLerp
    this.elbowR.rotation.z += (elRZ - this.elbowR.rotation.z) * rLerp

    this.rightNormalPaw.visible = !showAttitudeHand
    this.rightAttitudeHand.visible = showAttitudeHand
    if (showAttitudeHand) {
      this.rightAttitudeHand.rotation.set(1.52, 0.22, -0.18)
      const sc = this.rightAttitudeHand.scale.x
      this.rightAttitudeHand.scale.setScalar(sc + (1.28 - sc) * Math.min(1, dt * 18))
    } else {
      this.rightAttitudeHand.scale.setScalar(0.6)
    }

    this.hipL.rotation.x += (hipLX - this.hipL.rotation.x) * rLerp
    this.hipL.rotation.z += (hipLZ - this.hipL.rotation.z) * rLerp
    this.kneeL.rotation.x += (knLX - this.kneeL.rotation.x) * rLerp

    this.hipR.rotation.x += (hipRX - this.hipR.rotation.x) * rLerp
    this.hipR.rotation.z += (hipRZ - this.hipR.rotation.z) * rLerp
    this.kneeR.rotation.x += (knRX - this.kneeR.rotation.x) * rLerp

    this.tailPivot.rotation.y += (tailY - this.tailPivot.rotation.y) * rLerp
    this.tailPivot.rotation.x += (tailX - this.tailPivot.rotation.x) * rLerp

    const targetZoom = this.action === 'FUCK_YOU' ? 0.55 : 0
    this.camZoomBoost += (targetZoom - this.camZoomBoost) * Math.min(1, dt * 7)
    this.camShake *= Math.pow(0.015, dt)
    this.camera.position.z = 9.4 - this.camZoomBoost
    this.camera.position.x = (Math.random() - 0.5) * this.camShake
    this.camera.position.y = 0.24 + (Math.random() - 0.5) * this.camShake

    this.vinylFace.draw(this.action, t, elapsed)

    const jumpH = Math.max(0, this.robotRoot.position.y)
    const shScale = Math.max(0.45, 1.0 - jumpH * 0.34)
    this.contactShadow.scale.setScalar(shScale)
    this.contactShadow.position.x = this.robotRoot.position.x
    ;(this.contactShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.18, 0.65 - jumpH * 0.34)

    if (this.rippleLife < 1.0) {
      this.rippleLife = Math.min(1.0, this.rippleLife + dt * 1.9)
      const ease = 1 - Math.pow(1 - this.rippleLife, 3)
      this.floorRipple.scale.setScalar(0.55 + ease * 1.65)
      ;(this.floorRipple.material as THREE.MeshBasicMaterial).opacity = (1 - this.rippleLife) * 0.5
    } else {
      ;(this.floorRipple.material as THREE.MeshBasicMaterial).opacity = 0
    }

    for (let i = this.motes.length - 1; i >= 0; i--) {
      const m = this.motes[i]
      m.life += dt
      if (m.life >= m.maxLife) {
        this.motes.splice(i, 1)
        continue
      }
      m.vel.multiplyScalar(Math.pow(0.28, dt))
      m.pos.addScaledVector(m.vel, dt)
    }
    this.moteAlphas.fill(0)
    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i]
      this.motePositions[i * 3] = m.pos.x
      this.motePositions[i * 3 + 1] = m.pos.y
      this.motePositions[i * 3 + 2] = m.pos.z
      this.moteAlphas[i] = Math.sin((m.life / m.maxLife) * Math.PI) * 0.72
      this.moteSizes[i] = m.size
    }
    ;(this.moteGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true
    ;(this.moteGeo.attributes.aAlpha as THREE.BufferAttribute).needsUpdate = true
    ;(this.moteGeo.attributes.aSize as THREE.BufferAttribute).needsUpdate = true

    this.scene.updateMatrixWorld(true)

    const footLWorld = new THREE.Vector3()
    const footRWorld = new THREE.Vector3()
    this.jointFootL.getWorldPosition(footLWorld)
    this.jointFootR.getWorldPosition(footRWorld)
    this.ribbonL.pushPoint(footLWorld, ribbonOpacity)
    this.ribbonR.pushPoint(footRWorld, ribbonOpacity)

    this.renderer.render(this.scene, this.camera)

    if (this.onFrame) {
      this.onFrame({
        head: this.projectToScreen(this.jointHead),
        headTop: this.projectToScreen(this.jointHeadTop),
        leftHand: this.projectToScreen(this.jointHandL),
        rightHand: this.projectToScreen(this.jointHandR),
        leftFoot: this.projectToScreen(this.jointFootL),
        rightFoot: this.projectToScreen(this.jointFootR),
        rootX: this.robotRoot.position.x,
        rootY: this.robotRoot.position.y,
        rotDeg: Math.round(THREE.MathUtils.radToDeg(this.robotRoot.rotation.x) % 360),
        actionProgress,
      })
    }
  }

  public dispose(): void {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.onResizeBound)
    this.vinylFace.dispose()
    this.shadowTex.dispose()
    this.texturesToDispose.forEach((tex) => tex.dispose())
    this.ribbonL.dispose()
    this.ribbonR.dispose()
    this.moteGeo.dispose()
    this.moteMat.dispose()
    this.envRT.dispose()
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose()
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
        else obj.material.dispose()
      }
    })
    this.renderer.dispose()
  }
}
