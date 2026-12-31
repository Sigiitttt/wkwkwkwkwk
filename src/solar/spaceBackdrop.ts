import * as THREE from 'three'
import { SolarTextureGenerator as G } from './textures'

/**
 * Deep-space environment: twinkling multi-colour starfield concentrated along a galactic plane,
 * a procedural Milky Way with dust lanes, distant spiral galaxies, shooting stars.
 * Pure Three.js, updated from the scene loop. Nothing here is selectable or fogged.
 */

interface Meteor {
  line: THREE.Line
  active: boolean
  pos: THREE.Vector3
  dir: THREE.Vector3
  speed: number
  age: number
  life: number
  nextSpawn: number
}

export class SpaceBackdrop {
  private root = new THREE.Group()
  private starMaterial: THREE.ShaderMaterial
  private milkyWay: THREE.Mesh
  private meteors: Meteor[] = []
  private time = 0

  constructor(scene: THREE.Scene, pixelRatio: number) {
    scene.add(this.root)
    this.starMaterial = this.buildStars(pixelRatio)
    this.milkyWay = this.buildMilkyWay()
    this.buildGalaxies()
    this.buildMeteors()
  }

  // ---------------------------------------------------------------- stars
  private buildStars(pixelRatio: number): THREE.ShaderMaterial {
    const count = 7000
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    const phases = new Float32Array(count)

    // Stellar colour classes (hot blue -> cool red), weighted towards white/yellow like the real sky
    const palette = [
      { c: [0.66, 0.78, 1.0], w: 0.14 },
      { c: [0.86, 0.91, 1.0], w: 0.26 },
      { c: [1.0, 0.98, 0.94], w: 0.26 },
      { c: [1.0, 0.92, 0.72], w: 0.2 },
      { c: [1.0, 0.78, 0.55], w: 0.09 },
      { c: [1.0, 0.6, 0.48], w: 0.05 },
    ]
    const pick = () => {
      let r = Math.random()
      for (const p of palette) {
        if ((r -= p.w) <= 0) return p.c
      }
      return palette[2].c
    }

    const tilt = new THREE.Euler(0.9, 0.3, 0.4)
    const v = new THREE.Vector3()
    for (let i = 0; i < count; i++) {
      // Uniform direction on the sphere; ~55% squeezed toward the galactic plane
      v.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1)
      if (v.lengthSq() > 1 || v.lengthSq() < 0.01) {
        i--
        continue
      }
      v.normalize()
      if (Math.random() < 0.55) {
        v.y *= 0.12 + Math.random() * 0.18
        v.normalize()
      }
      v.applyEuler(tilt).multiplyScalar(900 + Math.random() * 200)
      positions.set([v.x, v.y, v.z], i * 3)

      const col = pick()
      const dim = 0.45 + Math.random() * 0.55
      colors.set([col[0] * dim, col[1] * dim, col[2] * dim], i * 3)
      // Power-law magnitudes: many faint stars, a handful of bright ones
      sizes[i] = 1.4 + Math.pow(Math.random(), 5) * 7.5
      phases[i] = Math.random()
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))

    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uPixel: { value: pixelRatio } },
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixel;
        varying vec3 vColor;
        varying float vTw;
        void main() {
          vColor = aColor;
          // Slow atmospheric-style twinkle, only the brighter stars flicker noticeably
          float amt = clamp(aSize / 8.0, 0.08, 0.5);
          vTw = 1.0 - amt + amt * sin(uTime * (1.2 + aPhase * 2.4) + aPhase * 60.0);
          gl_PointSize = aSize * uPixel;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vTw;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.0, d);
          float a = pow(core, 3.0) + core * 0.3;
          gl_FragColor = vec4(vColor * a * vTw * 1.6, 1.0);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const points = new THREE.Points(geo, mat)
    points.frustumCulled = false
    this.root.add(points)
    return mat
  }

  // ---------------------------------------------------------------- milky way
  private buildMilkyWay(): THREE.Mesh {
    const W = 768
    const H = 384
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
        const band = Math.exp(-Math.pow(lat / 0.2, 2))
        // Galactic bulge: brighter & thicker towards lon = 0
        const bulge = Math.exp(-Math.pow(Math.sin(lon / 2) / 0.3, 2)) * Math.exp(-Math.pow(lat / 0.32, 2))
        const clouds = G.fbm3(px * 3 + 12, py * 5, pz * 3, 5)
        const fine = G.fbm3(px * 11, py * 16, pz * 11, 3)
        // Dark dust lanes cutting through the band
        const lane = G.smoothstep(0.5, 0.68, G.fbm3(px * 4 + 50, py * 9, pz * 4, 4)) * Math.exp(-Math.pow(lat / 0.13, 2))
        let I = (band * (0.22 + 0.6 * clouds) + bulge * 0.5) * (0.75 + 0.5 * fine)
        I *= 1 - lane * 0.85
        const warm = Math.min(1, bulge * 1.4)
        const i = (y * W + x) * 4
        img.data[i] = Math.min(255, I * (150 + warm * 105))
        img.data[i + 1] = Math.min(255, I * (160 + warm * 60))
        img.data[i + 2] = Math.min(255, I * (200 - warm * 50))
        img.data[i + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
    const tex = new THREE.CanvasTexture(canvas)
    tex.wrapS = THREE.RepeatWrapping
    tex.colorSpace = THREE.SRGBColorSpace

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1500, 48, 32),
      new THREE.MeshBasicMaterial({
        map: tex,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    )
    mesh.rotation.set(0.9, 0.3, 0.4) // same plane as the star concentration
    mesh.frustumCulled = false
    this.root.add(mesh)
    return mesh
  }

  // ---------------------------------------------------------------- distant galaxies
  private galaxyTexture(hue: number): THREE.CanvasTexture {
    const S = 256
    const c = document.createElement('canvas')
    c.width = S
    c.height = S
    const ctx = c.getContext('2d')!
    const core = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2)
    core.addColorStop(0, `hsla(${hue + 30}, 90%, 92%, 1)`)
    core.addColorStop(0.12, `hsla(${hue + 20}, 80%, 72%, 0.8)`)
    core.addColorStop(0.5, `hsla(${hue}, 70%, 45%, 0.16)`)
    core.addColorStop(1, `hsla(${hue}, 70%, 40%, 0)`)
    ctx.fillStyle = core
    ctx.fillRect(0, 0, S, S)
    // Two logarithmic spiral arms of soft dots
    for (let arm = 0; arm < 2; arm++) {
      for (let i = 0; i < 260; i++) {
        const t = i / 260
        const a = t * 5.2 + arm * Math.PI
        const r = 8 + t * 108
        const x = S / 2 + Math.cos(a) * r + (Math.random() - 0.5) * 10
        const y = S / 2 + Math.sin(a) * r + (Math.random() - 0.5) * 10
        const g = ctx.createRadialGradient(x, y, 0, x, y, 6)
        g.addColorStop(0, `hsla(${hue + t * 30}, 85%, ${70 - t * 20}%, ${0.5 * (1 - t * 0.7)})`)
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g
        ctx.fillRect(x - 6, y - 6, 12, 12)
      }
    }
    return new THREE.CanvasTexture(c)
  }

  private buildGalaxies() {
    const defs = [
      { dir: [-0.6, 0.35, -0.72], hue: 215, size: 150, tilt: 0.45 },
      { dir: [0.7, 0.55, -0.45], hue: 30, size: 110, tilt: 0.3 },
      { dir: [0.2, -0.5, -0.84], hue: 280, size: 130, tilt: 0.55 },
      { dir: [-0.85, -0.2, 0.48], hue: 190, size: 90, tilt: 0.35 },
      { dir: [0.5, 0.25, 0.83], hue: 340, size: 100, tilt: 0.5 },
    ]
    defs.forEach((d) => {
      const mat = new THREE.SpriteMaterial({
        map: this.galaxyTexture(d.hue),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        rotation: Math.random() * Math.PI,
      })
      const s = new THREE.Sprite(mat)
      s.position.set(...(d.dir as [number, number, number])).normalize().multiplyScalar(1250)
      s.scale.set(d.size, d.size * d.tilt, 1) // viewed at an angle => elliptical
      this.root.add(s)
    })
  }

  // ---------------------------------------------------------------- shooting stars
  private buildMeteors() {
    for (let i = 0; i < 4; i++) {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3))
      const line = new THREE.Line(
        g,
        new THREE.LineBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
      )
      line.frustumCulled = false
      line.visible = false
      this.root.add(line)
      this.meteors.push({
        line,
        active: false,
        pos: new THREE.Vector3(),
        dir: new THREE.Vector3(),
        speed: 0,
        age: 0,
        life: 1,
        nextSpawn: 2 + Math.random() * 6 + i * 2,
      })
    }
  }

  private updateMeteors(delta: number) {
    for (const m of this.meteors) {
      if (!m.active) {
        m.nextSpawn -= delta
        if (m.nextSpawn <= 0) {
          // Start somewhere on a shell around the scene and streak across it
          m.pos.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize().multiplyScalar(420)
          const tangent = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
          m.dir.copy(tangent.sub(m.pos.clone().normalize().multiplyScalar(tangent.dot(m.pos.clone().normalize())))).normalize()
          m.speed = 380 + Math.random() * 320
          m.life = 0.7 + Math.random() * 0.6
          m.age = 0
          m.active = true
          m.line.visible = true
        }
        continue
      }
      m.age += delta
      m.pos.addScaledVector(m.dir, m.speed * delta)
      const tail = m.pos.clone().addScaledVector(m.dir, -70)
      const attr = m.line.geometry.getAttribute('position') as THREE.BufferAttribute
      attr.setXYZ(0, m.pos.x, m.pos.y, m.pos.z)
      attr.setXYZ(1, tail.x, tail.y, tail.z)
      attr.needsUpdate = true
      const k = m.age / m.life
      ;(m.line.material as THREE.LineBasicMaterial).opacity = Math.sin(Math.min(1, k) * Math.PI) * 0.9
      if (m.age >= m.life) {
        m.active = false
        m.line.visible = false
        m.nextSpawn = 4 + Math.random() * 9
      }
    }
  }

  /** Keeps the sky (stars, Milky Way, galaxies) infinitely far away while the ship flies around. */
  public followCamera(position: THREE.Vector3) {
    this.root.position.copy(position)
  }

  public setGalaxyZoomDim(dim: number) {
    const mat = this.milkyWay.material as THREE.MeshBasicMaterial
    mat.opacity = 0.55 * Math.max(0.16, Math.min(1, dim))
  }

  public update(delta: number) {
    this.time += delta
    this.starMaterial.uniforms.uTime.value = this.time
    this.milkyWay.rotation.y += delta * 0.002 // imperceptibly slow galactic drift
    this.updateMeteors(delta)
  }
}
