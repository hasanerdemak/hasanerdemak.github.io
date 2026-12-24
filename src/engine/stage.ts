import { Color, HalfFloatType, Matrix4, PerspectiveCamera, Ray, Raycaster, Scene, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { Drops } from './drops'
import { Bowl } from './forms/bowl'
import { Bowling } from './forms/bowling'
import { Freya } from './forms/freya'
import { Name } from './forms/name'
import { Portrait } from './forms/portrait'
import { Rally } from './forms/rally'
import { Sea } from './forms/sea'
import { Trim } from './forms/trim'
import { Turkey } from './forms/turkey'
import { light, OPENED, Room } from './room'
import { hours } from './theme'
import { HI, N, type Context, type Form, type SceneId, type Target, type View } from './types'
import { clamp, mix, used } from './util'

const EYE = new Vector3(0, 1.75, 6.6)
/** Height of the middle of every model above the floor. */
const MIDDLE = 2.45
/** Seconds the visitor has to hold to come in. */
const HOLD = 1.7
const move = new Matrix4()
const tint = new Color()

export type Listener = (key: string, value: string | number) => void

const finish = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRight: { value: 0 }, uFoot: { value: 0 }, uTop: { value: 0 }, uNarrow: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime, uRight, uFoot, uTop, uNarrow;
    varying vec2 vUv;
    vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 d = vUv - 0.5;
      vec3 col = vec3(texture2D(tDiffuse, vUv - d * 0.0014).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + d * 0.0014).b);
      col *= 1.0 - 0.88 * dot(d, d);
      col = film(col * 0.95);
      // Keeps the parts of the picture behind text dark.
      float right = smoothstep(0.48, 0.6, vUv.x) * uRight * 0.92;
      float foot = uFoot > 0.0 ? 1.0 - smoothstep(uFoot - 0.03, uFoot + 0.14, vUv.y) : 0.0;
      float top = smoothstep(0.88, 0.955, vUv.y) * 0.9 * uTop;
      col *= 1.0 - max(max(right, foot * mix(0.86, 0.93, uNarrow)), top);
      col = mix(col * 12.92, 1.055 * pow(col, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
      col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.03;
      gl_FragColor = vec4(col, 1.0);
    }`,
}

export class Stage {
  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new PerspectiveCamera(56, 1, 0.1, 60)
  private composer: EffectComposer
  private finish: ShaderPass
  private bloom: UnrealBloomPass
  private room = new Room()
  private drops: Drops
  private portrait = new Portrait()
  private forms: Record<SceneId, Form> = {
    bowl: new Bowl(),
    name: new Name(),
    trim: new Trim(),
    freya: new Freya(),
    turkey: new Turkey(),
    sea: new Sea(),
    bowling: new Bowling(),
    portrait: this.portrait,
    rally: new Rally(),
  }
  private view: View
  /** Seconds since the visitor came in, below zero until then. */
  private open = -1
  private holding = false
  private held = 0
  /** Seconds the drops drift before they gather. */
  private wait = 0
  private stood = false
  private dim = 0
  private loaded = false
  private id: SceneId
  private want: Target = { p: new Float32Array(N * 3), s: new Float32Array(N * 3), c: new Float32Array(N * 3), q: new Float32Array(N * 4) }
  /** Smoothed pose of the model: centre, turn, tilt, steps forward and scale. */
  private pose = { x: 0, y: 0, z: 0, az: 0, el: 0, near: 0, scale: 0.1 }
  private shift = { x: 0, y: 0 }
  private glow = new Color()
  private ray = new Raycaster()
  private local = new Ray()
  private ndc = new Vector2()
  private pointer = { x: 0, y: 0, sx: 0, sy: 0, moved: -100 }
  private hand = new Vector3()
  private swipe = new Vector3()
  private clock = 0
  private changed = 0
  private last = 0
  private frame = 0
  private slow = 0
  private level = 0
  private dirty = 3
  private assigned = -1
  private nextDrip = 2
  private dpr: number
  private rain = 0
  private pulse = 99
  private ctx: Context

  constructor(
    canvas: HTMLCanvasElement,
    view: View,
    scene: SceneId,
    private listen: Listener,
    private reduced: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
    this.renderer.setClearColor('#010304')
    this.renderer.autoClear = true
    this.dpr = Math.min(devicePixelRatio, HI ? 2 : 1.75)
    this.drops = new Drops(this.renderer)
    this.scene.add(this.room.group, this.drops.points)

    this.composer = new EffectComposer(this.renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: HI ? 4 : 2 }))
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloom = new UnrealBloomPass(new Vector2(1, 1), 0.36, 0.65, 1.1)
    this.composer.addPass(this.bloom)
    this.finish = new ShaderPass(finish)
    this.composer.addPass(this.finish)

    this.ctx = {
      t: 0,
      dt: 0,
      pointer: { x: 0, y: 0, idle: 100, ray: this.local },
      portrait: false,
      reduced,
      morph: () => this.rebuild(),
      emit: (k, v) => this.listen(k, v),
    }
    this.id = scene
    this.view = view
    this.resize()
    this.enter(scene)
    this.settle(1)
    this.tick = this.tick.bind(this)
    this.frame = requestAnimationFrame(this.tick)
    void this.portrait
      .load(`${import.meta.env.BASE_URL}images/portrait.webp`)
      .then(() => this.id === 'portrait' && this.rebuild())
      .catch((error) => console.warn('The portrait could not be loaded.', error))
    this.room.load(`${import.meta.env.BASE_URL}room/`, this.renderer, (share) => this.listen('load', Math.round(share * 100))).then(
      () => {
        this.drops.setWells(this.room.wells, this.room.sun)
        this.arrive()
      },
      (error) => {
        console.warn('The hall could not be loaded, showing the models alone.', error)
        this.arrive()
      },
    )
  }

  /** Everything is here. Visitors who came by a link to a project skip the gate and the reveal. */
  private arrive() {
    this.loaded = true
    if (this.view !== 'gate' && this.open < 0) this.open = OPENED + 1
    this.dirty = 3
    this.listen('load', 100)
  }

  get current() {
    return this.id
  }

  show(view: View, id: SceneId) {
    const from = this.view
    this.view = view
    if (from === 'gate' && view !== 'gate' && this.loaded && this.open < 0) this.open = view === 'home' && !this.reduced ? 0 : OPENED + 1
    if (this.open === 0) this.wait = 5.2
    if (view === 'gate') {
      this.open = -1
      this.held = 0
    }
    if (id !== this.id) this.enter(id)
    this.dirty = 3
  }

  /** The visitor presses or lets go at the gate. */
  hold(on: boolean) {
    // Without motion there is nothing to wait for, a press is enough.
    if (on && this.reduced && this.loaded) return this.listen('entered', 1)
    this.holding = on
    this.dirty = 3
  }

  send(key: string, value: number) {
    this.forms[this.id].send?.(key, value, this.ctx)
    this.dirty = 3
  }

  move(clientX: number, clientY: number) {
    this.pointer.x = (clientX / this.renderer.domElement.clientWidth) * 2 - 1
    this.pointer.y = 1 - (clientY / this.renderer.domElement.clientHeight) * 2
    this.pointer.moved = this.clock
    this.dirty = 3
  }

  tap() {
    this.updatePointer(0)
    if (this.view !== 'work' && this.view !== 'gate') this.forms[this.id].tap?.(this.ctx)
    const { origin: o, direction: d } = this.ray.ray
    if (d.y < 0) {
      const k = -o.y / d.y
      this.room.ripple(o.x + d.x * k, o.z + d.z * k, 0.05)
    }
    this.dirty = 3
  }

  resize() {
    const w = this.renderer.domElement.clientWidth
    const h = this.renderer.domElement.clientHeight
    this.renderer.setPixelRatio(this.dpr)
    this.renderer.setSize(w, h, false)
    this.composer.setPixelRatio(this.dpr)
    this.composer.setSize(w, h)
    this.room.resize(w * this.dpr, h * this.dpr, this.level > 1 ? 0.25 : 0.5)
    this.camera.aspect = w / h
    const was = this.ctx.portrait
    this.ctx.portrait = w < 860
    this.camera.fov = this.ctx.portrait ? 72 : 56
    this.finish.uniforms.uNarrow.value = this.ctx.portrait ? 1 : 0
    if (was !== this.ctx.portrait && this.assigned >= 0) this.enter(this.id)
    this.dirty = 3
  }

  dispose() {
    cancelAnimationFrame(this.frame)
    this.drops.dispose()
    this.room.dispose()
    this.composer.dispose()
    this.renderer.dispose()
  }

  private enter(id: SceneId) {
    this.id = id
    this.ctx.t = this.clock
    this.ctx.dt = 0
    for (let i = 0; i < N; i++) this.want.q.set([0, 0, 0, 1], i * 4)
    this.forms[id].enter?.(this.ctx)
    this.rebuild()
  }

  /** The model changed shape: drops let go, then gather again. */
  private rebuild() {
    this.changed = this.clock + this.wait
    this.wait = 0
    this.assigned = -1
    this.pulse = this.open > OPENED ? 0 : 99
    this.dirty = 3
  }

  /** Free part of the screen for the model, in pixels from the centre, and the size it may take in metres. */
  private region() {
    const w = this.renderer.domElement.clientWidth
    const h = this.renderer.domElement.clientHeight
    const metre = h / (2 * EYE.z * Math.tan((this.camera.fov * Math.PI) / 360))
    if (this.view === 'gate') return { x: 0, y: -h * 0.05, w: 1.6, h: 1.6 }
    if (this.ctx.portrait) {
      const [from, to] = this.view === 'home' || this.view === 'work' ? [0.1, 0.6] : this.view === 'about' ? [0.07, 0.49] : [0.08, 0.42]
      return { x: 0, y: h * ((from + to) / 2 - 0.5), w: (w * 0.88) / metre, h: (h * (to - from)) / metre }
    }
    if (this.view === 'home') return { x: 0, y: -h * 0.03, w: (w * 0.72) / metre, h: 2.6 }
    if (this.view === 'work') return { x: 0, y: -h * 0.03, w: (w * 0.62) / metre, h: 3.5 }
    if (this.view === 'about') return { x: -w * 0.22, y: h * 0.03, w: (w * 0.44) / metre, h: 5.1 }
    return { x: -w * 0.2, y: h * 0.02, w: (w * 0.48) / metre, h: 3.8 }
  }

  /** Moves the model towards its place by `k`. */
  private place(k: number) {
    const v = this.forms[this.id].view(this.ctx.portrait)
    const r = this.region()
    const p = this.pose
    const size = Math.min(r.w / v.width, r.h / v.height)
    p.x += (v.target[0] - p.x) * k
    p.y += (v.target[1] - p.y) * k
    p.z += (v.target[2] - p.z) * k
    p.az += (v.azimuth - p.az) * k
    p.el += (v.elevation - p.el) * k
    p.near += ((v.near ?? 0) - p.near) * k
    p.scale += (size - p.scale) * k
    // Forward means along the line to the eye, so the model keeps its place and size on the screen.
    const share = p.near / EYE.z
    const scale = p.scale * (1 - share)
    const f = this.drops.form.makeTranslation(0, mix(MIDDLE, EYE.y, share), p.near)
    f.multiply(move.makeRotationX((p.el * Math.PI) / 180))
    f.multiply(move.makeRotationY((-p.az * Math.PI) / 180))
    f.multiply(move.makeScale(scale, scale, scale))
    f.multiply(move.makeTranslation(-p.x, -p.y, -p.z))
    this.drops.eye.copy(this.camera.position).applyMatrix4(move.copy(f).invert())
    return r
  }

  private settle(k: number) {
    const r = this.place(k)
    this.shift.x += (r.x - this.shift.x) * k
    this.shift.y += (r.y - this.shift.y) * k
    light.uGlow.value.lerp(this.glow, k)
    const u = this.finish.uniforms
    const narrow = this.ctx.portrait
    const aim = (name: string, to: number) => (u[name].value = mix(u[name].value, to, k))
    const side = this.view === 'project' || this.view === 'about' || this.view === 'contact'
    const inside = this.stood || this.reduced
    aim('uRight', side && !narrow ? 1 : 0)
    aim('uFoot', !inside ? 0 : narrow ? (this.view === 'about' ? 0.44 : side ? 0.56 : 0.36) : side ? 0 : 0.26)
    aim('uTop', inside ? 1 : 0)
    const hour = hours[this.id]
    light.uSky.value.lerp(tint.setRGB(...hour.sky), k * 0.6)
    light.uLamps.value = mix(light.uLamps.value, hour.lamps, k * 0.6)
  }

  private updateCamera(dt: number) {
    const k = this.reduced ? 1 : 1 - Math.exp(-dt * 2.4)
    const sway = this.reduced ? 0 : 1
    this.pointer.sx += (this.pointer.x * sway - this.pointer.sx) * k
    this.pointer.sy += (this.pointer.y * sway - this.pointer.sy) * k
    const drift = sway * 0.08 * Math.sin(this.clock * 0.21)
    this.camera.position.set(EYE.x + this.pointer.sx * 0.5 + drift, EYE.y + this.pointer.sy * 0.2, EYE.z)
    this.camera.lookAt(0, 2.62, 0)
    const w = this.renderer.domElement.clientWidth
    const h = this.renderer.domElement.clientHeight
    this.camera.setViewOffset(w, h, -this.shift.x, -this.shift.y, w, h)
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()
  }

  private updatePointer(dt: number) {
    this.ndc.set(this.pointer.x, this.pointer.y)
    this.ray.setFromCamera(this.ndc, this.camera)
    move.copy(this.drops.form).invert()
    this.local.copy(this.ray.ray).applyMatrix4(move)
    this.ctx.pointer.x = this.pointer.x
    this.ctx.pointer.y = this.pointer.y
    this.ctx.pointer.idle = this.clock - this.pointer.moved
    this.drops.eye.copy(this.camera.position).applyMatrix4(move)

    // The hand is where the pointer crosses the upright plane through the model.
    const { origin: o, direction: d } = this.ray.ray
    const at = new Vector3(o.x - (d.x / d.z) * o.z, o.y - (d.y / d.z) * o.z, 0)
    if (dt > 0) {
      const speed = at.clone().sub(this.hand).divideScalar(dt)
      if (this.ctx.pointer.idle > 0.25 || this.reduced) speed.set(0, 0, 0)
      if (speed.length() > 6) speed.setLength(6)
      this.swipe.lerp(speed, 1 - Math.exp(-dt * 12))
    }
    this.hand.copy(at)
    this.drops.hand(at, this.swipe, d)
  }

  private measure() {
    const n = used.count
    const c = [0, 0, 0]
    const step = Math.max(1, Math.floor(n / 3000))
    let seen = 0
    for (let i = 0; i < n; i += step, seen++) for (let k = 0; k < 3; k++) c[k] += Math.min(1.5, this.want.c[i * 3 + k])
    this.glow.setRGB(c[0] / seen, c[1] / seen, c[2] / seen)
  }

  private tick(ms: number) {
    this.frame = requestAnimationFrame(this.tick)
    const raw = this.last ? (ms - this.last) / 1000 : 0.016
    this.last = ms
    if (document.hidden || (this.reduced && this.dirty <= 0)) return
    this.dirty--
    const dt = Math.min(raw, 0.04)
    this.clock += dt
    light.uTime.value = this.clock

    this.advance(dt)
    this.settle(this.reduced ? 1 : 1 - Math.exp(-dt * 3))
    this.updateCamera(dt)
    this.updatePointer(dt)
    this.ctx.t = this.clock
    this.ctx.dt = dt
    this.forms[this.id].update(this.want, this.ctx)
    if (this.assigned < 0) {
      const metre = this.renderer.domElement.clientHeight / (2 * EYE.z * Math.tan((this.camera.fov * Math.PI) / 360))
      // About two drops for every pixel of the model at normal density.
      // Shared out for the pose the model is heading to, not the one it is leaving.
      const now = { ...this.pose }
      this.place(1)
      const { picture } = this.forms[this.id]
      this.assigned = picture ? this.drops.assignPicture(picture) : this.drops.assign(this.want, this.forms[this.id].columns, this.view === 'gate' ? 40000 : Math.max(9000, metre * metre * 1.9))
      Object.assign(this.pose, now)
      this.place(0)
      this.measure()
    }
    this.drops.upload(this.want)
    this.drops.step(dt, this.clock - this.changed, this.reduced)

    if (!this.reduced && this.clock > this.nextDrip) {
      this.nextDrip = this.clock + 0.7 + Math.random() * 1.3
      const a = Math.random() * 6.3
      this.room.ripple(Math.cos(a) * (2.6 + Math.random() * 3), Math.sin(a) * (2.6 + Math.random() * 3), 0.022)
    }
    this.pulse += dt * 7
    light.uPulse.value = this.reduced ? 99 : this.pulse
    const gate = this.view === 'gate'
    this.rain = mix(this.rain, !gate && this.view !== 'about' && this.open > 5 ? 1 : 0, 1 - Math.exp(-dt * 1.5))
    const share = gate ? 0.0062 : 0.0118
    const picture = this.portrait.picture
    // Metres across an ordinary drop: its share of the screen height at one metre.
    const metres = 0.0118 * 2 * Math.tan((this.camera.fov * Math.PI) / 360)
    this.drops.setLook(this.renderer.domElement.height * share, this.rain, gate ? 0 : 1, picture ? (picture.unit * picture.step * this.pose.scale * (1 - this.pose.near / EYE.z) * 1.3) / metres : 1)
    this.room.update(this.camera)
    if (this.level < 3 || this.reduced) this.room.reflect(this.renderer, this.scene, this.camera)
    this.finish.uniforms.uTime.value = this.clock
    this.composer.render(dt)
    if (!this.reduced) this.adapt(raw)
  }

  /** Moves the gate, the reveal and the fade of the hall on. */
  private advance(dt: number) {
    if (this.view === 'gate' && this.loaded) {
      const before = this.held
      this.held = clamp(this.held + (this.holding ? dt / HOLD : -dt * 1.6))
      if (this.held !== before) {
        this.listen('hold', this.held)
        this.forms.bowl.send?.('hold', this.held, this.ctx)
      }
      if (this.held >= 1) {
        this.holding = false
        this.listen('entered', 1)
      }
    }
    if (this.open >= 0) this.open += dt
    light.uOpen.value = this.reduced && this.open >= 0 ? OPENED + 1 : this.open
    if (this.stood !== this.open > 6.3) {
      this.stood = !this.stood
      this.listen('stood', this.stood ? 1 : 0)
    }
    const goal = !this.loaded && this.view !== 'gate' ? 0 : this.view === 'about' ? 0.22 : 1
    const speed = this.reduced ? 99 : dt * (this.open < 0 ? 0.9 : 1.6)
    this.dim += clamp(goal - this.dim, -speed, speed)
    light.uDim.value = this.dim * this.dim * (3 - 2 * this.dim)
  }

  /** Gives up sharpness of the reflection, then glow, then pixels when a device cannot keep up. */
  private adapt(raw: number) {
    if (raw > 0.2 || this.clock < 4) {
      this.slow = 0
      return
    }
    this.slow = clamp(this.slow + (raw > 0.03 ? 1 : -1), 0, 90)
    if (this.slow < 90 || this.level > 4) return
    this.slow = 0
    this.level++
    if (this.level === 1) this.bloom.enabled = false
    if (this.level >= 3) this.dpr = Math.max(1, this.dpr - 0.5)
    this.resize()
  }
}

export const supported = () => {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}
