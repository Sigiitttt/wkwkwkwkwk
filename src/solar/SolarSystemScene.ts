import * as THREE from 'three'
import { PlanetConfig } from './types'
import { SolarTextureGenerator } from './textures'
import { SpaceObjects } from './spaceObjects'
import { SpaceBackdrop } from './spaceBackdrop'
import { BlackHole } from './blackHole'
import { EarthAtmosphere } from './earthAtmosphere'
import { PlanetCutaway } from './planetCutaway'
import {
  COSMIC_SCALE_STOPS,
  CosmicScaleId,
  MAX_COSMIC_ZOOM_LEVEL,
  MilkyWayScaleRig,
  scaleIdFromZoomLevel,
} from './milkyWayScale'
import { SOLAR_LESSON_MAP } from './solarLessons'
import { SOLAR_INTERACTION_CONFIG, SOLAR_QUALITY } from '@/config/interaction'

export type CosmicScale = CosmicScaleId

export interface SolarSceneCallbacks {
  onHover?: (planet: string | null) => void
  onFocus?: (planet: string | null) => void
  onScaleChange?: (scale: CosmicScaleId) => void
  onZoomLevelChange?: (zoomLevel: number) => void
  onOriginScreenMove?: (x: number, y: number, visible: boolean) => void
}

interface SelectableTarget {
  id: string
  mesh?: THREE.Mesh
  extraHide?: THREE.Object3D[]
  radius: number
  focusDistance: number
  focusPitch?: number
  cosmicZoomLevel?: number
  surfaceMap: THREE.Texture | null
  baseColor: THREE.Color
  isZone?: boolean
  getWorldPos: (out: THREE.Vector3) => void
}

const DEFAULT_SOLAR_ZOOM_LEVEL = (SOLAR_INTERACTION_CONFIG.BASELINE_CAMERA_DISTANCE - 24) / 116 // ~0.345

function distFromZoomLevel(z: number): number {
  if (z <= 1.0) {
    return THREE.MathUtils.clamp(24 + z * 116, SOLAR_INTERACTION_CONFIG.MIN_ZOOM, 140)
  }
  return 140
}

function zoomLevelFromDist(d: number): number {
  return THREE.MathUtils.clamp((d - 24) / 116, -0.09, 1.0)
}

function createProceduralBodyTexture(
  kind: 'moon' | 'europa' | 'titan' | 'pluto'
): THREE.CanvasTexture {
  const G = SolarTextureGenerator
  const W = 256
  const H = 128
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(W, H)

  for (let y = 0; y < H; y++) {
    const lat = (0.5 - (y + 0.5) / H) * Math.PI
    const cl = Math.cos(lat)
    const py = Math.sin(lat)
    for (let x = 0; x < W; x++) {
      const lon = ((x + 0.5) / W) * Math.PI * 2
      const px = cl * Math.cos(lon)
      const pz = cl * Math.sin(lon)
      const i = (y * W + x) * 4

      if (kind === 'moon') {
        const maria = G.smoothstep(0.46, 0.62, G.fbm3(px * 2.1 + 4, py * 2.1, pz * 2.1, 4))
        const craters = Math.max(0, G.fbm3(px * 11 + 2, py * 11, pz * 11, 3) - 0.58) * 90
        const fine = G.fbm3(px * 22, py * 22, pz * 22, 2) * 28
        const base = 176 - maria * 72 - craters + fine
        const v = Math.max(42, Math.min(242, base))
        img.data[i] = v
        img.data[i + 1] = v * 0.99
        img.data[i + 2] = v * 0.97
      } else if (kind === 'europa') {
        const ice = G.fbm3(px * 3.2 + 9, py * 3.2, pz * 3.2, 4)
        const crack1 = Math.abs(G.fbm3(px * 6.5 + 1.3, py * 6.5, pz * 6.5, 3) - 0.5)
        const crack2 = Math.abs(G.fbm3(px * 9.5 - 4.1, py * 9.5 + 2, pz * 9.5, 2) - 0.5)
        const lineae = Math.max(
          1 - G.smoothstep(0.0, 0.045, crack1),
          (1 - G.smoothstep(0.0, 0.035, crack2)) * 0.75
        )
        const rgb = G.mixRgb([218, 234, 245], [156, 102, 74], lineae * 0.78)
        const shade = 0.88 + ice * 0.18
        img.data[i] = Math.min(255, rgb[0] * shade)
        img.data[i + 1] = Math.min(255, rgb[1] * shade)
        img.data[i + 2] = Math.min(255, rgb[2] * shade)
      } else if (kind === 'titan') {
        const band = G.fbm3(px * 2.2, py * 5.5 + 3, pz * 2.2, 4)
        const eqDunes =
          Math.exp(-py * py * 14) * G.smoothstep(0.45, 0.65, G.fbm3(px * 4, py * 4, pz * 4, 3))
        const northHood = G.smoothstep(0.45, 0.85, py) * 0.25
        let rgb = G.mixRgb([218, 152, 58], [244, 192, 98], band)
        rgb = G.mixRgb(rgb, [142, 94, 42], eqDunes * 0.45 + northHood)
        img.data[i] = rgb[0]
        img.data[i + 1] = rgb[1]
        img.data[i + 2] = rgb[2]
      } else {
        const n = G.fbm3(px * 3.0 + 7, py * 3.0, pz * 3.0, 5)
        const heartL = Math.exp(
          -((px - 0.78) ** 2 * 9 + (py - 0.06) ** 2 * 11 + (pz + 0.18) ** 2 * 9)
        )
        const heartR = Math.exp(
          -((px - 0.74) ** 2 * 10 + (py - 0.12) ** 2 * 12 + (pz - 0.22) ** 2 * 10)
        )
        const heart = Math.min(1, (heartL + heartR) * 1.25)
        const cthulhu =
          Math.exp(-((py + 0.15) ** 2 * 10)) * G.smoothstep(0.48, 0.7, n) * (1 - heart)
        let rgb = G.mixRgb([168, 138, 118], [212, 188, 168], n)
        rgb = G.mixRgb(rgb, [88, 52, 42], cthulhu * 0.75)
        rgb = G.mixRgb(rgb, [246, 240, 232], G.smoothstep(0.22, 0.65, heart))
        img.data[i] = rgb[0]
        img.data[i + 1] = rgb[1]
        img.data[i + 2] = rgb[2]
      }
      img.data[i + 3] = 255
    }
  }

  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export class SolarSystemScene {
  private container: HTMLElement
  private renderer: THREE.WebGLRenderer | null = null
  private scene: THREE.Scene
  /** Root container for the entire Solar System + Kuiper Belt so it scales down cleanly in Powers-of-Ten zoom! */
  private solarRoot = new THREE.Group()
  private camera: THREE.PerspectiveCamera
  private clock: THREE.Clock
  private animationFrameId: number | null = null
  private isDisposed = false

  public interactive = false

  // Scene Objects
  private sunMesh: THREE.Mesh | null = null
  private sunTexture: THREE.CanvasTexture | null = null
  private sunInnerCorona: THREE.Mesh | null = null
  private sunMidCorona: THREE.Mesh | null = null
  private sunOuterCorona: THREE.Mesh | null = null
  private sunLight: THREE.PointLight | null = null
  private earthCloudsMesh: THREE.Mesh | null = null
  private earthMoonMesh: THREE.Mesh | null = null
  private moonTexture: THREE.CanvasTexture | null = null
  private moonAngle = 0.6
  private plutoCharonMesh: THREE.Mesh | null = null
  private charonAngle = 0
  private europaMesh: THREE.Mesh | null = null
  private europaTexture: THREE.CanvasTexture | null = null
  private titanMesh: THREE.Mesh | null = null
  private titanTexture: THREE.CanvasTexture | null = null

  private highlightGroup: THREE.Group | null = null
  private highlightInner: THREE.Mesh | null = null
  private highlightOuter: THREE.Group | null = null
  private highlightMats: THREE.MeshBasicMaterial[] = []
  private orbitLineMats: THREE.LineBasicMaterial[] = []
  private beaconRings: {
    mesh: THREE.Mesh
    getPos: (out: THREE.Vector3) => void
    baseScale: number
  }[] = []

  private spaceObjects: SpaceObjects | null = null
  private backdrop: SpaceBackdrop | null = null
  private blackHole: BlackHole | null = null
  private earthAtmosphere: EarthAtmosphere | null = null
  private cutaway: PlanetCutaway | null = null
  private milkyWayRig: MilkyWayScaleRig | null = null

  // 3D Cutaway State
  private cutawayEnabled = false
  private cutawayHiddenId: string | null = null

  // Earth uniforms
  private earthUniforms = {
    uSunView: { value: new THREE.Vector3() },
    uLights: { value: null as THREE.Texture | null },
    uCloud: { value: null as THREE.Texture | null },
    uCloudShift: { value: 0 },
  }

  private planets: {
    config: PlanetConfig
    mesh: THREE.Mesh
    texture: THREE.Texture | null
    holder: THREE.Group
    orbitGroup: THREE.Group
    currentAngle: number
  }[] = []

  // Selectable Registry (23 verified objects & cosmic scales)
  private targets = new Map<string, SelectableTarget>()
  private discreteHitMeshes: THREE.Mesh[] = []
  private solarZoneHitMeshes: THREE.Mesh[] = []

  // Camera & Continuous 7-Octave Zoom State
  private readonly NORMAL_YAW = 0.28
  private readonly NORMAL_PITCH = 0.28

  private targetCameraRotation = { x: 0.28, y: 0.28 }
  private currentCameraRotation = { x: 0.28, y: 0.28 }
  private currentZoomLevel = DEFAULT_SOLAR_ZOOM_LEVEL
  private targetZoomLevel = DEFAULT_SOLAR_ZOOM_LEVEL
  private cameraDistance = 90
  private targetCameraDistance: number = SOLAR_INTERACTION_CONFIG.BASELINE_CAMERA_DISTANCE
  private baseLookAt = new THREE.Vector3(0, 0, 0)
  private currentLookAt = new THREE.Vector3(0, 0, 0)
  private swayT = 0
  private reportedScale: CosmicScaleId = 'solar'
  private reportedZoom = -1

  // Drag State
  private isDragging = false
  private didDrag = false
  private pointerDownX = 0
  private pointerDownY = 0
  private lastPointerX = 0
  private lastPointerY = 0

  // Focus State
  private focusState: 'OFF' | 'FOCUSING' | 'FOCUSED' | 'UNFOCUSING' = 'OFF'
  private focusPlanetName: string | null = null
  private preFocusZoomLevel = DEFAULT_SOLAR_ZOOM_LEVEL
  private focusTargetDistance = 0
  private focusTargetLookAt = new THREE.Vector3(0, 0, 0)
  private focusTimeScale = 1

  private formationProgress = 0

  // Raycasting
  private raycaster = new THREE.Raycaster()
  private mouseCoords = new THREE.Vector2(-999, -999)
  private tempWorldPos = new THREE.Vector3()
  private projVec = new THREE.Vector3()
  private hoveredPlanetName: string | null = null
  private callbacks: SolarSceneCallbacks

  constructor(container: HTMLElement, callbacks: SolarSceneCallbacks = {}) {
    this.container = container
    this.callbacks = callbacks
    this.scene = new THREE.Scene()
    this.scene.add(this.solarRoot)
    this.clock = new THREE.Clock()

    const width = container.clientWidth || window.innerWidth
    const height = container.clientHeight || window.innerHeight

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 5000)
    this.updateCameraPosition()

    this.scene.background = new THREE.Color(0x03050a)
    this.scene.fog = new THREE.FogExp2(0x04060d, 0.0014)

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
      this.renderer.setSize(width, height)
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping
      this.renderer.toneMappingExposure = 1.4
      if (SOLAR_QUALITY.SHADOWS) {
        this.renderer.shadowMap.enabled = true
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
      }
      this.container.appendChild(this.renderer.domElement)
    } catch (err) {
      console.error('[SolarSystemScene] Failed to create WebGLRenderer:', err)
      return
    }

    const pr = this.renderer.getPixelRatio()
    this.initLighting()
    this.backdrop = new SpaceBackdrop(this.scene, pr)
    this.initSun()
    this.blackHole = new BlackHole(this.solarRoot, new THREE.Vector3(-76, 17, -62))
    this.milkyWayRig = new MilkyWayScaleRig(this.scene, this.solarRoot, pr)
    this.initPlanets()
    this.initHighlightRing()
    this.cutaway = new PlanetCutaway(this.scene)
    this.registerAllTargets()

    window.addEventListener('resize', this.onResize)
    window.addEventListener('keydown', this.onKeyDown)
    this.container.addEventListener('pointerdown', this.onPointerDown)
    this.container.addEventListener('pointermove', this.onPointerMove)
    this.container.addEventListener('pointerup', this.onPointerUp)
    this.container.addEventListener('pointercancel', this.onPointerCancel)
    this.container.addEventListener('wheel', this.onWheel, { passive: false })

    this.startLoop()
  }

  private initLighting() {
    const ambientLight = new THREE.AmbientLight(0x475569, 1.0)
    this.scene.add(ambientLight)

    const hemisphereLight = new THREE.HemisphereLight(0x64748b, 0x1e293b, 0.6)
    this.scene.add(hemisphereLight)

    this.sunLight = new THREE.PointLight(0xfff7ed, 8.0, 850, 0.45)
    this.sunLight.position.set(0, 0, 0)
    this.solarRoot.add(this.sunLight)
  }

  private initSun() {
    this.sunTexture = SolarTextureGenerator.createSunTexture()
    const sunGeometry = new THREE.SphereGeometry(3.0, 36, 36)
    const sunMaterial = new THREE.MeshBasicMaterial({
      map: this.sunTexture,
      color: 0xffffff,
    })
    this.sunMesh = new THREE.Mesh(sunGeometry, sunMaterial)
    this.sunMesh.name = 'Matahari'
    this.solarRoot.add(this.sunMesh)

    const innerCoronaGeo = new THREE.SphereGeometry(3.5, 32, 32)
    const innerCoronaMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.55,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    })
    this.sunInnerCorona = new THREE.Mesh(innerCoronaGeo, innerCoronaMat)
    this.sunMesh.add(this.sunInnerCorona)

    const midCoronaGeo = new THREE.SphereGeometry(4.2, 32, 32)
    const midCoronaMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.35,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    })
    this.sunMidCorona = new THREE.Mesh(midCoronaGeo, midCoronaMat)
    this.sunMesh.add(this.sunMidCorona)

    const outerCoronaGeo = new THREE.SphereGeometry(5.2, 32, 32)
    const outerCoronaMat = new THREE.MeshBasicMaterial({
      color: 0xea580c,
      transparent: true,
      opacity: 0.2,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    })
    this.sunOuterCorona = new THREE.Mesh(outerCoronaGeo, outerCoronaMat)
    this.sunMesh.add(this.sunOuterCorona)
  }

  private addSubtleOrbitRing(distance: number, inclination = 0, opacity = 0.11, color = 0x7dd3fc) {
    const segs = 128
    const pts: THREE.Vector3[] = []
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2
      pts.push(new THREE.Vector3(Math.cos(a) * distance, 0, Math.sin(a) * distance))
    }
    const mat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
    })
    mat.userData.baseOpacity = opacity
    this.orbitLineMats.push(mat)
    const loop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), mat)
    loop.rotation.x = inclination
    this.solarRoot.add(loop)
  }

  private addBeaconReticle(
    getPos: (out: THREE.Vector3) => void,
    baseScale: number,
    color = 0x7dd3fc
  ) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1.0, 32),
      new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    this.scene.add(ring)
    this.beaconRings.push({ mesh: ring, getPos, baseScale })
  }

  private initPlanets() {
    const mercuryTexture = SolarTextureGenerator.createMercuryTexture()
    const venusTexture = SolarTextureGenerator.createVenusTexture()
    const earthTexture = SolarTextureGenerator.createEarthTexture()
    const cloudTexture = SolarTextureGenerator.createCloudTexture()
    const marsTexture = SolarTextureGenerator.createMarsTexture()
    const jupiterTexture = SolarTextureGenerator.createJupiterTexture()
    const saturnTexture = SolarTextureGenerator.createSaturnTexture()
    const saturnRingTexture = SolarTextureGenerator.createSaturnRingTexture()
    const uranusTexture = SolarTextureGenerator.createUranusTexture()
    const neptuneTexture = SolarTextureGenerator.createNeptuneTexture()
    const plutoTexture = createProceduralBodyTexture('pluto')
    this.moonTexture = createProceduralBodyTexture('moon')
    this.europaTexture = createProceduralBodyTexture('europa')
    this.titanTexture = createProceduralBodyTexture('titan')

    const allPlanets: (PlanetConfig & {
      texture?: THREE.CanvasTexture
      ringTexture?: THREE.CanvasTexture
    })[] = [
      {
        name: 'Merkurius',
        radius: 1.1,
        distance: 9.2,
        orbitalSpeed: 1.15,
        rotationSpeed: 0.5,
        color: 0xffffff,
        texture: mercuryTexture,
        roughness: 0.85,
        metalness: 0.1,
        inclination: 0.1,
        initialPhase: -0.4,
      },
      {
        name: 'Venus',
        radius: 1.5,
        distance: 14.5,
        orbitalSpeed: 0.9,
        rotationSpeed: 0.3,
        color: 0xffffff,
        texture: venusTexture,
        roughness: 0.75,
        metalness: 0.1,
        inclination: -0.05,
        initialPhase: 1.2,
      },
      {
        name: 'Bumi',
        radius: 1.85,
        distance: 20.5,
        orbitalSpeed: 0.7,
        rotationSpeed: 1.0,
        color: 0xffffff,
        texture: earthTexture,
        roughness: 0.5,
        metalness: 0.1,
        inclination: 0.0,
        initialPhase: 0.5,
      },
      {
        name: 'Mars',
        radius: 1.4,
        distance: 27.5,
        orbitalSpeed: 0.55,
        rotationSpeed: 0.9,
        color: 0xffffff,
        texture: marsTexture,
        roughness: 0.8,
        metalness: 0.05,
        inclination: 0.05,
        initialPhase: 3.8,
      },
      {
        name: 'Jupiter',
        radius: 4.2,
        distance: 36.5,
        orbitalSpeed: 0.36,
        rotationSpeed: 1.5,
        color: 0xffffff,
        texture: jupiterTexture,
        roughness: 0.6,
        metalness: 0.1,
        inclination: -0.03,
        initialPhase: 2.4,
      },
      {
        name: 'Saturnus',
        radius: 3.45,
        distance: 48.0,
        orbitalSpeed: 0.26,
        rotationSpeed: 1.3,
        color: 0xffffff,
        texture: saturnTexture,
        roughness: 0.65,
        metalness: 0.1,
        hasRing: true,
        ringInnerRadius: 4.3,
        ringOuterRadius: 9.3,
        ringTexture: saturnRingTexture,
        inclination: 0.07,
        initialPhase: -1.2,
      },
      {
        name: 'Uranus',
        radius: 2.3,
        distance: 60.0,
        orbitalSpeed: 0.18,
        rotationSpeed: 0.8,
        color: 0xffffff,
        texture: uranusTexture,
        roughness: 0.5,
        metalness: 0.1,
        inclination: -0.04,
        initialPhase: 1.0,
      },
      {
        name: 'Neptunus',
        radius: 2.2,
        distance: 72.0,
        orbitalSpeed: 0.14,
        rotationSpeed: 0.75,
        color: 0xffffff,
        texture: neptuneTexture,
        roughness: 0.5,
        metalness: 0.1,
        inclination: 0.04,
        initialPhase: 3.2,
      },
      {
        name: 'Pluto',
        radius: 0.92,
        distance: 84.5,
        orbitalSpeed: 0.095,
        rotationSpeed: 0.45,
        color: 0xffffff,
        texture: plutoTexture,
        roughness: 0.78,
        metalness: 0.05,
        inclination: 0.24,
        initialPhase: -2.1,
      },
    ]

    allPlanets.forEach((p) => {
      this.addPlanet(p, cloudTexture)
      this.addSubtleOrbitRing(
        p.distance,
        p.inclination || 0,
        p.name === 'Pluto' ? 0.16 : 0.09,
        p.name === 'Pluto' ? 0xc4b5fd : 0x7dd3fc
      )
    })

    this.spaceObjects = new SpaceObjects(this.solarRoot)
    const byName = (n: string) => this.planets.find((p) => p.config.name === n)?.holder
    const earth = byName('Bumi')
    if (earth) this.spaceObjects.attachSatellite(earth, 2.7)

    const jupiter = byName('Jupiter')
    if (jupiter) {
      const jMoons = this.spaceObjects.attachMoons(jupiter, [
        { radius: 0.32, color: 0xe6c86a, orbit: 5.6, speed: 1.25 },
        {
          name: 'Europa',
          radius: 0.38,
          color: 0xdbeafe,
          orbit: 7.0,
          speed: 0.85,
          phase: 1.1,
          texture: this.europaTexture,
        },
        { radius: 0.5, color: 0x9a8f80, orbit: 8.7, speed: 0.55 },
        { radius: 0.44, color: 0x5b5148, orbit: 10.4, speed: 0.36 },
      ])
      this.europaMesh = jMoons[1] ?? null
    }

    const saturn = byName('Saturnus')
    if (saturn) {
      const sMoons = this.spaceObjects.attachMoons(saturn, [
        {
          name: 'Titan',
          radius: 0.54,
          color: 0xf59e0b,
          orbit: 12.2,
          speed: 0.42,
          phase: 0.8,
          texture: this.titanTexture,
          atmosphereColor: 0xfbbf24,
        },
      ])
      this.titanMesh = sMoons[0] ?? null
    }
  }

  public addPlanet(
    config: PlanetConfig & { texture?: THREE.CanvasTexture; ringTexture?: THREE.CanvasTexture },
    cloudTexture?: THREE.CanvasTexture
  ) {
    const orbitGroup = new THREE.Group()
    orbitGroup.rotation.x = config.inclination || 0
    this.solarRoot.add(orbitGroup)

    const planetGeo = new THREE.SphereGeometry(config.radius, 32, 32)
    const planetMat = new THREE.MeshStandardMaterial({
      color: config.color,
      map: config.texture || null,
      emissive: new THREE.Color(config.color || 0xffffff),
      emissiveIntensity: 0.08,
      roughness: config.roughness ?? 0.65,
      metalness: config.metalness ?? 0.1,
    })
    const planetMesh = new THREE.Mesh(planetGeo, planetMat)
    planetMesh.name = config.name
    planetMesh.castShadow = SOLAR_QUALITY.SHADOWS
    planetMesh.receiveShadow = SOLAR_QUALITY.SHADOWS

    const AXIAL_TILT: Record<string, [number, number]> = {
      Merkurius: [0, 0.03],
      Venus: [0, 3.096],
      Bumi: [0, 0.409],
      Mars: [0, 0.44],
      Jupiter: [0, 0.055],
      Saturnus: [0.466, 0],
      Uranus: [0, 1.71],
      Neptunus: [0, 0.494],
      Pluto: [0, 2.09],
    }
    const [tiltX, tiltZ] = AXIAL_TILT[config.name] ?? [0, 0]
    const holder = new THREE.Group()
    holder.rotation.set(tiltX, 0, tiltZ)
    holder.position.set(config.distance, 0, 0)
    holder.add(planetMesh)
    orbitGroup.add(holder)

    if (config.name === 'Pluto') {
      const plutoHit = new THREE.Mesh(
        new THREE.SphereGeometry(2.2, 12, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      )
      plutoHit.name = 'Pluto'
      planetMesh.add(plutoHit)

      this.plutoCharonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 20, 16),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 })
      )
      this.plutoCharonMesh.position.set(2.3, 0, 0)
      holder.add(this.plutoCharonMesh)
    }

    if (config.name === 'Bumi' && cloudTexture) {
      planetMat.bumpMap = SolarTextureGenerator.createEarthBumpTexture()
      planetMat.bumpScale = 2.2
      planetMat.emissive.set(0x1d4ed8)
      planetMat.roughness = 1
      planetMat.roughnessMap = SolarTextureGenerator.createEarthRoughnessTexture()
      planetMat.metalness = 0.05
      this.earthUniforms.uLights.value = SolarTextureGenerator.createEarthLightsTexture()
      this.earthUniforms.uCloud.value = cloudTexture
      planetMat.onBeforeCompile = (shader) => {
        shader.uniforms.uSunView = this.earthUniforms.uSunView
        shader.uniforms.uLights = this.earthUniforms.uLights
        shader.uniforms.uCloud = this.earthUniforms.uCloud
        shader.uniforms.uCloudShift = this.earthUniforms.uCloudShift
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nuniform vec3 uSunView;\nuniform sampler2D uLights;\nuniform sampler2D uCloud;\nuniform float uCloudShift;'
          )
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
            float cloudShade = texture2D(uCloud, vec2(vMapUv.x - uCloudShift, vMapUv.y)).a;
            diffuseColor.rgb *= 1.0 - cloudShade * 0.42;`
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
            float sunFacing = dot(normal, normalize(uSunView + vViewPosition));
            float nightSide = smoothstep(0.08, -0.22, sunFacing);
            totalEmissiveRadiance += texture2D(uLights, vMapUv).rgb * nightSide * 1.7;`
          )
      }
      planetMesh.geometry.dispose()
      planetMesh.geometry = new THREE.SphereGeometry(config.radius, 48, 48)

      const cloudGeo = new THREE.SphereGeometry(config.radius * 1.02, 48, 48)
      const cloudMat = new THREE.MeshStandardMaterial({
        map: cloudTexture,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        roughness: 1,
        metalness: 0,
      })
      this.earthCloudsMesh = new THREE.Mesh(cloudGeo, cloudMat)
      planetMesh.add(this.earthCloudsMesh)

      this.earthAtmosphere = new EarthAtmosphere(config.radius, this.earthUniforms.uSunView)
      planetMesh.add(this.earthAtmosphere.group)

      const moonGeo = new THREE.SphereGeometry(0.48, 24, 24)
      const moonMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.moonTexture,
        roughness: 0.9,
        emissive: new THREE.Color(0x94a3b8),
        emissiveIntensity: 0.06,
      })
      this.earthMoonMesh = new THREE.Mesh(moonGeo, moonMat)
      this.earthMoonMesh.name = 'Bulan'
      this.earthMoonMesh.position.set(3.4, 0, 0)

      const moonHit = new THREE.Mesh(
        new THREE.SphereGeometry(1.2, 12, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      )
      moonHit.name = 'Bulan'
      this.earthMoonMesh.add(moonHit)
      holder.add(this.earthMoonMesh)

      if (SOLAR_QUALITY.EARTH_HIRES) {
        SolarTextureGenerator.upgradeEarthMaps(
          (maps) => {
            planetMat.map = maps.color
            planetMat.bumpMap = maps.bump
            planetMat.roughnessMap = maps.rough
            this.earthUniforms.uLights.value = maps.lights
            const bTarget = this.targets.get('Bumi')
            if (bTarget) bTarget.surfaceMap = maps.color
            planetMat.needsUpdate = true
          },
          () => this.isDisposed
        )
      }
    }

    if (config.hasRing && config.ringInnerRadius && config.ringOuterRadius) {
      const ringGeo = new THREE.RingGeometry(
        config.ringInnerRadius,
        config.ringOuterRadius,
        96,
        8
      )
      const pos = ringGeo.attributes.position
      const uv = ringGeo.attributes.uv
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const r = Math.hypot(x, y)
        const normR =
          (r - config.ringInnerRadius) / (config.ringOuterRadius - config.ringInnerRadius)
        uv.setXY(i, normR, 0.5)
      }
      uv.needsUpdate = true

      const ringMat = new THREE.MeshStandardMaterial({
        map: config.ringTexture || null,
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        alphaTest: 0.12,
        roughness: 0.6,
        metalness: 0,
        emissive: new THREE.Color(0x2a2418),
        emissiveIntensity: 0.5,
      })
      const ringMesh = new THREE.Mesh(ringGeo, ringMat)
      ringMesh.rotation.x = Math.PI / 2
      holder.add(ringMesh)
    }

    this.planets.push({
      config,
      mesh: planetMesh,
      texture: config.texture ?? null,
      holder,
      orbitGroup,
      currentAngle: config.initialPhase ?? 0,
    })
  }

  private collectHitProxies(mesh: THREE.Mesh) {
    this.discreteHitMeshes.push(mesh)
    mesh.children.forEach((ch) => {
      if (ch instanceof THREE.Mesh && ch.name === mesh.name) {
        this.discreteHitMeshes.push(ch)
      }
    })
  }

  private registerAllTargets() {
    const cfg = SOLAR_INTERACTION_CONFIG

    if (this.sunMesh) {
      this.collectHitProxies(this.sunMesh)
      this.targets.set('Matahari', {
        id: 'Matahari',
        mesh: this.sunMesh,
        extraHide: this.sunInnerCorona ? [this.sunInnerCorona] : [],
        radius: 3.0,
        focusDistance: 13.8,
        surfaceMap: this.sunTexture,
        baseColor: new THREE.Color(0xffb03a),
        getWorldPos: (out) => out.set(0, 0, 0),
      })
    }

    for (const p of this.planets) {
      this.collectHitProxies(p.mesh)
      const extraHide: THREE.Object3D[] = []
      if (p.config.name === 'Bumi') {
        if (this.earthCloudsMesh) extraHide.push(this.earthCloudsMesh)
        if (this.earthAtmosphere) extraHide.push(this.earthAtmosphere.group)
      }
      this.targets.set(p.config.name, {
        id: p.config.name,
        mesh: p.mesh,
        extraHide,
        radius: p.config.radius,
        focusDistance: Math.max(4.6, p.config.radius * cfg.PLANET_FOCUS_DISTANCE_MULT),
        surfaceMap: p.texture,
        baseColor: new THREE.Color(0x94a3b8),
        getWorldPos: (out) => p.mesh.getWorldPosition(out),
      })
    }

    if (this.earthMoonMesh) {
      this.collectHitProxies(this.earthMoonMesh)
      const moonMesh = this.earthMoonMesh
      this.targets.set('Bulan', {
        id: 'Bulan',
        mesh: moonMesh,
        radius: 0.48,
        focusDistance: 3.1,
        surfaceMap: this.moonTexture,
        baseColor: new THREE.Color(0xcbd5e1),
        getWorldPos: (out) => moonMesh.getWorldPosition(out),
      })
    }

    if (this.europaMesh) {
      this.collectHitProxies(this.europaMesh)
      const europa = this.europaMesh
      this.targets.set('Europa', {
        id: 'Europa',
        mesh: europa,
        radius: 0.38,
        focusDistance: 2.8,
        surfaceMap: this.europaTexture,
        baseColor: new THREE.Color(0xdbeafe),
        getWorldPos: (out) => europa.getWorldPosition(out),
      })
    }

    if (this.titanMesh) {
      this.collectHitProxies(this.titanMesh)
      const titan = this.titanMesh
      this.targets.set('Titan', {
        id: 'Titan',
        mesh: titan,
        radius: 0.54,
        focusDistance: 3.4,
        surfaceMap: this.titanTexture,
        baseColor: new THREE.Color(0xf59e0b),
        getWorldPos: (out) => titan.getWorldPosition(out),
      })
    }

    if (this.spaceObjects) {
      const ceres = this.spaceObjects.ceresMesh
      const ceresMat = ceres.material as THREE.MeshStandardMaterial
      this.collectHitProxies(ceres)
      this.solarZoneHitMeshes.push(this.spaceObjects.asteroidHitMesh)
      this.targets.set('Sabuk Asteroid', {
        id: 'Sabuk Asteroid',
        mesh: ceres,
        radius: 0.66,
        focusDistance: 4.3,
        surfaceMap: ceresMat.map,
        baseColor: new THREE.Color(0xa8a29e),
        getWorldPos: (out) => ceres.getWorldPosition(out),
      })
      this.addBeaconReticle((out) => ceres.getWorldPosition(out), 1.45, 0xd6d3d1)

      const cometCore = this.spaceObjects.cometCoreMesh
      this.discreteHitMeshes.push(cometCore, this.spaceObjects.cometHitMesh)
      this.targets.set('Komet', {
        id: 'Komet',
        mesh: cometCore,
        radius: 0.64,
        focusDistance: 4.8,
        surfaceMap: null,
        baseColor: new THREE.Color(0x93c5fd),
        getWorldPos: (out) => cometCore.getWorldPosition(out),
      })
      this.addBeaconReticle((out) => cometCore.getWorldPosition(out), 1.75, 0x93c5fd)
    }

    if (this.blackHole) {
      const bh = this.blackHole
      this.discreteHitMeshes.push(bh.hitMesh)
      this.targets.set('Sagittarius A*', {
        id: 'Sagittarius A*',
        radius: bh.horizonRadius,
        focusDistance: 24.0,
        surfaceMap: null,
        baseColor: new THREE.Color(0xf97316),
        getWorldPos: (out) => bh.group.getWorldPosition(out),
      })
      this.addBeaconReticle((out) => bh.group.getWorldPosition(out), 14.5, 0xfb923c)
    }

    if (this.milkyWayRig) {
      this.solarZoneHitMeshes.push(this.milkyWayRig.kuiperHitMesh)
      this.targets.set('Sabuk Kuiper', {
        id: 'Sabuk Kuiper',
        radius: 89,
        focusDistance: cfg.KUIPER_CAMERA_DISTANCE,
        focusPitch: 0.44,
        surfaceMap: null,
        baseColor: new THREE.Color(0x7dd3fc),
        isZone: true,
        getWorldPos: (out) => out.set(0, 0, 0),
      })
    }

    // Macro Cosmic Hierarchy Levels (Octaves 1..6: Oort -> Milky Way -> Local Group -> Laniakea -> Cosmic Web -> Observable Universe)
    const macroLessons = [
      { id: 'Awan Oort & Alpha Centauri', z: 1.6, pitch: 0.34 },
      { id: 'Bima Sakti', z: 2.65, pitch: 0.54 },
      { id: 'Grup Lokal & Andromeda', z: 3.65, pitch: 0.38 },
      { id: 'Supergugus Laniakea', z: 4.65, pitch: 0.42 },
      { id: 'Jaring Kosmik', z: 5.65, pitch: 0.36 },
      { id: 'Alam Semesta Teramati', z: 6.5, pitch: 0.30 },
    ]
    for (const m of macroLessons) {
      this.targets.set(m.id, {
        id: m.id,
        radius: 75,
        focusDistance: 140,
        focusPitch: m.pitch,
        cosmicZoomLevel: m.z,
        surfaceMap: null,
        baseColor: new THREE.Color(0x7dd3fc),
        isZone: true,
        getWorldPos: (out) => out.set(0, 0, 0),
      })
    }
  }

  private initHighlightRing() {
    const group = new THREE.Group()
    this.highlightMats = []

    const innerGeo = new THREE.RingGeometry(1.2, 1.24, 64)
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x5cd6ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    this.highlightInner = new THREE.Mesh(innerGeo, innerMat)
    this.highlightMats.push(innerMat)
    group.add(this.highlightInner)

    const outer = new THREE.Group()
    const segColors = [0x38bdf8, 0xe0f2fe, 0x38bdf8, 0x7dd3fc]
    for (let i = 0; i < 4; i++) {
      const arcGeo = new THREE.RingGeometry(1.38, 1.42, 24, 1, (i * Math.PI) / 2, Math.PI * 0.3)
      const arcMat = new THREE.MeshBasicMaterial({
        color: segColors[i],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
      this.highlightMats.push(arcMat)
      outer.add(new THREE.Mesh(arcGeo, arcMat))
    }
    this.highlightOuter = outer
    group.add(outer)

    this.highlightGroup = group
    this.scene.add(group)
  }

  // ------------------------------------------------------------------ 3D Cutaway & Multi-Scale Controls

  private restoreCutawayHiddenBody() {
    if (!this.cutawayHiddenId) return
    const prev = this.targets.get(this.cutawayHiddenId)
    if (prev) {
      if (prev.mesh) prev.mesh.visible = true
      prev.extraHide?.forEach((o) => {
        o.visible = true
      })
    }
    this.cutawayHiddenId = null
  }

  private syncCutaway() {
    this.restoreCutawayHiddenBody()
    if (!this.cutaway) return
    if (!this.cutawayEnabled || !this.focusPlanetName) {
      this.cutaway.hide()
      return
    }
    const lesson = SOLAR_LESSON_MAP[this.focusPlanetName]
    const target = this.targets.get(this.focusPlanetName)
    if (!lesson || !target || lesson.cutawayKind === 'structure') {
      this.cutaway.hide()
      return
    }

    target.getWorldPos(this.tempWorldPos)
    if (lesson.cutawayKind === 'sphere' && target.mesh) {
      target.mesh.visible = false
      target.extraHide?.forEach((o) => {
        o.visible = false
      })
      this.cutawayHiddenId = this.focusPlanetName
    }
    this.cutaway.configure(
      lesson,
      target.radius,
      target.surfaceMap,
      target.baseColor,
      this.camera.position,
      this.tempWorldPos
    )
  }

  public setCutaway(enabled: boolean) {
    if (this.cutawayEnabled === enabled) return
    this.cutawayEnabled = enabled
    this.syncCutaway()
  }

  public setZoomLevel(level: number) {
    const clamped = THREE.MathUtils.clamp(level, 0, MAX_COSMIC_ZOOM_LEVEL)
    if (this.focusPlanetName !== null) {
      this.cutawayEnabled = false
      this.restoreCutawayHiddenBody()
      this.cutaway?.hide()
      this.focusPlanetName = null
      this.focusState = 'OFF'
      this.callbacks.onFocus?.(null)
    }
    this.targetZoomLevel = clamped
    this.preFocusZoomLevel = clamped
  }

  public setCosmicScale(scaleId: CosmicScaleId) {
    const stop = COSMIC_SCALE_STOPS.find((s) => s.id === scaleId)
    if (!stop) return
    this.setZoomLevel(stop.zoomLevel)
    if (scaleId === 'galaxy') this.targetCameraRotation.x = 0.52
    else if (scaleId === 'solar') this.targetCameraRotation.x = this.NORMAL_PITCH
    else this.targetCameraRotation.x = 0.36
  }

  // ------------------------------------------------------------------ Focus Controls

  public focusPlanet(name: string) {
    const target = this.targets.get(name)
    if (!target) return

    if (this.focusState === 'OFF') {
      this.preFocusZoomLevel = this.targetZoomLevel
    }
    this.focusPlanetName = name
    this.focusState = 'FOCUSING'
    this.focusTargetDistance = target.focusDistance

    if (target.cosmicZoomLevel !== undefined) {
      this.targetZoomLevel = target.cosmicZoomLevel
    } else {
      // Dive smoothly back into Solar System scale!
      this.targetZoomLevel = zoomLevelFromDist(target.focusDistance)
    }

    if (target.focusPitch !== undefined) {
      this.targetCameraRotation.x = target.focusPitch
    }
    this.syncCutaway()
    this.callbacks.onFocus?.(name)
  }

  public clearFocus() {
    if (this.focusState === 'OFF' && this.focusPlanetName === null) return
    const wasMacro =
      this.focusPlanetName !== null &&
      this.targets.get(this.focusPlanetName)?.cosmicZoomLevel !== undefined
    this.cutawayEnabled = false
    this.restoreCutawayHiddenBody()
    this.cutaway?.hide()
    this.focusPlanetName = null
    if (wasMacro) {
      this.focusState = 'OFF'
    } else {
      this.targetZoomLevel = Math.min(1.0, Math.max(DEFAULT_SOLAR_ZOOM_LEVEL, this.preFocusZoomLevel))
      this.focusState = 'UNFOCUSING'
    }
    this.callbacks.onFocus?.(null)
  }

  public resetView() {
    this.cutawayEnabled = false
    this.restoreCutawayHiddenBody()
    this.cutaway?.hide()
    this.focusPlanetName = null
    this.focusState = 'OFF'
    this.callbacks.onFocus?.(null)
    this.targetCameraRotation.x = this.NORMAL_PITCH
    this.targetCameraRotation.y = this.NORMAL_YAW
    this.targetZoomLevel = DEFAULT_SOLAR_ZOOM_LEVEL
    this.preFocusZoomLevel = DEFAULT_SOLAR_ZOOM_LEVEL
  }

  // ------------------------------------------------------------------ Raycasting

  private pickTargetAtMouse(): string | null {
    this.raycaster.setFromCamera(this.mouseCoords, this.camera)
    if (this.currentZoomLevel < 1.15) {
      const hits = this.raycaster.intersectObjects(this.discreteHitMeshes, false)
      if (hits.length > 0 && hits[0].object.name) {
        return hits[0].object.name
      }
      const zHits = this.raycaster.intersectObjects(this.solarZoneHitMeshes, false)
      if (zHits.length > 0 && zHits[0].object.name) {
        return zHits[0].object.name
      }
      return null
    }

    if (this.milkyWayRig) {
      const macroHits = this.raycaster.intersectObjects(
        this.milkyWayRig.getActiveMacroHitMeshes(this.currentZoomLevel),
        false
      )
      if (macroHits.length > 0 && macroHits[0].object.name) {
        return macroHits[0].object.name
      }
    }
    return null
  }

  // ------------------------------------------------------------------ Input

  private updateMouseCoords(clientX: number, clientY: number) {
    const rect = this.container.getBoundingClientRect()
    this.mouseCoords.x = ((clientX - rect.left) / rect.width) * 2 - 1
    this.mouseCoords.y = -((clientY - rect.top) / rect.height) * 2 + 1
  }

  private onPointerDown = (e: PointerEvent) => {
    if (!this.interactive || e.button !== 0) return
    this.isDragging = true
    this.didDrag = false
    this.pointerDownX = e.clientX
    this.pointerDownY = e.clientY
    this.lastPointerX = e.clientX
    this.lastPointerY = e.clientY
    this.updateMouseCoords(e.clientX, e.clientY)
    try {
      this.container.setPointerCapture(e.pointerId)
    } catch {
      // ignore
    }
  }

  private onPointerMove = (e: PointerEvent) => {
    this.updateMouseCoords(e.clientX, e.clientY)
    if (!this.isDragging || !this.interactive) return

    const dx = e.clientX - this.lastPointerX
    const dy = e.clientY - this.lastPointerY
    this.lastPointerX = e.clientX
    this.lastPointerY = e.clientY

    if (
      !this.didDrag &&
      Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY) > 5
    ) {
      this.didDrag = true
    }

    this.targetCameraRotation.y -= dx * SOLAR_INTERACTION_CONFIG.DRAG_SENSITIVITY_X
    this.targetCameraRotation.x = THREE.MathUtils.clamp(
      this.targetCameraRotation.x + dy * SOLAR_INTERACTION_CONFIG.DRAG_SENSITIVITY_Y,
      SOLAR_INTERACTION_CONFIG.MIN_PITCH,
      SOLAR_INTERACTION_CONFIG.MAX_PITCH
    )
  }

  private onPointerUp = (e: PointerEvent) => {
    if (!this.isDragging) return
    this.isDragging = false
    try {
      if (this.container.hasPointerCapture(e.pointerId)) {
        this.container.releasePointerCapture(e.pointerId)
      }
    } catch {
      // ignore
    }

    if (!this.interactive || this.didDrag) return

    this.updateMouseCoords(e.clientX, e.clientY)
    const picked = this.pickTargetAtMouse()
    if (picked) {
      this.focusPlanet(picked)
    } else if (this.focusPlanetName !== null) {
      this.clearFocus()
    }
  }

  private onPointerCancel = (e: PointerEvent) => {
    this.isDragging = false
    try {
      if (this.container.hasPointerCapture(e.pointerId)) {
        this.container.releasePointerCapture(e.pointerId)
      }
    } catch {
      // ignore
    }
  }

  private onWheel = (e: WheelEvent) => {
    if (!this.interactive) return
    e.preventDefault()

    const cfg = SOLAR_INTERACTION_CONFIG
    const isPinch = e.ctrlKey
    const isHorizontalOrbit = !isPinch && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.15

    if (isHorizontalOrbit) {
      this.targetCameraRotation.y -= e.deltaX * cfg.WHEEL_ORBIT_SENSITIVITY
      return
    }

    const target = this.focusPlanetName ? this.targets.get(this.focusPlanetName) : null

    // Close-up zoom around a focused Solar System body (planets, moons, black hole)
    if (
      (this.focusState === 'FOCUSING' || this.focusState === 'FOCUSED') &&
      target &&
      !target.isZone
    ) {
      const delta = e.deltaY * (isPinch ? cfg.PINCH_ZOOM_SENSITIVITY : cfg.WHEEL_ZOOM_SENSITIVITY)
      const minDist = Math.max(1.8, target.radius * 2.1)
      const nextDist = THREE.MathUtils.clamp(this.focusTargetDistance + delta, minDist, 145)
      if (nextDist >= 142 && e.deltaY > 0) {
        // Seamlessly break out of planet focus into outer cosmic scales when scrolling way out!
        this.clearFocus()
        this.focusState = 'OFF'
        this.targetZoomLevel = 1.05
        return
      }
      this.focusTargetDistance = nextDist
      this.targetCameraDistance = nextDist
      return
    }

    // Continuous 7-Octave Logarithmic Cosmic Zoom (-0.086 .. 6.65)
    if (target?.isZone && this.focusState !== 'OFF') {
      this.focusState = 'OFF'
    }
    const zStep = e.deltaY * (isPinch ? 0.0046 : 0.00125)
    this.targetZoomLevel = THREE.MathUtils.clamp(
      this.targetZoomLevel + zStep,
      -0.086,
      MAX_COSMIC_ZOOM_LEVEL
    )
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (!this.interactive) return
    const tag = (e.target as HTMLElement | null)?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA') return
    if (e.code === 'Escape') this.clearFocus()
    else if (e.code === 'KeyR') this.resetView()
  }

  private onResize = () => {
    if (!this.container || !this.renderer) return
    const width = this.container.clientWidth || window.innerWidth
    const height = this.container.clientHeight || window.innerHeight
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height)
  }

  // ------------------------------------------------------------------ Render Loop

  private updateFocusAndScale() {
    const cfg = SOLAR_INTERACTION_CONFIG
    this.currentZoomLevel += (this.targetZoomLevel - this.currentZoomLevel) * 0.105

    // Scale down the entire Solar System uniformly once zoomLevel passes 1.0 (Kuiper Belt -> Oort -> Universe)
    const solarScale =
      this.currentZoomLevel <= 1.0 ? 1.0 : Math.pow(0.18, this.currentZoomLevel - 1.0)
    this.solarRoot.visible = solarScale > 0.004
    if (this.solarRoot.visible) {
      this.solarRoot.scale.setScalar(solarScale)
    }

    if (this.focusState === 'OFF') {
      this.targetCameraDistance = distFromZoomLevel(this.currentZoomLevel)
      this.baseLookAt.set(0, 0, 0)
      this.currentLookAt.lerp(this.baseLookAt, 0.12)
      return
    }

    if (this.focusState === 'UNFOCUSING') {
      const destDist = distFromZoomLevel(this.currentZoomLevel)
      this.targetCameraDistance = destDist
      this.baseLookAt.set(0, 0, 0)
      this.currentLookAt.lerp(this.baseLookAt, cfg.FOCUS_LOOKAT_LERP)
      if (
        Math.abs(this.cameraDistance - destDist) < 0.8 &&
        this.currentLookAt.distanceTo(this.baseLookAt) < 0.5
      ) {
        this.currentLookAt.copy(this.baseLookAt)
        this.focusState = 'OFF'
      }
      return
    }

    const target = this.focusPlanetName ? this.targets.get(this.focusPlanetName) : null
    if (!target) {
      this.clearFocus()
      return
    }

    if (target.cosmicZoomLevel !== undefined) {
      this.focusTargetLookAt.set(0, 0, 0)
      this.targetCameraDistance = 140
    } else {
      target.getWorldPos(this.focusTargetLookAt)
      this.targetCameraDistance = this.focusTargetDistance
    }

    this.currentLookAt.lerp(
      this.focusTargetLookAt,
      this.focusState === 'FOCUSED' ? cfg.FOCUS_TRACK_LERP : cfg.FOCUS_LOOKAT_LERP
    )
    if (
      this.focusState === 'FOCUSING' &&
      Math.abs(this.cameraDistance - this.targetCameraDistance) < 0.9 &&
      Math.abs(this.currentZoomLevel - this.targetZoomLevel) < 0.08 &&
      this.currentLookAt.distanceTo(this.focusTargetLookAt) < 0.8
    ) {
      this.focusState = 'FOCUSED'
    }
  }

  private updateCameraPosition() {
    const phi = this.currentCameraRotation.x
    const theta = this.currentCameraRotation.y
    const t = this.currentLookAt
    const sway = Math.sin(this.swayT) * SOLAR_QUALITY.CAMERA_SWAY

    this.camera.position.x = t.x + this.cameraDistance * Math.cos(phi) * Math.sin(theta + sway)
    this.camera.position.y = t.y + this.cameraDistance * Math.sin(phi)
    this.camera.position.z = t.z + this.cameraDistance * Math.cos(phi) * Math.cos(theta + sway)
    this.camera.lookAt(t)
  }

  private setHighlightOpacity(op: number) {
    for (const m of this.highlightMats) m.opacity = op
  }

  private checkPlanetHover() {
    if (!this.highlightGroup) return

    if (this.focusState === 'FOCUSING' || this.focusState === 'FOCUSED') {
      const target = this.focusPlanetName ? this.targets.get(this.focusPlanetName) : null
      if (target && !target.isZone && this.currentZoomLevel < 1.15) {
        target.getWorldPos(this.tempWorldPos)
        this.highlightGroup.position.copy(this.tempWorldPos)
        this.highlightGroup.quaternion.copy(this.camera.quaternion)
        this.highlightGroup.scale.setScalar(target.radius * 1.22)
        this.setHighlightOpacity(this.cutawayEnabled ? 0.25 : 0.52)
      } else {
        this.setHighlightOpacity(0)
      }

      this.planets.forEach((p) => {
        const mat = p.mesh.material as THREE.MeshStandardMaterial
        mat.emissiveIntensity = p.mesh.name === this.focusPlanetName ? 0.25 : 0.08
      })
      if (this.hoveredPlanetName !== null) {
        this.hoveredPlanetName = null
        this.callbacks.onHover?.(null)
      }
      return
    }

    const picked = this.pickTargetAtMouse()
    if (picked) {
      const target = this.targets.get(picked)
      if (target && !target.isZone && this.currentZoomLevel < 1.15) {
        target.getWorldPos(this.tempWorldPos)
        this.highlightGroup.position.copy(this.tempWorldPos)
        this.highlightGroup.quaternion.copy(this.camera.quaternion)
        this.highlightGroup.scale.setScalar(Math.max(0.85, target.radius * 1.35))
        this.setHighlightOpacity(0.85)
      } else {
        this.setHighlightOpacity(0)
      }

      this.planets.forEach((p) => {
        const mat = p.mesh.material as THREE.MeshStandardMaterial
        mat.emissiveIntensity = p.mesh.name === picked ? 0.25 : 0.08
      })

      if (this.hoveredPlanetName !== picked) {
        this.hoveredPlanetName = picked
        this.callbacks.onHover?.(picked)
      }
    } else {
      this.setHighlightOpacity(0)
      this.planets.forEach((p) => {
        const mat = p.mesh.material as THREE.MeshStandardMaterial
        mat.emissiveIntensity = 0.08
      })
      if (this.hoveredPlanetName !== null) {
        this.hoveredPlanetName = null
        this.callbacks.onHover?.(null)
      }
    }
  }

  private startLoop() {
    const loop = () => {
      if (this.isDisposed) return
      this.animationFrameId = requestAnimationFrame(loop)

      const delta = Math.min(this.clock.getDelta(), 0.1)
      const elapsed = this.clock.elapsedTime
      this.swayT += delta * 0.25

      if (this.formationProgress < 1.0) {
        this.formationProgress = Math.min(1.0, this.formationProgress + delta * 0.8)
        const ease = 1 - Math.pow(1 - this.formationProgress, 3)
        this.planets.forEach((p) => p.mesh.scale.setScalar(ease))
      }

      const cfg = SOLAR_INTERACTION_CONFIG
      const isFocusedBody =
        (this.focusState === 'FOCUSING' || this.focusState === 'FOCUSED') &&
        this.focusPlanetName !== null &&
        !this.targets.get(this.focusPlanetName)?.isZone
      const timeScaleTarget = isFocusedBody ? cfg.FOCUS_TIME_SCALE : 1
      const easing = timeScaleTarget < this.focusTimeScale ? 0.16 : 0.05
      this.focusTimeScale += (timeScaleTarget - this.focusTimeScale) * easing
      const orbitDelta = delta * this.focusTimeScale
      const spinDelta = delta * (0.4 + 0.6 * this.focusTimeScale)

      if (this.solarRoot.visible) {
        this.planets.forEach((p) => {
          p.currentAngle += p.config.orbitalSpeed * orbitDelta
          p.holder.position.x = Math.cos(p.currentAngle) * p.config.distance
          p.holder.position.z = Math.sin(p.currentAngle) * p.config.distance
          p.mesh.rotation.y += p.config.rotationSpeed * spinDelta
        })

        if (this.earthCloudsMesh) {
          this.earthCloudsMesh.rotation.y += 0.5 * spinDelta
          this.earthUniforms.uCloudShift.value = this.earthCloudsMesh.rotation.y / (Math.PI * 2)
        }
        if (this.earthMoonMesh) {
          this.moonAngle += 0.85 * orbitDelta
          this.earthMoonMesh.position.x = Math.cos(this.moonAngle) * 3.4
          this.earthMoonMesh.position.z = Math.sin(this.moonAngle) * 3.4
          this.earthMoonMesh.rotation.y = -this.moonAngle + Math.PI
        }
        if (this.plutoCharonMesh) {
          this.charonAngle += 1.1 * orbitDelta
          this.plutoCharonMesh.position.set(
            Math.cos(this.charonAngle) * 2.3,
            0,
            Math.sin(this.charonAngle) * 2.3
          )
        }
        this.spaceObjects?.update(delta, this.focusTimeScale)
      }

      this.updateFocusAndScale()

      this.currentCameraRotation.x +=
        (this.targetCameraRotation.x - this.currentCameraRotation.x) * cfg.ROTATION_DAMPING
      this.currentCameraRotation.y +=
        (this.targetCameraRotation.y - this.currentCameraRotation.y) * cfg.ROTATION_DAMPING
      const distLerp = this.focusState === 'OFF' ? cfg.CAMERA_ZOOM_LERP : cfg.FOCUS_DISTANCE_LERP
      this.cameraDistance += (this.targetCameraDistance - this.cameraDistance) * distLerp
      this.updateCameraPosition()
      this.camera.updateMatrixWorld()
      this.earthUniforms.uSunView.value.set(0, 0, 0).applyMatrix4(this.camera.matrixWorldInverse)

      // Fade out fog & inner Solar System guide lines smoothly as we ascend beyond z = 1.0
      const macroFade = THREE.MathUtils.smoothstep(this.currentZoomLevel, 1.05, 1.85)
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.density = 0.0014 * (1 - macroFade * 0.92)
      }

      const solarUiFade = 1 - THREE.MathUtils.smoothstep(this.currentZoomLevel, 0.95, 1.55)
      for (const m of this.orbitLineMats) {
        m.opacity = (m.userData.baseOpacity as number) * solarUiFade
      }
      const pulse = 0.85 + 0.15 * Math.sin(elapsed * 2.6)
      for (const b of this.beaconRings) {
        b.mesh.visible = solarUiFade > 0.04 && !isFocusedBody
        if (b.mesh.visible) {
          b.getPos(this.tempWorldPos)
          b.mesh.position.copy(this.tempWorldPos)
          b.mesh.quaternion.copy(this.camera.quaternion)
          b.mesh.scale.setScalar(b.baseScale * pulse)
          ;(b.mesh.material as THREE.MeshBasicMaterial).opacity = 0.3 * solarUiFade
        }
      }

      // Report discrete CosmicScaleId + throttled continuous zoomLevel
      const effZ = Math.max(0, this.currentZoomLevel)
      const nextScale = scaleIdFromZoomLevel(effZ)
      if (nextScale !== this.reportedScale) {
        this.reportedScale = nextScale
        this.callbacks.onScaleChange?.(nextScale)
      }
      if (Math.abs(effZ - this.reportedZoom) >= 0.02) {
        this.reportedZoom = effZ
        this.callbacks.onZoomLevelChange?.(effZ)
      }

      // Project (0, 0, 0) ("Posisi Kita") directly to 2D screen pixels at 60 FPS (zero React state lag!)
      if (this.callbacks.onOriginScreenMove) {
        if (this.currentZoomLevel >= 1.12) {
          this.projVec.set(0, 0, 0).project(this.camera)
          const w = this.container.clientWidth || window.innerWidth
          const h = this.container.clientHeight || window.innerHeight
          const sx = (this.projVec.x * 0.5 + 0.5) * w
          const sy = (-this.projVec.y * 0.5 + 0.5) * h
          const inFront = this.projVec.z < 1.0
          this.callbacks.onOriginScreenMove(sx, sy, inFront)
        } else {
          this.callbacks.onOriginScreenMove(0, 0, false)
        }
      }

      if (this.sunMesh) this.sunMesh.rotation.y += 0.2 * spinDelta
      if (this.sunInnerCorona)
        this.sunInnerCorona.scale.setScalar(1 + Math.sin(elapsed * 2.5) * 0.03)
      if (this.sunMidCorona)
        this.sunMidCorona.scale.setScalar(1 + Math.sin(elapsed * 2.0 + 0.5) * 0.04)
      if (this.sunOuterCorona)
        this.sunOuterCorona.scale.setScalar(1 + Math.sin(elapsed * 1.5 + 1.2) * 0.05)

      this.backdrop?.update(delta)
      this.backdrop?.followCamera(this.camera.position)
      this.backdrop?.setGalaxyZoomDim(1 - macroFade * 0.84)
      if (this.solarRoot.visible) {
        this.blackHole?.update(delta, this.camera)
        this.earthAtmosphere?.update(delta)
      }
      this.milkyWayRig?.update(delta, this.currentZoomLevel, this.cameraDistance, this.camera)

      if (this.cutaway && this.cutawayEnabled && this.focusPlanetName && this.currentZoomLevel < 1.1) {
        const t = this.targets.get(this.focusPlanetName)
        if (t) {
          t.getWorldPos(this.tempWorldPos)
          this.cutaway.update(delta, this.tempWorldPos)
        }
      }

      if (this.highlightInner) this.highlightInner.rotation.z += delta * 0.5
      if (this.highlightOuter) this.highlightOuter.rotation.z -= delta * 0.9

      this.checkPlanetHover()
      this.renderer?.render(this.scene, this.camera)
    }

    loop()
  }

  public dispose() {
    this.isDisposed = true
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId)
      this.animationFrameId = null
    }

    window.removeEventListener('resize', this.onResize)
    window.removeEventListener('keydown', this.onKeyDown)
    this.container.removeEventListener('pointerdown', this.onPointerDown)
    this.container.removeEventListener('pointermove', this.onPointerMove)
    this.container.removeEventListener('pointerup', this.onPointerUp)
    this.container.removeEventListener('pointercancel', this.onPointerCancel)
    this.container.removeEventListener('wheel', this.onWheel)

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
        obj.geometry?.dispose()
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose())
        } else if (obj.material) {
          obj.material.dispose()
        }
      }
    })

    if (this.renderer) {
      this.renderer.dispose()
      if (this.renderer.domElement && this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement)
      }
      this.renderer = null
    }
  }
}
