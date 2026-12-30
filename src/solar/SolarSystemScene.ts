import * as THREE from 'three'
import { PlanetConfig } from './types'
import { SolarTextureGenerator } from './textures'
import { SpaceObjects } from './spaceObjects'
import { SpaceBackdrop } from './spaceBackdrop'
import { BlackHole } from './blackHole'
import { EarthAtmosphere } from './earthAtmosphere'
import { SOLAR_INTERACTION_CONFIG, SOLAR_QUALITY } from '@/config/interaction'

export interface SolarSceneCallbacks {
  onHover?: (planet: string | null) => void
  onFocus?: (planet: string | null) => void
}

export class SolarSystemScene {
  private container: HTMLElement
  private renderer: THREE.WebGLRenderer | null = null
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private clock: THREE.Clock
  private animationFrameId: number | null = null
  private isDisposed = false

  /** Interactive trackpad/mouse/keyboard controls are enabled only inside the experience screen */
  public interactive = false

  // Scene Objects
  private sunMesh: THREE.Mesh | null = null
  private sunInnerCorona: THREE.Mesh | null = null
  private sunMidCorona: THREE.Mesh | null = null
  private sunOuterCorona: THREE.Mesh | null = null
  private sunLight: THREE.PointLight | null = null
  private earthCloudsMesh: THREE.Mesh | null = null
  private earthMoonMesh: THREE.Mesh | null = null
  private highlightGroup: THREE.Group | null = null
  private highlightInner: THREE.Mesh | null = null
  private highlightOuter: THREE.Group | null = null
  private highlightMats: THREE.MeshBasicMaterial[] = []
  private spaceObjects: SpaceObjects | null = null
  private backdrop: SpaceBackdrop | null = null
  private blackHole: BlackHole | null = null
  private earthAtmosphere: EarthAtmosphere | null = null

  // Earth night-side city lights & cloud shadow uniforms
  private earthUniforms = {
    uSunView: { value: new THREE.Vector3() },
    uLights: { value: null as THREE.Texture | null },
    uCloud: { value: null as THREE.Texture | null },
    uCloudShift: { value: 0 },
  }

  private planets: {
    config: PlanetConfig
    mesh: THREE.Mesh
    holder: THREE.Group
    orbitGroup: THREE.Group
    currentAngle: number
  }[] = []
  private selectablePlanetMeshes: THREE.Mesh[] = []

  // Camera & Orbit State
  private readonly NORMAL_YAW = 0.28
  private readonly NORMAL_PITCH = 0.28

  private targetCameraRotation = { x: 0.28, y: 0.28 }
  private currentCameraRotation = { x: 0.28, y: 0.28 }
  private cameraDistance = 90 // smooth entrance fly-in
  private targetCameraDistance: number = SOLAR_INTERACTION_CONFIG.BASELINE_CAMERA_DISTANCE
  private baseLookAt = new THREE.Vector3(0, 0, 0)
  private currentLookAt = new THREE.Vector3(0, 0, 0)
  private swayT = 0

  // Trackpad / Mouse Drag State
  private isDragging = false
  private didDrag = false
  private pointerDownX = 0
  private pointerDownY = 0
  private lastPointerX = 0
  private lastPointerY = 0

  // Focus State
  private focusState: 'OFF' | 'FOCUSING' | 'FOCUSED' | 'UNFOCUSING' = 'OFF'
  private focusPlanetName: string | null = null
  private preFocusDistance: number = SOLAR_INTERACTION_CONFIG.BASELINE_CAMERA_DISTANCE
  private focusTargetDistance = 0
  private focusTargetLookAt = new THREE.Vector3(0, 0, 0)
  private focusTimeScale = 1

  // Entrance scale animation
  private formationProgress = 0

  // Raycasting / Hover
  private raycaster = new THREE.Raycaster()
  private mouseCoords = new THREE.Vector2(-999, -999)
  private tempWorldPos = new THREE.Vector3()
  private hoveredPlanetName: string | null = null
  private callbacks: SolarSceneCallbacks

  constructor(container: HTMLElement, callbacks: SolarSceneCallbacks = {}) {
    this.container = container
    this.callbacks = callbacks
    this.scene = new THREE.Scene()
    this.clock = new THREE.Clock()

    const width = container.clientWidth || window.innerWidth
    const height = container.clientHeight || window.innerHeight

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 3000)
    this.updateCameraPosition()

    this.scene.background = new THREE.Color(0x03050a)
    this.scene.fog = new THREE.FogExp2(0x04060d, 0.0016)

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

    this.initLighting()
    this.backdrop = new SpaceBackdrop(this.scene, this.renderer.getPixelRatio())
    this.initSun()
    this.initPlanets()
    this.initHighlightRing()
    this.blackHole = new BlackHole(this.scene, new THREE.Vector3(-72, 16, -58))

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

    this.sunLight = new THREE.PointLight(0xfff7ed, 8.0, 750, 0.45)
    this.sunLight.position.set(0, 0, 0)
    if (SOLAR_QUALITY.SHADOWS) {
      this.sunLight.castShadow = true
      this.sunLight.shadow.mapSize.set(1024, 1024)
      this.sunLight.shadow.camera.near = 2
      this.sunLight.shadow.camera.far = 120
      this.sunLight.shadow.bias = -0.0004
      this.sunLight.shadow.normalBias = 0.05
      this.sunLight.shadow.radius = 2
    }
    this.scene.add(this.sunLight)
  }

  private initSun() {
    const sunTexture = SolarTextureGenerator.createSunTexture()

    const sunGeometry = new THREE.SphereGeometry(3.0, 32, 32)
    const sunMaterial = new THREE.MeshBasicMaterial({
      map: sunTexture,
      color: 0xffffff,
    })
    this.sunMesh = new THREE.Mesh(sunGeometry, sunMaterial)
    this.sunMesh.name = 'Matahari'
    this.scene.add(this.sunMesh)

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

    const allPlanets: (PlanetConfig & { texture?: THREE.CanvasTexture; ringTexture?: THREE.CanvasTexture })[] = [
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
    ]

    allPlanets.forEach((p) => this.addPlanet(p, cloudTexture))
    this.selectablePlanetMeshes = [
      ...(this.sunMesh ? [this.sunMesh] : []),
      ...this.planets.map((p) => p.mesh),
    ]

    this.spaceObjects = new SpaceObjects(this.scene)
    const byName = (n: string) => this.planets.find((p) => p.config.name === n)?.holder
    const earth = byName('Bumi')
    if (earth) this.spaceObjects.attachSatellite(earth, 2.7)
    const jupiter = byName('Jupiter')
    if (jupiter) {
      this.spaceObjects.attachMoons(jupiter, [
        { radius: 0.34, color: 0xe6c86a, orbit: 5.6, speed: 2.4 },
        { radius: 0.3, color: 0xe8e0cc, orbit: 6.9, speed: 1.6 },
        { radius: 0.5, color: 0x9a8f80, orbit: 8.6, speed: 1.0 },
        { radius: 0.44, color: 0x5b5148, orbit: 10.4, speed: 0.6 },
      ])
    }
    const saturn = byName('Saturnus')
    if (saturn) this.spaceObjects.attachMoons(saturn, [{ radius: 0.5, color: 0xd9a05b, orbit: 12.5, speed: 0.5 }])
  }

  public addPlanet(
    config: PlanetConfig & { texture?: THREE.CanvasTexture; ringTexture?: THREE.CanvasTexture },
    cloudTexture?: THREE.CanvasTexture
  ) {
    const orbitGroup = new THREE.Group()
    orbitGroup.rotation.x = config.inclination || 0
    this.scene.add(orbitGroup)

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
    }
    const [tiltX, tiltZ] = AXIAL_TILT[config.name] ?? [0, 0]
    const holder = new THREE.Group()
    holder.rotation.set(tiltX, 0, tiltZ)
    holder.position.set(config.distance, 0, 0)
    holder.add(planetMesh)
    orbitGroup.add(holder)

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

      const moonGeo = new THREE.SphereGeometry(0.46, 24, 24)
      const moonMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.9,
        emissive: new THREE.Color(0x94a3b8),
        emissiveIntensity: 0.05,
      })
      this.earthMoonMesh = new THREE.Mesh(moonGeo, moonMat)
      this.earthMoonMesh.castShadow = SOLAR_QUALITY.SHADOWS
      this.earthMoonMesh.receiveShadow = SOLAR_QUALITY.SHADOWS
      this.earthMoonMesh.position.set(3.2, 0, 0)
      holder.add(this.earthMoonMesh)

      if (SOLAR_QUALITY.EARTH_HIRES) {
        SolarTextureGenerator.upgradeEarthMaps(
          (maps) => {
            planetMat.map = maps.color
            planetMat.bumpMap = maps.bump
            planetMat.roughnessMap = maps.rough
            this.earthUniforms.uLights.value = maps.lights
            planetMat.needsUpdate = true
          },
          () => this.isDisposed
        )
      }
    }

    if (config.hasRing && config.ringInnerRadius && config.ringOuterRadius) {
      const ringGeo = new THREE.RingGeometry(config.ringInnerRadius, config.ringOuterRadius, 96, 8)
      const pos = ringGeo.attributes.position
      const uv = ringGeo.attributes.uv
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const r = Math.hypot(x, y)
        const normR = (r - config.ringInnerRadius) / (config.ringOuterRadius - config.ringInnerRadius)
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
      ringMesh.castShadow = SOLAR_QUALITY.SHADOWS
      ringMesh.receiveShadow = SOLAR_QUALITY.SHADOWS
      holder.add(ringMesh)
    }

    this.planets.push({
      config,
      mesh: planetMesh,
      holder,
      orbitGroup,
      currentAngle: config.initialPhase ?? 0,
    })
  }

  private initHighlightRing() {
    const group = new THREE.Group()
    this.highlightMats = []

    // Sleek fine ice-sapphire continuous inner orbital ring
    const innerGeo = new THREE.RingGeometry(1.20, 1.24, 64)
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

    // Outer counter-rotating unified sapphire & platinum segmented arcs
    const outer = new THREE.Group()
    const segColors = [0x38bdf8, 0xe0f2fe, 0x38bdf8, 0x7dd3fc]
    for (let i = 0; i < 4; i++) {
      const arcGeo = new THREE.RingGeometry(1.38, 1.42, 24, 1, (i * Math.PI) / 2, Math.PI * 0.30)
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

  // ------------------------------------------------------------------ Public controls

  public focusPlanet(name: string) {
    if (name === 'Matahari' && this.sunMesh) {
      if (this.focusState === 'OFF') {
        this.preFocusDistance = this.targetCameraDistance
      }
      this.focusPlanetName = 'Matahari'
      this.focusState = 'FOCUSING'
      this.focusTargetDistance = Math.max(SOLAR_INTERACTION_CONFIG.PLANET_FOCUS_MIN_DISTANCE, 14)
      this.callbacks.onFocus?.('Matahari')
      return
    }

    const planet = this.planets.find((p) => p.mesh.name === name)
    if (!planet) return

    if (this.focusState === 'OFF') {
      this.preFocusDistance = this.targetCameraDistance
    }
    this.focusPlanetName = name
    this.focusState = 'FOCUSING'
    const radius = (planet.mesh.geometry as THREE.SphereGeometry).parameters.radius
    this.focusTargetDistance = Math.max(
      SOLAR_INTERACTION_CONFIG.PLANET_FOCUS_MIN_DISTANCE,
      radius * SOLAR_INTERACTION_CONFIG.PLANET_FOCUS_DISTANCE_MULT
    )
    this.callbacks.onFocus?.(name)
  }

  public clearFocus() {
    if (this.focusState === 'OFF' && this.focusPlanetName === null) return
    this.focusState = 'UNFOCUSING'
    this.focusPlanetName = null
    this.callbacks.onFocus?.(null)
  }

  public resetView() {
    this.clearFocus()
    this.targetCameraRotation.x = this.NORMAL_PITCH
    this.targetCameraRotation.y = this.NORMAL_YAW
    this.targetCameraDistance = SOLAR_INTERACTION_CONFIG.BASELINE_CAMERA_DISTANCE
    this.preFocusDistance = SOLAR_INTERACTION_CONFIG.BASELINE_CAMERA_DISTANCE
  }

  // ------------------------------------------------------------------ Trackpad / Mouse / Keyboard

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
      // ignore if capture is unavailable
    }
  }

  private onPointerMove = (e: PointerEvent) => {
    this.updateMouseCoords(e.clientX, e.clientY)
    if (!this.isDragging || !this.interactive) return

    const dx = e.clientX - this.lastPointerX
    const dy = e.clientY - this.lastPointerY
    this.lastPointerX = e.clientX
    this.lastPointerY = e.clientY

    if (!this.didDrag && Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY) > 5) {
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
    this.raycaster.setFromCamera(this.mouseCoords, this.camera)
    const intersects = this.raycaster.intersectObjects(this.selectablePlanetMeshes, false)
    if (intersects.length > 0) {
      this.focusPlanet(intersects[0].object.name)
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

    const delta = e.deltaY * (isPinch ? cfg.PINCH_ZOOM_SENSITIVITY : cfg.WHEEL_ZOOM_SENSITIVITY)
    if (this.focusState === 'FOCUSING' || this.focusState === 'FOCUSED') {
      const radius =
        this.focusPlanetName === 'Matahari'
          ? 3.0
          : this.planets.find((p) => p.mesh.name === this.focusPlanetName)?.config.radius ?? 1
      const minDist = Math.max(cfg.PLANET_FOCUS_MIN_DISTANCE * 0.65, radius * 2.2)
      this.focusTargetDistance = THREE.MathUtils.clamp(this.focusTargetDistance + delta, minDist, cfg.MAX_ZOOM)
      this.targetCameraDistance = this.focusTargetDistance
    } else {
      this.targetCameraDistance = THREE.MathUtils.clamp(this.targetCameraDistance + delta, cfg.MIN_ZOOM, cfg.MAX_ZOOM)
    }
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

  // ------------------------------------------------------------------ Loop

  private updateFocus() {
    const cfg = SOLAR_INTERACTION_CONFIG
    if (this.focusState === 'OFF') return

    if (this.focusState === 'UNFOCUSING') {
      this.targetCameraDistance = this.preFocusDistance
      this.focusTargetLookAt.copy(this.baseLookAt)
      this.currentLookAt.lerp(this.focusTargetLookAt, cfg.FOCUS_LOOKAT_LERP)
      if (
        Math.abs(this.cameraDistance - this.preFocusDistance) < 0.4 &&
        this.currentLookAt.distanceTo(this.baseLookAt) < 0.3
      ) {
        this.currentLookAt.copy(this.baseLookAt)
        this.cameraDistance = this.preFocusDistance
        this.focusState = 'OFF'
      }
      return
    }

    if (this.focusPlanetName === 'Matahari') {
      this.focusTargetLookAt.set(0, 0, 0)
    } else {
      const planet = this.planets.find((p) => p.mesh.name === this.focusPlanetName)
      if (!planet) {
        this.clearFocus()
        return
      }
      planet.mesh.getWorldPosition(this.focusTargetLookAt)
    }
    this.targetCameraDistance = this.focusTargetDistance
    this.currentLookAt.lerp(
      this.focusTargetLookAt,
      this.focusState === 'FOCUSED' ? cfg.FOCUS_TRACK_LERP : cfg.FOCUS_LOOKAT_LERP
    )
    if (
      this.focusState === 'FOCUSING' &&
      Math.abs(this.cameraDistance - this.focusTargetDistance) < 0.6 &&
      this.currentLookAt.distanceTo(this.focusTargetLookAt) < 0.6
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
      // Keep a subtle rotating holographic lock-on reticle around the focused planet
      const targetMesh =
        this.focusPlanetName === 'Matahari'
          ? this.sunMesh
          : this.planets.find((p) => p.mesh.name === this.focusPlanetName)?.mesh ?? null
      if (targetMesh) {
        targetMesh.getWorldPosition(this.tempWorldPos)
        this.highlightGroup.position.copy(this.tempWorldPos)
        this.highlightGroup.quaternion.copy(this.camera.quaternion)
        const rad = (targetMesh.geometry as THREE.SphereGeometry).parameters.radius
        this.highlightGroup.scale.setScalar(rad * 1.18)
        this.setHighlightOpacity(0.52)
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

    this.raycaster.setFromCamera(this.mouseCoords, this.camera)
    const intersects = this.raycaster.intersectObjects(this.selectablePlanetMeshes, false)

    if (intersects.length > 0) {
      const planetMesh = intersects[0].object as THREE.Mesh
      const planetName = planetMesh.name

      planetMesh.getWorldPosition(this.tempWorldPos)
      this.highlightGroup.position.copy(this.tempWorldPos)
      this.highlightGroup.quaternion.copy(this.camera.quaternion)
      const scale = (planetMesh.geometry as THREE.SphereGeometry).parameters.radius * 1.32
      this.highlightGroup.scale.setScalar(scale)
      this.setHighlightOpacity(0.85)

      this.planets.forEach((p) => {
        const mat = p.mesh.material as THREE.MeshStandardMaterial
        mat.emissiveIntensity = p.mesh.name === planetName ? 0.25 : 0.08
      })

      if (this.hoveredPlanetName !== planetName) {
        this.hoveredPlanetName = planetName
        this.callbacks.onHover?.(planetName)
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
      this.swayT += delta * 0.25

      if (this.formationProgress < 1.0) {
        this.formationProgress = Math.min(1.0, this.formationProgress + delta * 0.8)
        const ease = 1 - Math.pow(1 - this.formationProgress, 3)
        this.planets.forEach((p) => p.mesh.scale.setScalar(ease))
      }

      this.updateFocus()

      const cfg = SOLAR_INTERACTION_CONFIG
      this.currentCameraRotation.x += (this.targetCameraRotation.x - this.currentCameraRotation.x) * cfg.ROTATION_DAMPING
      this.currentCameraRotation.y += (this.targetCameraRotation.y - this.currentCameraRotation.y) * cfg.ROTATION_DAMPING
      const distLerp = this.focusState === 'OFF' ? cfg.CAMERA_ZOOM_LERP : cfg.FOCUS_DISTANCE_LERP
      this.cameraDistance += (this.targetCameraDistance - this.cameraDistance) * distLerp
      this.updateCameraPosition()
      this.camera.updateMatrixWorld()
      this.earthUniforms.uSunView.value.set(0, 0, 0).applyMatrix4(this.camera.matrixWorldInverse)

      if (this.sunMesh) this.sunMesh.rotation.y += 0.2 * delta
      if (this.sunInnerCorona) this.sunInnerCorona.scale.setScalar(1 + Math.sin(this.clock.elapsedTime * 2.5) * 0.03)
      if (this.sunMidCorona) this.sunMidCorona.scale.setScalar(1 + Math.sin(this.clock.elapsedTime * 2.0 + 0.5) * 0.04)
      if (this.sunOuterCorona) this.sunOuterCorona.scale.setScalar(1 + Math.sin(this.clock.elapsedTime * 1.5 + 1.2) * 0.05)

      if (this.earthCloudsMesh) {
        this.earthCloudsMesh.rotation.y += 0.5 * delta
        this.earthUniforms.uCloudShift.value = this.earthCloudsMesh.rotation.y / (Math.PI * 2)
      }
      if (this.earthMoonMesh) {
        const moonAngle = this.clock.elapsedTime * 1.8
        this.earthMoonMesh.position.x = Math.cos(moonAngle) * 3.2
        this.earthMoonMesh.position.z = Math.sin(moonAngle) * 3.2
      }

      const timeScaleTarget =
        this.focusState === 'FOCUSING' || this.focusState === 'FOCUSED' ? cfg.FOCUS_TIME_SCALE : 1
      const easing = timeScaleTarget < this.focusTimeScale ? 0.16 : 0.05
      this.focusTimeScale += (timeScaleTarget - this.focusTimeScale) * easing
      const orbitDelta = delta * this.focusTimeScale
      const spinDelta = delta * (0.4 + 0.6 * this.focusTimeScale)

      this.planets.forEach((p) => {
        p.currentAngle += p.config.orbitalSpeed * orbitDelta
        p.holder.position.x = Math.cos(p.currentAngle) * p.config.distance
        p.holder.position.z = Math.sin(p.currentAngle) * p.config.distance
        p.mesh.rotation.y += p.config.rotationSpeed * spinDelta
      })

      this.spaceObjects?.update(delta)
      this.backdrop?.update(delta)
      this.backdrop?.followCamera(this.camera.position)
      this.blackHole?.update(delta, this.camera)
      this.earthAtmosphere?.update(delta)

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
      if (obj instanceof THREE.Mesh) {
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
