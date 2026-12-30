import * as THREE from 'three'

// Procedural Canvas Texture Generator for Solar System Bodies
// Creates rich, realistic planetary textures without needing external image downloads

export class SolarTextureGenerator {
  // ---------- Seamless 3D value-noise helpers (sampled on the sphere => no seam, no pole pinching) ----------
  public static hash3(x: number, y: number, z: number): number {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177)
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295
  }

  public static noise3(x: number, y: number, z: number): number {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
    const xf = x - xi, yf = y - yi, zf = z - zi
    const u = xf * xf * (3 - 2 * xf)
    const v = yf * yf * (3 - 2 * yf)
    const w = zf * zf * (3 - 2 * zf)
    const h = SolarTextureGenerator.hash3
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t
    const x00 = lerp(h(xi, yi, zi), h(xi + 1, yi, zi), u)
    const x10 = lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u)
    const x01 = lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u)
    const x11 = lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u)
    return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w)
  }

  public static fbm3(x: number, y: number, z: number, octaves: number): number {
    let sum = 0, amp = 0.5, freq = 1, norm = 0
    for (let i = 0; i < octaves; i++) {
      sum += amp * SolarTextureGenerator.noise3(x * freq, y * freq, z * freq)
      norm += amp
      amp *= 0.5
      freq *= 2.03
    }
    return sum / norm
  }

  public static smoothstep(a: number, b: number, x: number): number {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }

  public static mixRgb(a: number[], b: number[], t: number): number[] {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  }

  // ---------- Earth maps (colour / bump / city lights / roughness) ----------
  // A fast low-res set is built synchronously so the scene starts instantly; a 2048x1024 set is then
  // generated in small time slices in the background (upgradeEarthMaps) and swapped in when ready.
  private static earthMaps: {
    color: THREE.CanvasTexture
    bump: THREE.CanvasTexture
    lights: THREE.CanvasTexture
    rough: THREE.CanvasTexture
  } | null = null

  private static makeEarthState(W: number, H: number) {
    const mk = () => {
      const c = document.createElement('canvas')
      c.width = W
      c.height = H
      const ctx = c.getContext('2d')!
      return { c, ctx, img: ctx.createImageData(W, H) }
    }
    return { W, H, color: mk(), bump: mk(), lights: mk(), rough: mk() }
  }

  private static earthRows(st: ReturnType<typeof SolarTextureGenerator.makeEarthState>, y0: number, y1: number) {
    const G = SolarTextureGenerator
    const { W, H } = st
    const SEA = 0.54
    const deepOcean = [7, 30, 84]
    const midOcean = [14, 72, 140]
    const shallow = [40, 138, 190]
    const beach = [214, 196, 146]
    const forest = [34, 82, 40]
    const grass = [82, 128, 60]
    const desert = [206, 168, 104]
    const tundra = [122, 126, 104]
    const rock = [112, 98, 86]
    const snow = [246, 248, 251]

    for (let y = y0; y < y1; y++) {
      const lat = (0.5 - (y + 0.5) / H) * Math.PI
      const cl = Math.cos(lat)
      const py = Math.sin(lat)
      const absLat = Math.abs(py)
      for (let x = 0; x < W; x++) {
        const lon = ((x + 0.5) / W) * Math.PI * 2
        const px = cl * Math.cos(lon)
        const pz = cl * Math.sin(lon)

        // Domain-warped elevation => organic, fractal coastlines
        const wx = G.fbm3(px * 2.6 + 11, py * 2.6, pz * 2.6, 3) - 0.5
        const wy = G.fbm3(px * 2.6, py * 2.6 + 23, pz * 2.6, 3) - 0.5
        const wz = G.fbm3(px * 2.6, py * 2.6, pz * 2.6 + 37, 3) - 0.5
        const e = G.fbm3(px * 1.5 + wx * 0.7, py * 1.5 + wy * 0.7, pz * 1.5 + wz * 0.7, 6)
        const moisture = G.fbm3(px * 2.2 + 91, py * 2.2 + 5, pz * 2.2 + 61, 4)
        const detail = G.fbm3(px * 14, py * 14, pz * 14, 3)

        let rgb: number[]
        let bump: number
        const isLand = e >= SEA
        if (e < SEA) {
          const depth = (SEA - e) / SEA
          const t = Math.min(1, depth * 5)
          rgb = G.mixRgb(shallow, midOcean, G.smoothstep(0, 0.5, t))
          rgb = G.mixRgb(rgb, deepOcean, G.smoothstep(0.45, 1, t))
          bump = 40
        } else {
          const h = Math.min(1, ((e - SEA) / (1 - SEA)) * 2.4)
          rgb = G.mixRgb(forest, grass, G.smoothstep(0.4, 0.62, moisture))
          const dryness = G.smoothstep(0.52, 0.4, moisture) * (1 - G.smoothstep(0.35, 0.65, absLat))
          rgb = G.mixRgb(rgb, desert, dryness)
          rgb = G.mixRgb(rgb, tundra, G.smoothstep(0.66, 0.82, absLat))
          rgb = G.mixRgb(rgb, rock, G.smoothstep(0.3, 0.6, h))
          rgb = G.mixRgb(rgb, snow, G.smoothstep(0.62, 0.85, h))
          rgb = G.mixRgb(beach, rgb, G.smoothstep(0, 0.05, h))
          bump = 70 + h * 185
        }

        const iceEdge = 0.83 + (G.fbm3(px * 5 + 3, py * 5, pz * 5, 3) - 0.5) * 0.14
        const ice = G.smoothstep(iceEdge, iceEdge + 0.07, absLat)
        rgb = G.mixRgb(rgb, snow, ice)
        if (ice > 0.5) bump = Math.max(bump, 110)

        const shade = 0.88 + detail * 0.24
        const i = (y * W + x) * 4
        const cd = st.color.img.data
        cd[i] = Math.min(255, rgb[0] * shade)
        cd[i + 1] = Math.min(255, rgb[1] * shade)
        cd[i + 2] = Math.min(255, rgb[2] * shade)
        cd[i + 3] = 255
        const bv = Math.min(255, bump * (0.9 + detail * 0.2))
        const bd = st.bump.img.data
        bd[i] = bd[i + 1] = bd[i + 2] = bv
        bd[i + 3] = 255

        // City lights: clustered dots on low/mid-latitude land (masked to the night side in the shader)
        let L = 0
        if (isLand && ice < 0.2) {
          const cluster = G.smoothstep(0.6, 0.78, G.fbm3(px * 6 + 70, py * 6, pz * 6, 4))
          const dots = G.smoothstep(0.55, 0.75, G.fbm3(px * 42, py * 42, pz * 42, 2))
          L = cluster * dots * (1 - G.smoothstep(0.55, 0.8, absLat))
        }
        const ld = st.lights.img.data
        ld[i] = 255 * L
        ld[i + 1] = 190 * L
        ld[i + 2] = 100 * L
        ld[i + 3] = 255

        // Roughness: glossy oceans, matte land, semi-matte ice
        const rv = ice > 0.5 ? 200 : isLand ? 215 : 62
        const rd = st.rough.img.data
        rd[i] = rd[i + 1] = rd[i + 2] = rv
        rd[i + 3] = 255
      }
    }
  }

  private static earthFinish(st: ReturnType<typeof SolarTextureGenerator.makeEarthState>) {
    const tex = (layer: typeof st.color, srgb: boolean, repeat = true) => {
      layer.ctx.putImageData(layer.img, 0, 0)
      const t = new THREE.CanvasTexture(layer.c)
      if (repeat) t.wrapS = THREE.RepeatWrapping
      t.wrapT = THREE.ClampToEdgeWrapping
      if (srgb) t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 8
      return t
    }
    return {
      color: tex(st.color, true),
      bump: tex(st.bump, false),
      lights: tex(st.lights, true),
      rough: tex(st.rough, false),
    }
  }

  private static buildEarthMaps() {
    if (SolarTextureGenerator.earthMaps) return SolarTextureGenerator.earthMaps
    const st = SolarTextureGenerator.makeEarthState(512, 256)
    SolarTextureGenerator.earthRows(st, 0, st.H)
    SolarTextureGenerator.earthMaps = SolarTextureGenerator.earthFinish(st)
    return SolarTextureGenerator.earthMaps
  }

  /** Builds 2048x1024 Earth maps in time slices (keeps the UI smooth) and hands them to onReady. */
  public static upgradeEarthMaps(
    onReady: (maps: { color: THREE.CanvasTexture; bump: THREE.CanvasTexture; lights: THREE.CanvasTexture; rough: THREE.CanvasTexture }) => void,
    isCancelled: () => boolean = () => false
  ) {
    const st = SolarTextureGenerator.makeEarthState(2048, 1024)
    const ROWS = 8
    let y = 0
    const step = () => {
      if (isCancelled()) return
      const t0 = performance.now()
      // Fill the slice budget (~10 ms) so generation stays invisible in the frame time
      while (y < st.H && performance.now() - t0 < 10) {
        SolarTextureGenerator.earthRows(st, y, Math.min(y + ROWS, st.H))
        y += ROWS
      }
      if (y < st.H) {
        setTimeout(step, 12)
      } else {
        SolarTextureGenerator.earthMaps = SolarTextureGenerator.earthFinish(st)
        onReady(SolarTextureGenerator.earthMaps)
      }
    }
    setTimeout(step, 800) // let the first frames render before starting
  }

  // 1. Earth Surface Texture (fractal continents, biomes, shallow seas, polar ice)
  public static createEarthTexture(): THREE.CanvasTexture {
    return SolarTextureGenerator.buildEarthMaps().color
  }

  // 1b. Earth height map (mountains / continents relief) for bumpMap
  public static createEarthBumpTexture(): THREE.CanvasTexture {
    return SolarTextureGenerator.buildEarthMaps().bump
  }

  public static createEarthLightsTexture(): THREE.CanvasTexture {
    return SolarTextureGenerator.buildEarthMaps().lights
  }

  public static createEarthRoughnessTexture(): THREE.CanvasTexture {
    return SolarTextureGenerator.buildEarthMaps().rough
  }

  // 2. Earth Clouds Layer Texture (fractal cloud cover with soft alpha)
  public static createCloudTexture(): THREE.CanvasTexture {
    const G = SolarTextureGenerator
    const W = 1024
    const H = 512
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')!
    const img = ctx.createImageData(W, H)

    for (let y = 0; y < H; y++) {
      const lat = (0.5 - (y + 0.5) / H) * Math.PI
      const cl = Math.cos(lat)
      const py = Math.sin(lat)
      for (let x = 0; x < W; x++) {
        const lon = ((x + 0.5) / W) * Math.PI * 2
        const px = cl * Math.cos(lon)
        const pz = cl * Math.sin(lon)
        // Stretch along longitude for band-like weather systems
        const c = G.fbm3(px * 2.4 + 200, py * 3.4, pz * 2.4, 6)
        const cover = G.smoothstep(0.5, 0.72, c)
        const shade = 235 + (G.fbm3(px * 9, py * 9, pz * 9, 3) - 0.5) * 40
        const i = (y * W + x) * 4
        img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.min(255, shade)
        img.data[i + 3] = cover * 235
      }
    }
    ctx.putImageData(img, 0, 0)

    const texture = new THREE.CanvasTexture(canvas)
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.ClampToEdgeWrapping
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }

  // Generic per-pixel planet painter: fn receives sphere coordinates and returns [r,g,b] (0-255)
  private static paintPlanet(
    W: number,
    H: number,
    fn: (px: number, py: number, pz: number, lat: number, lon: number) => number[]
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')!
    const img = ctx.createImageData(W, H)
    for (let y = 0; y < H; y++) {
      const lat = (0.5 - (y + 0.5) / H) * Math.PI
      const cl = Math.cos(lat)
      const py = Math.sin(lat)
      for (let x = 0; x < W; x++) {
        const lon = ((x + 0.5) / W) * Math.PI * 2
        const c = fn(cl * Math.cos(lon), py, cl * Math.sin(lon), lat, lon)
        const i = (y * W + x) * 4
        img.data[i] = Math.max(0, Math.min(255, c[0]))
        img.data[i + 1] = Math.max(0, Math.min(255, c[1]))
        img.data[i + 2] = Math.max(0, Math.min(255, c[2]))
        img.data[i + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
    const texture = new THREE.CanvasTexture(canvas)
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.ClampToEdgeWrapping
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    return texture
  }

  // Multi-stop colour ramp, t in 0..1
  public static ramp(stops: number[][], t: number): number[] {
    const n = stops.length - 1
    const f = Math.min(0.9999, Math.max(0, t)) * n
    const i = Math.floor(f)
    return SolarTextureGenerator.mixRgb(stops[i], stops[i + 1], f - i)
  }

  // Cratered terrain: distance-based craters from a jittered 3D grid. Returns 0 (none) .. ~1 (rim)
  public static craters(px: number, py: number, pz: number, scale: number): number {
    const G = SolarTextureGenerator
    const x = px * scale, y = py * scale, z = pz * scale
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
    let out = 0
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          const cx = xi + dx, cy = yi + dy, cz = zi + dz
          const h = G.hash3(cx, cy, cz)
          if (h < 0.45) continue // not every cell has a crater
          const ox = cx + G.hash3(cx + 17, cy, cz)
          const oy = cy + G.hash3(cx, cy + 31, cz)
          const oz = cz + G.hash3(cx, cy, cz + 47)
          const d = Math.hypot(x - ox, y - oy, z - oz)
          const r = 0.16 + h * 0.3
          if (d < r) {
            const u = d / r
            // dark floor, bright raised rim
            out = Math.max(out, u > 0.78 ? (u - 0.78) / 0.22 * 0.9 : -0.55 * (1 - u))
          }
        }
      }
    }
    return out
  }

  // 3. Jupiter: turbulent cloud belts + Great Red Spot
  public static createJupiterTexture(): THREE.CanvasTexture {
    const G = SolarTextureGenerator
    const stops = [
      [120, 78, 52], [176, 120, 78], [222, 190, 146], [244, 232, 208], [198, 146, 100], [150, 96, 62],
    ]
    return G.paintPlanet(1024, 512, (px, py, pz, lat, lon) => {
      const warp = G.fbm3(px * 3 + 5, py * 6, pz * 3, 4) - 0.5
      const y = py + warp * 0.11
      const band = 0.5 + 0.5 * Math.sin(y * 26 + 2.2 * (G.fbm3(px * 1.6, py * 2.2, pz * 1.6, 3) - 0.5))
      const streak = G.fbm3(px * 9, py * 46, pz * 9, 4)
      let rgb = G.ramp(stops, band * 0.75 + streak * 0.35 - 0.05)
      // Great Red Spot
      let dl = lon - Math.PI * 1.15
      if (dl > Math.PI) dl -= Math.PI * 2
      if (dl < -Math.PI) dl += Math.PI * 2
      const gx = (dl * Math.cos(lat)) / 0.2
      const gy = (lat + 0.32) / 0.085
      const gd = Math.sqrt(gx * gx + gy * gy)
      if (gd < 1.4) {
        const swirl = G.fbm3(px * 14, py * 14, pz * 14, 3)
        const spot = G.mixRgb([196, 82, 52], [232, 150, 110], swirl)
        rgb = G.mixRgb(rgb, spot, G.smoothstep(1.4, 0.7, gd))
      }
      const pole = G.smoothstep(0.75, 1, Math.abs(py)) // slightly darker, bluish poles
      return G.mixRgb(rgb, [110, 100, 105], pole * 0.5)
    })
  }

  // 4. Saturn: softer golden bands
  public static createSaturnTexture(): THREE.CanvasTexture {
    const G = SolarTextureGenerator
    const stops = [[176, 146, 96], [212, 184, 128], [234, 214, 164], [242, 228, 188], [204, 176, 120]]
    return G.paintPlanet(1024, 512, (px, py, pz) => {
      const warp = G.fbm3(px * 2.5 + 9, py * 5, pz * 2.5, 3) - 0.5
      const y = py + warp * 0.05
      const band = 0.5 + 0.5 * Math.sin(y * 34 + 1.4 * Math.sin(y * 9))
      const fine = G.fbm3(px * 6, py * 40, pz * 6, 3)
      const rgb = G.ramp(stops, band * 0.6 + fine * 0.5 - 0.05)
      return G.mixRgb(rgb, [150, 140, 120], G.smoothstep(0.82, 1, Math.abs(py)) * 0.5)
    })
  }

  // 6. Mars: rust highlands, dark basalt plains, polar caps, craters
  public static createMarsTexture(): THREE.CanvasTexture {
    const G = SolarTextureGenerator
    return G.paintPlanet(768, 384, (px, py, pz) => {
      const wx = G.fbm3(px * 2 + 3, py * 2, pz * 2, 3) - 0.5
      const e = G.fbm3(px * 2.1 + wx, py * 2.1 + wx * 0.6, pz * 2.1, 6)
      const dust = G.fbm3(px * 5 + 40, py * 5, pz * 5, 4)
      let rgb = G.mixRgb([150, 66, 38], [206, 134, 88], G.smoothstep(0.35, 0.65, dust))
      rgb = G.mixRgb(rgb, [78, 46, 38], G.smoothstep(0.5, 0.36, e) * 0.85) // dark maria
      const cr = G.craters(px, py, pz, 7)
      rgb = rgb.map((c) => c * (1 + cr * 0.22))
      const capEdge = 0.86 + (G.fbm3(px * 6, py * 6, pz * 6, 3) - 0.5) * 0.1
      return G.mixRgb(rgb, [244, 244, 248], G.smoothstep(capEdge, capEdge + 0.05, Math.abs(py)))
    })
  }

  // 7. Mercury: grey, heavily cratered
  public static createMercuryTexture(): THREE.CanvasTexture {
    const G = SolarTextureGenerator
    return G.paintPlanet(768, 384, (px, py, pz) => {
      const base = 118 + (G.fbm3(px * 4, py * 4, pz * 4, 5) - 0.5) * 70
      const c1 = G.craters(px, py, pz, 5)
      const c2 = G.craters(px + 7, py + 3, pz + 5, 12)
      const v = base * (1 + c1 * 0.3 + c2 * 0.2)
      return [v * 1.02, v * 0.98, v * 0.93]
    })
  }

  // 8. Venus: thick swirling cream-yellow sulfuric clouds
  public static createVenusTexture(): THREE.CanvasTexture {
    const G = SolarTextureGenerator
    const stops = [[176, 128, 72], [214, 170, 100], [236, 206, 140], [248, 232, 184]]
    return G.paintPlanet(768, 384, (px, py, pz) => {
      const wx = G.fbm3(px * 2 + 1, py * 3, pz * 2, 3) - 0.5
      const wy = G.fbm3(px * 2, py * 3 + 9, pz * 2, 3) - 0.5
      const c = G.fbm3(px * 2.2 + wx * 1.4, py * 4 + wy * 1.4, pz * 2.2, 6)
      const chevron = 0.5 + 0.5 * Math.sin((py + wy * 0.3) * 14)
      return G.ramp(stops, c * 0.85 + chevron * 0.25 - 0.1)
    })
  }

  // 8b. Uranus: pale cyan ice giant, faint bands
  public static createUranusTexture(): THREE.CanvasTexture {
    const G = SolarTextureGenerator
    return G.paintPlanet(512, 256, (px, py, pz) => {
      const band = 0.5 + 0.5 * Math.sin(py * 18 + (G.fbm3(px * 2, py * 2, pz * 2, 3) - 0.5) * 2)
      const rgb = G.mixRgb([128, 200, 212], [176, 232, 236], band * 0.6 + (G.fbm3(px * 3, py * 10, pz * 3, 3) - 0.5) * 0.3)
      return G.mixRgb(rgb, [200, 240, 244], G.smoothstep(0.55, 1, Math.abs(py)) * 0.5)
    })
  }

  // 8c. Neptune: deep azure with bright cloud streaks and a Great Dark Spot
  public static createNeptuneTexture(): THREE.CanvasTexture {
    const G = SolarTextureGenerator
    return G.paintPlanet(512, 256, (px, py, pz, lat, lon) => {
      const band = 0.5 + 0.5 * Math.sin(py * 20 + (G.fbm3(px * 2, py * 2, pz * 2, 3) - 0.5) * 3)
      let rgb = G.mixRgb([28, 62, 176], [64, 112, 226], band * 0.7 + (G.fbm3(px * 3, py * 9, pz * 3, 3) - 0.5) * 0.3)
      const streak = G.smoothstep(0.62, 0.78, G.fbm3(px * 5 + 30, py * 22, pz * 5, 4))
      rgb = G.mixRgb(rgb, [214, 232, 255], streak * 0.7)
      let dl = lon - Math.PI * 0.4
      if (dl > Math.PI) dl -= Math.PI * 2
      if (dl < -Math.PI) dl += Math.PI * 2
      const gd = Math.hypot((dl * Math.cos(lat)) / 0.22, (lat + 0.35) / 0.11)
      return G.mixRgb(rgb, [16, 30, 110], G.smoothstep(1.2, 0.5, gd) * 0.85)
    })
  }

  // 5. Saturn Ring Texture: C / B / A rings, Cassini Division, Encke gap, fine ringlets, semi-transparent
  public static createSaturnRingTexture(): THREE.CanvasTexture {
    const G = SolarTextureGenerator
    const W = 2048
    const H = 4
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')!
    const img = ctx.createImageData(W, H)
    const seg = (r: number, a: number, b: number, v: number) =>
      v * G.smoothstep(a, a + 0.012, r) * (1 - G.smoothstep(b - 0.012, b, r))

    for (let x = 0; x < W; x++) {
      const r = x / (W - 1) // 0 = inner edge, 1 = outer edge
      let d =
        seg(r, 0.04, 0.2, 0.24) + // C ring (faint)
        seg(r, 0.2, 0.55, 0.92) + // B ring (dense, bright)
        seg(r, 0.55, 0.6, 0.06) + // Cassini Division
        seg(r, 0.6, 0.93, 0.68) + // A ring
        seg(r, 0.95, 0.975, 0.16) // F ring
      d *= 1 - 0.9 * (1 - G.smoothstep(0.004, 0.012, Math.abs(r - 0.865))) // Encke gap
      const ringlets = 0.62 + 0.75 * (G.noise3(r * 220, 3, 3) * 0.6 + G.noise3(r * 60, 9, 9) * 0.4 - 0.5) + 0.38
      d = Math.min(1, Math.max(0, d * ringlets))
      const tint = G.noise3(r * 30, 5, 5)
      const rgb = G.mixRgb([226, 208, 172], [176, 164, 146], tint)
      for (let y = 0; y < H; y++) {
        const i = (y * W + x) * 4
        img.data[i] = rgb[0]
        img.data[i + 1] = rgb[1]
        img.data[i + 2] = rgb[2]
        img.data[i + 3] = d * 255
      }
    }
    ctx.putImageData(img, 0, 0)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    return tex
  }

  // 9. Sun Surface Texture (Glowing Convective Plasma)
  public static createSunTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    const ctx = canvas.getContext('2d')!

    // Warm golden-orange solar plasma base
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height)
    grad.addColorStop(0, '#f59e0b')
    grad.addColorStop(0.5, '#ea580c')
    grad.addColorStop(1, '#d97706')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Boiling convection granules (Golden & Amber)
    for (let i = 0; i < 400; i++) {
      const x = Math.random() * canvas.width
      const y = Math.random() * canvas.height
      const r = Math.random() * 16 + 5

      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 138, 0.65)' : 'rgba(251, 146, 60, 0.5)'
      ctx.fill()
    }

    // Solar White-Hot Energy Filaments
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * canvas.width
      const y = Math.random() * canvas.height
      ctx.beginPath()
      ctx.arc(x, y, Math.random() * 6 + 2, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
      ctx.fill()
    }

    const texture = new THREE.CanvasTexture(canvas)
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.ClampToEdgeWrapping
    return texture
  }
}
