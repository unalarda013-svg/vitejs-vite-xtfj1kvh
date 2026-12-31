import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Color, PieceSymbol } from 'chess.js'
import { pieceGeometry } from './pieces'

export type CameraMode = 'auto' | 'free' | 'top'
interface Shot { theta: number; phi: number; r: number; x: number; y: number; z: number }
interface Tween { t: number; dur: number; step: (k: number) => void; done: () => void }
export interface Man { mesh: THREE.Mesh; type: PieceSymbol; color: Color }

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const ease = (k: number) => k * k * (3 - 2 * k)
const at = (sq: string) => new THREE.Vector3(sq.charCodeAt(0) - 100.5, 0, 4.5 - Number(sq[1]))

function wood(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: string, grain: string, lines: number) {
  ctx.save()
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip()
  ctx.fillStyle = base; ctx.fillRect(x, y, w, h)
  ctx.strokeStyle = grain
  const bend = (Math.random() - 0.5) * w * 0.5
  for (let i = 0; i < lines; i++) {
    const gx = x + Math.random() * w
    ctx.globalAlpha = 0.05 + Math.random() * 0.22
    ctx.lineWidth = 0.6 + Math.random() * 2.6
    ctx.beginPath(); ctx.moveTo(gx, y)
    ctx.bezierCurveTo(gx + bend * Math.random(), y + h * 0.3, gx + bend, y + h * 0.7, gx + bend * 0.4, y + h)
    ctx.stroke()
  }
  ctx.restore()
}
function canvasTexture(size: number, draw: (c: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export class Stage {
  speed = 1
  slow = 1
  paused = false
  mode: CameraMode = 'auto'
  onFree = () => {}
  men = new Map<string, Man>()
  private taken: Man[] = []
  private tweens: Tween[] = []
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120)
  private controls: OrbitControls
  private geo = pieceGeometry()
  private mats: Record<Color, THREE.Material>
  private marks: THREE.Mesh[] = []
  private alarm: THREE.Mesh
  private alarmLight = new THREE.PointLight('#ff2a1a', 0, 5, 1.6)
  private chips: THREE.InstancedMesh
  private chipData: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; life: number }[] = []
  private crowd: THREE.Points
  private now: Shot = { theta: 0.9, phi: 0.75, r: 30, x: 0, y: 0, z: 0 }
  private goal: Shot | null = null
  private hold = 0
  private orbit = 0.5
  private shake = 0
  private clock = new THREE.Clock()

  constructor(canvas: HTMLCanvasElement) {
    const R = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }))
    R.setPixelRatio(Math.min(devicePixelRatio, 2))
    R.shadowMap.enabled = true
    R.shadowMap.type = THREE.PCFSoftShadowMap
    R.toneMapping = THREE.ACESFilmicToneMapping
    R.toneMappingExposure = 1.05
    const S = this.scene
    S.background = new THREE.Color('#1d0a0d')
    S.fog = new THREE.Fog('#1d0a0d', 26, 62)
    S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture
    S.environmentIntensity = 0.38

    const lamp = new THREE.SpotLight('#ffe3bd', 620, 40, 0.62, 0.55, 2)
    lamp.position.set(-5, 14, 4.5)
    lamp.castShadow = true
    lamp.shadow.mapSize.set(2048, 2048)
    lamp.shadow.camera.near = 6; lamp.shadow.camera.far = 26
    lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.02; lamp.shadow.radius = 5
    const rim = new THREE.DirectionalLight('#ff8f7a', 0.9)
    rim.position.set(8, 5, -9)
    S.add(lamp, rim, this.alarmLight)

    const strip = (base: string, grain: string) => canvasTexture(512, (c) => wood(c, 0, 0, 512, 512, base, grain, 170))
    const polish = { roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.22 }
    this.mats = {
      w: new THREE.MeshPhysicalMaterial({ map: strip('#e9c48a', '#a9682c'), ...polish }),
      b: new THREE.MeshPhysicalMaterial({ map: strip('#3a211b', '#0c0504'), ...polish, roughness: 0.28 }),
    }

    // Tahta: ceviz çerçeve, akçaağaç ve ceviz kareler, çerçevede koordinatlar
    const top = canvasTexture(2048, (c) => {
      const u = 2048 / 9.2, m = 0.6 * u
      wood(c, 0, 0, 2048, 2048, '#4a2415', '#1c0a05', 900)
      c.fillStyle = '#d9a866'; c.fillRect(m - 9, m - 9, 8 * u + 18, 8 * u + 18)
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        const dark = (x + y) % 2
        wood(c, m + x * u, m + y * u, u + 1, u + 1, dark ? '#75401f' : '#dfb67b', dark ? '#331407' : '#a86b31', 46)
      }
      c.fillStyle = '#e6bd85'; c.font = `600 ${u * 0.27}px "Barlow Condensed", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'
      for (let i = 0; i < 8; i++) {
        const p = m + (i + 0.5) * u
        c.fillText('abcdefgh'[i], p, 2048 - m / 2); c.fillText('abcdefgh'[i], p, m / 2)
        c.fillText(String(8 - i), m / 2, p); c.fillText(String(8 - i), 2048 - m / 2, p)
      }
    })
    const face = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 9.2), new THREE.MeshPhysicalMaterial({ map: top, roughness: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.3 }))
    face.rotation.x = -Math.PI / 2
    const side = new THREE.Mesh(new RoundedBoxGeometry(9.36, 0.5, 9.36, 4, 0.08), new THREE.MeshPhysicalMaterial({ map: strip('#4a2415', '#1c0a05'), roughness: 0.6, clearcoat: 0.15 }))
    side.position.y = -0.256
    const table = new THREE.Mesh(new THREE.CylinderGeometry(11, 10.7, 0.5, 96), new THREE.MeshStandardMaterial({ color: '#5a1219', roughness: 0.92 }))
    table.position.y = -0.76
    const edge = new THREE.Mesh(new THREE.TorusGeometry(11, 0.3, 16, 120), side.material)
    edge.rotation.x = Math.PI / 2; edge.position.y = -0.72
    for (const m of [face, side, table, edge]) { m.receiveShadow = true; S.add(m) }
    side.castShadow = true

    const flat = (color: string, opacity: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }))
      m.rotation.x = -Math.PI / 2; m.position.y = 0.006; m.visible = false
      S.add(m)
      return m
    }
    this.marks = [flat('#ff6a3c', 0.34), flat('#ff6a3c', 0.5)]
    this.alarm = flat('#ff1f12', 0.7)

    this.chips = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.03, 0.05), new THREE.MeshStandardMaterial({ color: '#e0a765', roughness: 0.7 }), 40)
    this.chips.frustumCulled = false
    this.chips.count = 0
    S.add(this.chips)

    // Salon: karanlıkta parlayan seyirci ışıkları
    const n = 260, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color()
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d = 26 + Math.random() * 16
      pos.set([Math.cos(a) * d, -7 + Math.random() * 17, Math.sin(a) * d], i * 3)
      c.set(['#ffb27a', '#ff5a45', '#ffd9b0', '#b3303a'][i % 4]).multiplyScalar(0.25 + Math.random() * 0.6).toArray(col, i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    const dot = canvasTexture(64, (x) => { const q = x.createRadialGradient(32, 32, 4, 32, 32, 31); q.addColorStop(0, '#ffffffcc'); q.addColorStop(0.75, '#ffffff88'); q.addColorStop(1, '#ffffff00'); x.fillStyle = q; x.fillRect(0, 0, 64, 64) })
    this.crowd = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.5, map: dot, vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
    S.add(this.crowd)

    this.controls = new OrbitControls(this.camera, canvas)
    Object.assign(this.controls, { enableDamping: true, enablePan: false, minDistance: 5, maxDistance: 40, maxPolarAngle: 1.45 })
    this.controls.addEventListener('start', () => { if (this.mode !== 'free') { this.mode = 'free'; this.onFree() } })
    new ResizeObserver(() => this.resize(canvas)).observe(canvas)
    this.resize(canvas)
    R.setAnimationLoop(() => this.frame())
  }

  private resize(canvas: HTMLCanvasElement) {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    this.camera.aspect = w / h
    this.camera.fov = w < h ? 48 : 36
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h, false)
  }

  /** Tahtanın tümünü gösteren uzaklık. */
  private get wide() {
    const t = Math.tan((this.camera.fov * Math.PI) / 360)
    return Math.max(5.3 / t, 5.9 / (t * this.camera.aspect))
  }

  private frame() {
    const real = Math.min(this.clock.getDelta(), 0.1)
    const dt = this.paused ? 0 : real * this.speed * this.slow
    for (const tw of [...this.tweens]) {
      tw.t += dt
      tw.step(Math.min(1, tw.t / tw.dur))
      if (tw.t >= tw.dur) { this.tweens = this.tweens.filter((x) => x !== tw); tw.done() }
    }
    this.moveChips(dt)
    const time = performance.now() / 1000
    if (this.alarm.visible) {
      const k = 0.5 + 0.5 * Math.sin(time * 7)
      ;(this.alarm.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.45 * k
      this.alarmLight.intensity = 5 + 9 * k
    }
    if (!calm) this.crowd.rotation.y = time * 0.006
    this.aim(real)
    this.renderer.render(this.scene, this.camera)
  }

  private aim(real: number) {
    const cam = this.camera
    if (this.mode === 'free') { this.controls.update(); return }
    if (!calm && !this.paused) this.orbit += real * 0.055
    if (this.hold > 0) this.hold -= real * this.speed
    else this.goal = null
    const portrait = cam.aspect < 1
    let g: Shot
    if (this.mode === 'top') g = { theta: 0, phi: 0.02, r: this.wide * 1.12, x: 0, y: 0, z: 0 }
    else g = this.goal ?? { theta: Math.sin(this.orbit) * 1.15, phi: portrait ? 0.72 : 0.93, r: this.wide * 1.08, x: 0, y: portrait ? 0 : -0.8, z: 0 }
    const n = this.now, k = 1 - Math.exp(-real * (this.goal ? 2.6 : 1.5))
    n.theta += Math.atan2(Math.sin(g.theta - n.theta), Math.cos(g.theta - n.theta)) * k
    for (const p of ['phi', 'r', 'x', 'y', 'z'] as const) n[p] += (g[p] - n[p]) * k
    this.shake *= Math.exp(-real * 7)
    const j = () => (calm ? 0 : (Math.random() - 0.5) * this.shake)
    cam.position.set(n.x + n.r * Math.sin(n.phi) * Math.sin(n.theta) + j(), n.y + n.r * Math.cos(n.phi) + j(), n.z + n.r * Math.sin(n.phi) * Math.cos(n.theta))
    cam.lookAt(n.x, n.y, n.z)
    this.controls.target.set(n.x, n.y, n.z)
  }

  /** Yakın plan: hedef kareye, verilen yönden alçak açıyla. */
  closeUp(sq: string, from: string, seconds: number, near = 0.62) {
    if (calm) return
    const a = at(sq), b = at(from), d = b.sub(a)
    this.goal = { theta: Math.atan2(d.x, d.z) + 0.55, phi: 1.08, r: this.wide * near, x: a.x * 0.8, y: 0.5, z: a.z * 0.8 }
    this.hold = seconds
  }

  tween(dur: number, step: (k: number) => void) {
    return new Promise<void>((done) => this.tweens.push({ t: 0, dur, step, done }))
  }
  wait(s: number) { return this.tween(s, () => {}) }

  private spawn(type: PieceSymbol, color: Color, sq: string) {
    const mesh = new THREE.Mesh(this.geo[type], this.mats[color])
    mesh.castShadow = mesh.receiveShadow = true
    mesh.position.copy(at(sq))
    mesh.rotation.y = this.facing(type, color)
    this.scene.add(mesh)
    const man = { mesh, type, color }
    this.men.set(sq, man)
    return man
  }
  private facing(type: PieceSymbol, color: Color) { return type === 'n' ? (color === 'w' ? -Math.PI / 2 : Math.PI / 2) + 0.35 : 0 }

  /** Taşları dizer; gelişte gökten iner. */
  setup(pieces: { type: PieceSymbol; color: Color; square: string }[], lost: { type: PieceSymbol; color: Color }[]) {
    this.tweens = []
    this.slow = 1
    for (const m of [...this.men.values(), ...this.taken]) this.scene.remove(m.mesh)
    this.men.clear(); this.taken = []
    this.mark(null); this.check(null)
    for (const l of lost) { const m = this.spawn(l.type, l.color, 'a1'); this.men.delete('a1'); this.taken.push(m); m.mesh.position.copy(this.tray(m)); m.mesh.scale.setScalar(0.82) }
    const drops = pieces.map((p, i) => {
      const { mesh } = this.spawn(p.type, p.color, p.square)
      if (calm) return Promise.resolve()
      const wait = i * 0.03
      mesh.position.y = 9
      return this.tween(wait + 0.7, (k) => {
        const t = Math.max(0, (k * (wait + 0.7) - wait) / 0.7)
        mesh.visible = t > 0
        mesh.position.y = 9 * (1 - t * t)
      })
    })
    return Promise.all(drops)
  }

  private tray(m: Man) {
    const i = this.taken.filter((x) => x.color === m.color).indexOf(m), s = m.color === 'b' ? 1 : -1
    return new THREE.Vector3(s * (5.35 + 0.8 * Math.floor(i / 8)), -0.51, s * (3.4 - (i % 8) * 0.92))
  }

  mark(m: { from: string; to: string } | null) {
    this.marks.forEach((q, i) => { q.visible = !!m; if (m) { const p = at(i ? m.to : m.from); q.position.x = p.x; q.position.z = p.z } })
  }
  check(sq: string | null) {
    this.alarm.visible = !!sq
    this.alarmLight.intensity = 0
    if (sq) { const p = at(sq); this.alarm.position.set(p.x, 0.008, p.z); this.alarmLight.position.set(p.x, 1.1, p.z) }
  }

  async travel(from: string, to: string, high: boolean, hit?: { square: string; heavy: boolean }, onLand?: () => void) {
    const man = this.men.get(from)!, mesh = man.mesh, a = at(from), b = at(to), dist = a.distanceTo(b)
    const turn = mesh.rotation.y, dir = b.clone().sub(a).normalize()
    const lift = high ? 1.9 : hit ? 1.0 : 0.42
    const victim = hit && this.men.get(hit.square)
    let struck = false
    this.men.delete(from)
    let fly: Promise<void> | undefined
    await this.tween(0.55 + dist * 0.07, (k) => {
      const e = ease(k)
      mesh.position.lerpVectors(a, b, e)
      mesh.position.y = Math.sin(Math.PI * Math.pow(e, 0.85)) * lift
      const lean = Math.sin(Math.PI * k) * 0.22
      mesh.rotation.set(dir.z * lean, turn, -dir.x * lean)
      if (victim && !struck && k > 0.72) {
        struck = true
        this.men.delete(hit.square)
        fly = this.knock(victim, dir, hit.heavy)
      }
    })
    mesh.position.copy(b); mesh.rotation.set(0, turn, 0)
    this.men.set(to, man)
    onLand?.()
    await fly
  }

  private async knock(v: Man, dir: THREE.Vector3, heavy: boolean) {
    this.taken.push(v)
    const m = v.mesh, start = m.position.clone(), end = this.tray(v), turn = m.rotation.y
    this.burst(start, heavy ? 34 : 18)
    this.shake = heavy ? 0.5 : 0.22
    if (heavy && !calm) this.slow = 0.4
    await this.tween(1.15, (k) => {
      if (k > 0.45) this.slow = 1
      const e = ease(k)
      m.position.lerpVectors(start, end, e)
      m.position.addScaledVector(dir, Math.sin(Math.PI * k) * 0.8)
      m.position.y = start.y + (end.y - start.y) * e + Math.sin(Math.PI * k) * 2.6
      const spin = calm ? 0 : e * Math.PI * 2
      m.rotation.set(dir.z * spin, turn, -dir.x * spin)
      m.scale.setScalar(1 - 0.18 * e)
    })
    m.rotation.set(0, turn, 0)
  }

  promote(sq: string, type: PieceSymbol) {
    const man = this.men.get(sq)!
    man.type = type
    man.mesh.geometry = this.geo[type]
    man.mesh.rotation.y = this.facing(type, man.color)
    this.burst(man.mesh.position, 34)
    return this.tween(0.7, (k) => { man.mesh.scale.setScalar(0.3 + 0.7 * ease(k)); man.mesh.position.y = Math.sin(Math.PI * k) * 0.6 })
  }

  async topple(sq: string, away: string) {
    const m = this.men.get(sq)?.mesh
    if (!m) return
    const d = at(sq).sub(at(away)).normalize(), axis = new THREE.Vector3(d.z, 0, -d.x), base = m.position.clone()
    await this.tween(1.7, (k) => {
      const f = Math.min(1, k / 0.62), bounce = k > 0.62 ? Math.sin(((k - 0.62) / 0.38) * Math.PI) * 0.1 : 0
      const angle = (Math.PI / 2 - 0.12) * f * f * f - bounce
      m.quaternion.setFromAxisAngle(axis, angle)
      m.position.copy(base).addScaledVector(d, Math.sin(angle) * 0.1)
      m.position.y = Math.sin(angle) * 0.34
    })
    this.shake = 0.3
  }

  private burst(p: THREE.Vector3, n: number) {
    if (calm) return
    this.chipData = Array.from({ length: n }, () => ({
      p: p.clone().setY(0.5), life: 1,
      v: new THREE.Vector3((Math.random() - 0.5) * 6, 2 + Math.random() * 4.5, (Math.random() - 0.5) * 6),
      r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
    }))
  }
  private moveChips(dt: number) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3()
    this.chipData = this.chipData.filter((c) => c.life > 0)
    this.chipData.forEach((c, i) => {
      c.life -= dt * 0.7
      c.v.y -= 11 * dt
      c.p.addScaledVector(c.v, dt)
      if (c.p.y < 0.02) { c.p.y = 0.02; c.v.set(c.v.x * 0.5, -c.v.y * 0.35, c.v.z * 0.5) }
      c.r.x += c.v.z * dt * 2; c.r.z += c.v.x * dt * 2
      this.chips.setMatrixAt(i, m.compose(c.p, q.setFromEuler(c.r), s.setScalar(Math.min(1, c.life * 2.5))))
    })
    this.chips.count = this.chipData.length
    this.chips.instanceMatrix.needsUpdate = true
  }
}
