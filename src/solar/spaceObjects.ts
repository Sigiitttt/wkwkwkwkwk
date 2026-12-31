import * as THREE from 'three'
import { SolarTextureGenerator as G } from './textures'
import { SOLAR_QUALITY } from '@/config/interaction'

/**
 * Decorative space life for the Solar System scene: asteroid belt, comet, nebulae, moons,
 * an Earth satellite, a rocket, a spaceship and a UFO with an alien pilot.
 * Pure Three.js (no React) — updated from the scene render loop. None of these are selectable.
 */

interface MoonDef {
  mesh: THREE.Mesh
  orbit: number
  speed: number
  phase: number
}

export class SpaceObjects {
  private root = new THREE.Group()
  private time = 0

  private beltGroup: THREE.Group | null = null
  private moons: MoonDef[] = []

  // Comet
  private cometHead: THREE.Group
  public readonly cometCoreMesh: THREE.Mesh
  public readonly cometHitMesh: THREE.Mesh
  private cometTail: THREE.Points
  private cometTailOffsets: Float32Array
  private cometAngle = 0.4
  private readonly cometTailCount = 140

  // Dwarf Planet Ceres + Asteroid Belt clickable ring
  public readonly ceresMesh: THREE.Mesh
  public readonly asteroidHitMesh: THREE.Mesh
  private ceresAngle = 1.85

  // Satellite (child of Earth)
  private satellite: THREE.Group | null = null

  // Engine trails (world-space particle streams)
  private rocketTrail: { points: THREE.Points; hist: THREE.Vector3[]; n: number; spacing: number } | null = null
  private shipTrail: { points: THREE.Points; hist: THREE.Vector3[]; n: number; spacing: number } | null = null

  // Vehicles
  private rocket: THREE.Group
  private rocketFlame: THREE.Mesh
  private ship: THREE.Group
  private shipFlames: THREE.Mesh[] = []
  private shipLights: THREE.Mesh[] = []
  private ufo: THREE.Group
  private ufoLights: THREE.Group
  private ufoLightMats: THREE.MeshBasicMaterial[] = []
  private ufoBeam: THREE.Mesh

  constructor(scene: THREE.Object3D) {
    scene.add(this.root)
    this.buildNebulae()
    this.buildAsteroidBelt()

    const comet = this.buildComet()
    this.cometHead = comet.head
    this.cometCoreMesh = comet.core
    this.cometHitMesh = comet.hit
    this.cometTail = comet.tail
    this.cometTailOffsets = comet.offsets

    const ceres = this.buildCeresAndBeltHit()
    this.ceresMesh = ceres.ceresMesh
    this.asteroidHitMesh = ceres.beltHit

    const rocket = this.buildRocket()
    this.rocket = rocket.group
    this.rocketFlame = rocket.flame
    this.root.add(this.rocket)

    const ship = this.buildShip()
    this.ship = ship.group
    this.shipFlames = ship.flames
    this.shipLights = ship.lights
    this.root.add(this.ship)

    const ufo = this.buildUfo()
    this.ufo = ufo.group
    this.ufoLights = ufo.lights
    this.ufoLightMats = ufo.lightMats
    this.ufoBeam = ufo.beam
    this.root.add(this.ufo)
  }

  // ---------------------------------------------------------------- backdrop: nebulae
  private nebulaTexture(colors: string[]): THREE.CanvasTexture {
    const size = 512
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    for (let i = 0; i < 26; i++) {
      const x = size * (0.25 + Math.random() * 0.5)
      const y = size * (0.25 + Math.random() * 0.5)
      const r = size * (0.12 + Math.random() * 0.24)
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      const c = colors[i % colors.length]
      g.addColorStop(0, c + 'aa')
      g.addColorStop(1, c + '00')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, size, size)
    }
    return new THREE.CanvasTexture(canvas)
  }

  private buildNebulae() {
    const defs: { pos: [number, number, number]; size: number; colors: string[]; opacity: number }[] = [
      { pos: [-520, 190, -520], size: 720, colors: ['#7c3aed', '#2563eb', '#db2777'], opacity: 0.55 },
      { pos: [560, -120, -480], size: 620, colors: ['#0ea5e9', '#22d3ee', '#4f46e5'], opacity: 0.45 },
      { pos: [80, 320, -700], size: 800, colors: ['#f97316', '#e11d48', '#a21caf'], opacity: 0.32 },
    ]
    defs.forEach((d) => {
      const mat = new THREE.SpriteMaterial({
        map: this.nebulaTexture(d.colors),
        transparent: true,
        opacity: d.opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
      const sprite = new THREE.Sprite(mat)
      sprite.position.set(...d.pos)
      sprite.scale.set(d.size, d.size, 1)
      this.root.add(sprite)
    })
  }

  // ---------------------------------------------------------------- asteroid belt (Mars <-> Jupiter)
  /** Lumpy, faceted rock: noise-displaced icosahedron with a few dents. */
  private lumpyRock(seed: number, detail = 1): THREE.BufferGeometry {
    const geo = new THREE.IcosahedronGeometry(1, detail)
    const pos = geo.attributes.position
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize()
      const lump = G.fbm3(v.x * 1.6 + seed, v.y * 1.6, v.z * 1.6, 3) - 0.5
      const dent = G.fbm3(v.x * 4.2 + seed * 3, v.y * 4.2, v.z * 4.2, 2)
      const r = 1 + lump * 0.95 - Math.max(0, dent - 0.62) * 0.9
      v.multiplyScalar(Math.max(0.45, r))
      pos.setXYZ(i, v.x, v.y, v.z)
    }
    geo.computeVertexNormals()
    return geo
  }

  private rockTexture(): THREE.CanvasTexture {
    const S = 256
    const c = document.createElement('canvas')
    c.width = S
    c.height = S
    const ctx = c.getContext('2d')!
    const img = ctx.createImageData(S, S)
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const n = G.fbm3(x / 32, y / 32, 4.2, 5)
        const speck = G.fbm3(x / 5, y / 5, 9.1, 2)
        const v = 95 + n * 120 + (speck - 0.5) * 50
        const i = (y * S + x) * 4
        img.data[i] = v
        img.data[i + 1] = v * 0.95
        img.data[i + 2] = v * 0.88
        img.data[i + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }

  private buildAsteroidBelt() {
    const perVariant = 320
    const rockMap = this.rockTexture()
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const color = new THREE.Color()
    const group = new THREE.Group()
    for (let variant = 0; variant < 3; variant++) {
      const mat = new THREE.MeshStandardMaterial({
        map: rockMap,
        color: 0xffffff,
        roughness: 0.96,
        metalness: 0.04,
        flatShading: true,
      })
      const inst = new THREE.InstancedMesh(this.lumpyRock(variant * 7.3 + 1), mat, perVariant)
      for (let i = 0; i < perVariant; i++) {
        const a = Math.random() * Math.PI * 2
        const r = 30.2 + Math.random() * 2.0
        const pos = new THREE.Vector3(Math.cos(a) * r, (Math.random() - 0.5) * 1.4, Math.sin(a) * r)
        e.set(Math.random() * 6, Math.random() * 6, Math.random() * 6)
        q.setFromEuler(e)
        const sc = 0.06 + Math.pow(Math.random(), 3) * 0.34
        m.compose(pos, q, new THREE.Vector3(sc * (0.75 + Math.random() * 0.6), sc, sc * (0.75 + Math.random() * 0.6)))
        inst.setMatrixAt(i, m)
        const g = 0.55 + Math.random() * 0.45
        color.setRGB(g * 1.05, g * 0.93, g * 0.82)
        inst.setColorAt(i, color)
      }
      inst.instanceMatrix.needsUpdate = true
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true
      group.add(inst)
    }
    this.beltGroup = group
    this.root.add(group)
  }

  private buildCeresAndBeltHit() {
    // Dwarf Planet Ceres (largest body in the Main Asteroid Belt, r = 31.1, with Occator bright spot)
    const S = 128
    const c = document.createElement('canvas')
    c.width = S * 2
    c.height = S
    const ctx = c.getContext('2d')!
    const img = ctx.createImageData(S * 2, S)
    for (let y = 0; y < S; y++) {
      const lat = (0.5 - (y + 0.5) / S) * Math.PI
      const cl = Math.cos(lat), py = Math.sin(lat)
      for (let x = 0; x < S * 2; x++) {
        const lon = ((x + 0.5) / (S * 2)) * Math.PI * 2
        const px = cl * Math.cos(lon), pz = cl * Math.sin(lon)
        const n = G.fbm3(px * 4.2 + 3.1, py * 4.2, pz * 4.2, 4)
        const crater = Math.max(0, G.fbm3(px * 11 + 8, py * 11, pz * 11, 2) - 0.62) * 85
        // Bright sodium-carbonate salt dome (Occator Crater)
        const occator = Math.exp(-((px - 0.85) ** 2 + (py - 0.18) ** 2 + (pz - 0.45) ** 2) * 55) * 165
        const v = Math.min(250, Math.max(38, 72 + n * 76 - crater + occator))
        const idx = (y * S * 2 + x) * 4
        img.data[idx] = v
        img.data[idx + 1] = v * 0.98
        img.data[idx + 2] = v * 0.96 + occator * 0.15
        img.data[idx + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace

    const ceresMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.66, 28, 24),
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.88,
        metalness: 0.05,
        emissive: new THREE.Color(0x94a3b8),
        emissiveIntensity: 0.10,
      })
    )
    ceresMesh.name = 'Sabuk Asteroid'
    ceresMesh.position.set(Math.cos(this.ceresAngle) * 31.1, 0.25, Math.sin(this.ceresAngle) * 31.1)
    this.root.add(ceresMesh)

    const beltHit = new THREE.Mesh(
      new THREE.TorusGeometry(31.2, 1.55, 10, 64),
      new THREE.MeshBasicMaterial({ visible: false })
    )
    beltHit.rotation.x = Math.PI / 2
    beltHit.name = 'Sabuk Asteroid'
    this.root.add(beltHit)

    return { ceresMesh, beltHit }
  }

  // ---------------------------------------------------------------- comet
  private buildComet() {
    const head = new THREE.Group()
    const core = new THREE.Mesh(
      this.lumpyRock(11.7, 2),
      new THREE.MeshStandardMaterial({ color: 0x9aa6b8, emissive: 0x6aa7ff, emissiveIntensity: 0.55, roughness: 0.9, flatShading: true })
    )
    core.scale.setScalar(0.62)
    core.name = 'Komet'
    head.add(core)
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(1.3, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    head.add(glow)

    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(2.3, 14, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    )
    hit.name = 'Komet'
    head.add(hit)

    this.root.add(head)

    const n = this.cometTailCount
    const positions = new Float32Array(n * 3)
    const colors = new Float32Array(n * 3)
    const offsets = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const t = i / n
      offsets[i * 3] = (Math.random() - 0.5) * (0.4 + t * 2.6)
      offsets[i * 3 + 1] = (Math.random() - 0.5) * (0.4 + t * 2.6)
      offsets[i * 3 + 2] = (Math.random() - 0.5) * (0.4 + t * 2.6)
      const f = Math.pow(1 - t, 1.6)
      colors[i * 3] = 0.55 * f
      colors[i * 3 + 1] = 0.8 * f
      colors[i * 3 + 2] = 1.0 * f
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    const tail = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        size: 0.9,
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    tail.frustumCulled = false
    this.root.add(tail)
    return { head, core, hit, tail, offsets }
  }

  private updateComet(delta: number) {
    // Elliptical orbit around the Sun (focus at origin), fast near perihelion, slow far away
    const p = 30
    const ecc = 0.78
    const r = p / (1 + ecc * Math.cos(this.cometAngle))
    this.cometAngle += 0.11 * Math.pow(p / r, 2) * delta
    const x = r * Math.cos(this.cometAngle)
    const z = r * Math.sin(this.cometAngle)
    const pos = new THREE.Vector3(x, 0, z).applyEuler(new THREE.Euler(0.5, 0.7, 0))
    this.cometHead.position.copy(pos)

    // Tail always points away from the Sun; longer when close to it
    const away = pos.clone().normalize()
    const len = THREE.MathUtils.clamp(520 / Math.max(r, 12), 6, 34)
    const attr = this.cometTail.geometry.getAttribute('position') as THREE.BufferAttribute
    const n = this.cometTailCount
    for (let i = 0; i < n; i++) {
      const t = i / n
      attr.setXYZ(
        i,
        pos.x + away.x * t * len + this.cometTailOffsets[i * 3],
        pos.y + away.y * t * len + this.cometTailOffsets[i * 3 + 1],
        pos.z + away.z * t * len + this.cometTailOffsets[i * 3 + 2]
      )
    }
    attr.needsUpdate = true
  }

  // ---------------------------------------------------------------- moons & satellite
  /** Adds small orbiting moons as children of a planet holder, optionally named & textured for selection. */
  public attachMoons(
    planet: THREE.Object3D,
    moons: {
      name?: string
      radius: number
      color: number
      orbit: number
      speed: number
      phase?: number
      texture?: THREE.Texture
      atmosphereColor?: number
    }[]
  ): THREE.Mesh[] {
    const created: THREE.Mesh[] = []
    moons.forEach((m) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(m.radius, 24, 24),
        new THREE.MeshStandardMaterial({
          color: m.texture ? 0xffffff : m.color,
          map: m.texture ?? null,
          roughness: 0.82,
          emissive: new THREE.Color(m.color),
          emissiveIntensity: 0.08,
        })
      )
      if (m.name) {
        mesh.name = m.name
        // Add generous invisible click proxy child so small orbiting moons are effortless to select
        const hit = new THREE.Mesh(
          new THREE.SphereGeometry(Math.max(m.radius * 2.4, 1.05), 12, 10),
          new THREE.MeshBasicMaterial({ visible: false })
        )
        hit.name = m.name
        mesh.add(hit)
      }
      if (m.atmosphereColor !== undefined) {
        const haze = new THREE.Mesh(
          new THREE.SphereGeometry(m.radius * 1.13, 20, 20),
          new THREE.MeshBasicMaterial({
            color: m.atmosphereColor,
            transparent: true,
            opacity: 0.26,
            side: THREE.BackSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
        mesh.add(haze)
      }
      mesh.castShadow = SOLAR_QUALITY.SHADOWS
      mesh.receiveShadow = SOLAR_QUALITY.SHADOWS
      planet.add(mesh)
      const phase = m.phase ?? Math.random() * 6
      mesh.position.set(Math.cos(phase) * m.orbit, 0, Math.sin(phase) * m.orbit)
      this.moons.push({ mesh, orbit: m.orbit, speed: m.speed, phase })
      created.push(mesh)
    })
    return created
  }

  /** A tiny satellite with solar panels orbiting the given planet (visible on close focus). */
  public attachSatellite(planet: THREE.Object3D, orbitRadius: number) {
    const sat = new THREE.Group()
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.16, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.8, roughness: 0.3 })
    )
    sat.add(body)
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, emissive: 0x1d4ed8, emissiveIntensity: 0.4, metalness: 0.6, roughness: 0.3 })
    ;[-1, 1].forEach((s) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.01, 0.16), panelMat)
      panel.position.x = s * 0.27
      sat.add(panel)
    })
    sat.userData.orbit = orbitRadius
    planet.add(sat)
    this.satellite = sat
  }

  // ---------------------------------------------------------------- rocket
  private buildRocket() {
    const group = new THREE.Group()
    const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.4, roughness: 0.35 })
    const red = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.3, roughness: 0.4 })
    const dark = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 })

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.8, 20), white)
    body.rotation.x = Math.PI / 2
    group.add(body)

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 20), red)
    nose.rotation.x = Math.PI / 2
    nose.position.z = 1.3
    group.add(nose)

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.16, 20), red)
    band.rotation.x = Math.PI / 2
    band.position.z = -0.2
    group.add(band)

    const window = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 0.8 })
    )
    window.position.set(0, 0.27, 0.45)
    group.add(window)

    for (let i = 0; i < 3; i++) {
      const pivot = new THREE.Group()
      pivot.rotation.z = (i * Math.PI * 2) / 3
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.55, 0.65), red)
      fin.position.set(0, 0.42, -0.65)
      pivot.add(fin)
      group.add(pivot)
    }

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, 0.24, 16), dark)
    nozzle.rotation.x = Math.PI / 2
    nozzle.position.z = -1.0
    group.add(nozzle)

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.9, 14),
      new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    flame.rotation.x = -Math.PI / 2 // tip points backwards (-z)
    flame.position.z = -1.6
    group.add(flame)
    const core = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.55, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    core.rotation.x = -Math.PI / 2
    core.position.z = -1.42
    group.add(core)

    group.scale.setScalar(1.7)
    return { group, flame }
  }

  // ---------------------------------------------------------------- spaceship
  private buildShip() {
    const group = new THREE.Group()
    const hull = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 })
    const accent = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide })

    const fuselage = new THREE.Mesh(new THREE.ConeGeometry(0.4, 3.2, 20), hull)
    fuselage.rotation.x = Math.PI / 2 // tip forward (+z)
    fuselage.position.z = 0.1
    group.add(fuselage)

    const cockpit = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 })
    )
    cockpit.scale.set(0.9, 0.7, 1.7)
    cockpit.position.set(0, 0.26, 0.55)
    group.add(cockpit)

    // Swept wings (double-sided triangles) + tail fin
    const wingGeo = (side: number) => {
      const g = new THREE.BufferGeometry()
      const v = new Float32Array([
        0, 0, 0.7, 0, 0, -1.3, side * 1.9, -0.1, -1.4,
      ])
      g.setAttribute('position', new THREE.BufferAttribute(v, 3))
      g.computeVertexNormals()
      return g
    }
    group.add(new THREE.Mesh(wingGeo(1), accent))
    group.add(new THREE.Mesh(wingGeo(-1), accent))
    const fin = new THREE.BufferGeometry()
    fin.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0.15, -0.6, 0, 0.85, -1.5, 0, 0.15, -1.5]), 3))
    fin.computeVertexNormals()
    group.add(new THREE.Mesh(fin, accent))

    const flames: THREE.Mesh[] = []
    ;[-0.24, 0.24].forEach((x) => {
      const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.3, 12), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.4 }))
      eng.rotation.x = Math.PI / 2
      eng.position.set(x, 0, -1.55)
      group.add(eng)
      const f = new THREE.Mesh(
        new THREE.ConeGeometry(0.13, 0.8, 12),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
      )
      f.rotation.x = -Math.PI / 2
      f.position.set(x, 0, -2.0)
      group.add(f)
      flames.push(f)
    })

    // Blinking navigation lights on the wing tips
    const lights: THREE.Mesh[] = []
    ;[
      { x: 1.9, color: 0x22c55e },
      { x: -1.9, color: 0xef4444 },
    ].forEach((l) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: l.color }))
      m.position.set(l.x, -0.1, -1.4)
      group.add(m)
      lights.push(m)
    })

    group.scale.setScalar(1.5)
    return { group, flames, lights }
  }

  // ---------------------------------------------------------------- UFO + alien
  private buildUfo() {
    const group = new THREE.Group()

    const disc = new THREE.Mesh(
      new THREE.SphereGeometry(1, 40, 20),
      new THREE.MeshStandardMaterial({ color: 0xa8b3c4, metalness: 0.95, roughness: 0.22 })
    )
    disc.scale.set(1.7, 0.3, 1.7)
    group.add(disc)

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(1.62, 0.07, 10, 48),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.3 })
    )
    rim.rotation.x = Math.PI / 2
    group.add(rim)

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.8, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x9be7ff, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1, emissive: 0x22d3ee, emissiveIntensity: 0.25 })
    )
    dome.position.y = 0.18
    group.add(dome)

    // Little green alien pilot 👽
    const alien = new THREE.Group()
    const skin = new THREE.MeshStandardMaterial({ color: 0x84f03a, roughness: 0.55, emissive: 0x3f8f10, emissiveIntensity: 0.35 })
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 20), skin)
    head.scale.set(0.9, 1.15, 0.95)
    head.position.y = 0.42
    alien.add(head)
    const torso = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 12), skin)
    torso.position.y = 0.06
    torso.rotation.x = Math.PI
    alien.add(torso)
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x050505 })
    ;[-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), eyeMat)
      eye.scale.set(1.2, 0.62, 0.5)
      eye.position.set(s * 0.15, 0.46, 0.29)
      eye.rotation.z = -s * 0.5 // slanted alien eyes
      alien.add(eye)
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }))
      glint.position.set(s * 0.13, 0.49, 0.335)
      alien.add(glint)
    })
    const antennaMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
    ;[-1, 1].forEach((s) => {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 6), skin)
      stalk.position.set(s * 0.14, 0.86, 0)
      stalk.rotation.z = -s * 0.35
      alien.add(stalk)
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), antennaMat)
      tip.position.set(s * 0.2, 0.98, 0)
      alien.add(tip)
    })
    alien.position.y = 0.1
    group.add(alien)

    // Rotating ring of colour-cycling lights
    const lights = new THREE.Group()
    const lightMats: THREE.MeshBasicMaterial[] = []
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff })
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), mat)
      l.position.set(Math.cos(a) * 1.55, -0.02, Math.sin(a) * 1.55)
      lights.add(l)
      lightMats.push(mat)
    }
    group.add(lights)

    // Tractor beam
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(1.25, 3.4, 28, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x86efac,
        transparent: true,
        opacity: 0.13,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    )
    beam.position.y = -1.85
    beam.visible = false // tractor beam removed (visual clutter)
    group.add(beam)

    group.scale.setScalar(1.6)
    return { group, lights, lightMats, beam }
  }

  // ---------------------------------------------------------------- trails
  private makeTrail(color: number, n: number, spacing: number) {
    const positions = new Float32Array(n * 3)
    const colors = new Float32Array(n * 3)
    const base = new THREE.Color(color)
    for (let i = 0; i < n; i++) {
      const f = Math.pow(1 - i / n, 1.7)
      colors[i * 3] = base.r * f
      colors[i * 3 + 1] = base.g * f
      colors[i * 3 + 2] = base.b * f
      positions.set([0, -9999, 0], i * 3) // parked off-screen until filled
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    const points = new THREE.Points(
      g,
      new THREE.PointsMaterial({ size: 0.85, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    points.frustumCulled = false
    this.root.add(points)
    return { points, hist: [] as THREE.Vector3[], n, spacing }
  }

  private pushTrail(trail: { points: THREE.Points; hist: THREE.Vector3[]; n: number; spacing: number }, world: THREE.Vector3) {
    const last = trail.hist[0]
    if (!last || last.distanceTo(world) > trail.spacing) {
      trail.hist.unshift(world.clone())
      if (trail.hist.length > trail.n) trail.hist.pop()
    }
    const attr = trail.points.geometry.getAttribute('position') as THREE.BufferAttribute
    for (let i = 0; i < trail.n; i++) {
      const h = trail.hist[i]
      if (h) {
        const jitter = 0.06 + i * 0.006 // plasma spreads out with age
        attr.setXYZ(i, h.x + (Math.random() - 0.5) * jitter, h.y + (Math.random() - 0.5) * jitter, h.z + (Math.random() - 0.5) * jitter)
      } else {
        attr.setXYZ(i, 0, -9999, 0)
      }
    }
    attr.needsUpdate = true
  }

  // ---------------------------------------------------------------- per-frame
  private place(obj: THREE.Object3D, pos: THREE.Vector3, ahead: THREE.Vector3) {
    obj.position.copy(pos)
    obj.lookAt(ahead)
  }

  private shipManual = false

  /** The player's ship: exposes the scripted ship object and lets the cockpit take control of it. */
  public get shipObject(): THREE.Group {
    return this.ship
  }

  public setShipManual(manual: boolean) {
    this.shipManual = manual
    this.ship.visible = !manual // first-person: the hull is not visible from inside
  }

  private orbitTime = 0

  public update(delta: number, orbitTimeScale = 1) {
    this.time += delta
    this.orbitTime += delta * orbitTimeScale
    const t = this.time
    const ot = this.orbitTime

    if (this.beltGroup) this.beltGroup.rotation.y += 0.02 * delta * orbitTimeScale

    this.ceresAngle += 0.14 * delta * orbitTimeScale
    this.ceresMesh.position.set(
      Math.cos(this.ceresAngle) * 31.1,
      Math.sin(this.ceresAngle * 1.4) * 0.45,
      Math.sin(this.ceresAngle) * 31.1
    )
    this.ceresMesh.rotation.y += 0.6 * delta

    this.updateComet(delta * orbitTimeScale)

    // Moons around their parent planets (respects focus time dilation!)
    this.moons.forEach((m) => {
      const a = ot * m.speed + m.phase
      m.mesh.position.set(Math.cos(a) * m.orbit, Math.sin(a * 0.7) * m.orbit * 0.06, Math.sin(a) * m.orbit)
      m.mesh.rotation.y = -a + Math.PI * 0.5
    })
    if (this.satellite) {
      const r = this.satellite.userData.orbit as number
      const a = t * 2.4
      this.satellite.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.55, Math.sin(a) * r * 0.8)
      this.satellite.rotation.y = a
    }

    // Rocket: tilted elliptical loop around the inner system
    const rocketPos = (u: number) =>
      new THREE.Vector3(Math.cos(u) * 40, Math.sin(u * 2) * 5 + 3, Math.sin(u) * 26)
    const ru = t * 0.23
    this.place(this.rocket, rocketPos(ru), rocketPos(ru + 0.05))
    if (this.rocketTrail) this.pushTrail(this.rocketTrail, this.rocket.localToWorld(new THREE.Vector3(0, 0, -2.6)))
    this.rocketFlame.scale.set(1 + Math.sin(t * 40) * 0.12, 1 + Math.sin(t * 31) * 0.18, 1 + Math.sin(t * 40) * 0.12)

    // Spaceship: wide, slow figure-of-eight through the outer system
    const shipPos = (u: number) =>
      new THREE.Vector3(Math.sin(u) * 58, Math.sin(u * 2) * 9 - 4, Math.sin(u * 2 + 1.2) * 34 + Math.cos(u) * 12)
    const su = t * 0.12 + 2
    if (!this.shipManual) this.place(this.ship, shipPos(su), shipPos(su + 0.04))
    this.shipFlames.forEach((f, i) => f.scale.set(1, 1 + Math.sin(t * 35 + i) * 0.2, 1))
    const blink = Math.sin(t * 6) > 0
    this.shipLights.forEach((l) => (l.visible = blink))

    // UFO: hovers and drifts in a lazy circle with a bob and a slight wobble
    const ua = t * 0.28
    this.ufo.position.set(
      22 + Math.cos(ua) * 9,
      7 + Math.sin(t * 1.7) * 0.9,
      -24 + Math.sin(ua) * 9
    )
    this.ufo.rotation.z = Math.sin(t * 1.3) * 0.12
    this.ufo.rotation.x = Math.cos(t * 1.1) * 0.1
    this.ufoLights.rotation.y = t * 2.2
    this.ufoLightMats.forEach((m, i) => m.color.setHSL(((t * 0.5 + i / 10) % 1), 1, 0.6))
    ;(this.ufoBeam.material as THREE.MeshBasicMaterial).opacity = 0.1 + Math.sin(t * 5) * 0.03
  }
}
