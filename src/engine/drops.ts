import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  FloatType,
  GLSL3,
  HalfFloatType,
  Matrix4,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  RedFormat,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type WebGLRenderer,
} from 'three'
import { light } from './room'
import { HI, N, type Picture, type Target } from './types'
import { used } from './util'

/** Drops per side of the simulation texture. */
const SIDE = HI ? 384 : 180
export const DROPS = SIDE * SIDE
const EW = 150
const EH = Math.ceil(N / EW)
const WELLS = 16

const table = () => {
  const t = new DataTexture(new Float32Array(EW * EH * 4), EW, EH, RGBAFormat, FloatType)
  t.needsUpdate = true
  return t
}

const common = /* glsl */ `
  float rnd(vec2 p, float s) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973) + s * 0.137); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec3 spin(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
  uniform sampler2D tMap, eP, eS, eC, eQ;
  uniform mat4 uForm;
  uniform vec3 uEye;
  uniform sampler2D tPic;
  uniform vec4 uPic;
  ivec2 cell(float e) { int i = int(e + 0.5); return ivec2(i % ${EW}, i / ${EW}); }
  /* Spot on a camera-facing side of the element this drop belongs to, in the model's own space. */
  void spot(vec2 id, float e, out vec3 at, out vec3 normal) {
    if (uPic.x > 0.0) {
      int i = int(e + 0.5), cols = int(uPic.x);
      ivec2 g = ivec2(i % cols, i / cols);
      float deep = texelFetch(tPic, g, 0).a * 0.7;
      // What comes closer is drawn in by as much, otherwise the nose and cheeks bulge like in a fisheye lens.
      at = vec3((vec2(g) + 0.5 - uPic.xy * 0.5) * vec2(uPic.z, -uPic.z) * (1.0 - deep / uEye.z), deep);
      normal = vec3(0.0, 0.0, 1.0);
      return;
    }
    ivec2 c = cell(e);
    vec4 p = texelFetch(eP, c, 0), s = texelFetch(eS, c, 0), q = texelFetch(eQ, c, 0);
    vec3 look = spin(vec4(-q.xyz, q.w), normalize(uEye - p.xyz));
    vec3 open = vec3(1.0 - p.w, 1.0, 1.0 - s.w), area = vec3(s.y * s.z, s.x * s.z, s.x * s.y) * abs(look);
    #ifdef DEEP
    open = vec3(1.0 - p.w, 1.0 - s.w, 1.0);
    #endif
    area *= open;
    float pick = rnd(id, 1.0) * (area.x + area.y + area.z);
    vec3 o = vec3(rnd(id, 2.0), rnd(id, 3.0), rnd(id, 4.0)) - 0.5;
    if (pick < area.x) { normal = vec3(sign(look.x), 0.0, 0.0); LIFT(o, p.w) o.x = 0.5 * normal.x; }
    else if (pick < area.x + area.y) { normal = vec3(0.0, sign(look.y), 0.0); SIDEWAYS(o, s.w) o.y = 0.5 * normal.y; }
    else { normal = vec3(0.0, 0.0, sign(look.z)); FRONT(o, s.w) o.z = 0.5 * normal.z; }
    at = p.xyz + spin(q, o * s.xyz);
    normal = spin(q, normal);
  }
`
// Faces shared with a neighbour are hidden up to the neighbour's height; drops only sit above it.
const upright = common
  .replace('LIFT(o, p.w)', 'o.y = 0.5 - (0.5 - o.y) * open.x;')
  .replace('SIDEWAYS(o, s.w)', '')
  .replace('FRONT(o, s.w)', 'o.y = 0.5 - (0.5 - o.y) * open.z;')
const deep = common
  .replace('#ifdef DEEP', '#if 1')
  .replace('LIFT(o, p.w)', 'o.z = 0.5 - (0.5 - o.z) * open.x;')
  .replace('SIDEWAYS(o, s.w)', 'o.z = 0.5 - (0.5 - o.z) * open.y;')
  .replace('FRONT(o, s.w)', '')
export class Drops {
  readonly points: Points
  private e = { p: table(), s: table(), c: table(), q: table() }
  private map = new DataTexture(new Float32Array(DROPS).fill(-1), SIDE, SIDE, RedFormat, FloatType)
  private rts: [WebGLRenderTarget, WebGLRenderTarget]
  private sim: Record<'y' | 'z', ShaderMaterial>
  private skin: Record<'y' | 'z', ShaderMaterial>
  private quad: Mesh
  private scene = new Scene()
  private flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private axis: 'y' | 'z' = 'y'
  private weights = new Float32Array(N + 1)
  private hidden = new Float32Array(N * 2)
  readonly form = new Matrix4()
  readonly eye = new Vector3()

  private shared = {
    tMap: { value: this.map },
    eP: { value: this.e.p },
    eS: { value: this.e.s },
    eC: { value: this.e.c },
    eQ: { value: this.e.q },
    uForm: { value: this.form },
    uEye: { value: this.eye },
    tPos: { value: null as unknown },
    tVel: { value: null as unknown },
    uDt: { value: 0.016 },
    uAge: { value: 0 },
    uSnap: { value: 1 },
    uHand: { value: new Vector3() },
    uSwipe: { value: new Vector3() },
    uFacing: { value: new Vector3(0, 0, 1) },
    uWells: { value: Array.from({ length: WELLS }, () => new Vector3(0, 8, 0)) },
    uSun: { value: new Vector3(0, -1, 0) },
    uSize: { value: 1 },
    uGrow: { value: 1 },
    uKey: { value: new Color(1, 1, 1) },
    /** 1 while drops are free to spray and to hide during the opening. */
    uSpray: { value: 1 },
    uRain: { value: 0 },
    tPic: { value: null as unknown },
    /** Columns, rows and cell size of the photo, then the size of its drops. No columns: no photo. */
    uPic: { value: new Vector4() },
    ...light,
  }

  constructor(private renderer: WebGLRenderer) {
    this.map.needsUpdate = true
    const float = !!renderer.getContext().getExtension('EXT_color_buffer_float')
    const target = () =>
      new WebGLRenderTarget(SIDE, SIDE, { count: 2, type: float ? FloatType : HalfFloatType, format: RGBAFormat, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false })
    this.rts = [target(), target()]
    this.sim = { y: this.makeSim(upright), z: this.makeSim(deep) }
    this.skin = { y: this.makeSkin(upright), z: this.makeSkin(deep) }
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.sim.y)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(DROPS * 3), 3))
    this.points = new Points(geometry, this.skin.y)
    this.points.frustumCulled = false
  }

  private makeSim(chunk: string) {
    return new ShaderMaterial({
      glslVersion: GLSL3,
      uniforms: this.shared,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `
        precision highp float; precision highp sampler2D;
        layout(location = 0) out vec4 oPos;
        layout(location = 1) out vec4 oVel;
        uniform sampler2D tPos, tVel;
        uniform float uDt, uAge, uSnap, uTime, uSpray;
        uniform vec3 uHand, uSwipe, uFacing, uSun, uWells[${WELLS}];
        ${chunk}
        vec3 swirl(vec3 p) {
          return vec3(sin(p.y * 1.7 + uTime * 0.7) + cos(p.z * 2.3 - uTime * 0.4), sin(p.z * 1.9 + uTime * 0.5) + cos(p.x * 1.6 + uTime * 0.6), sin(p.x * 2.1 - uTime * 0.6) + cos(p.y * 1.4 + uTime * 0.3));
        }
        void main() {
          ivec2 c = ivec2(gl_FragCoord.xy);
          vec2 id = vec2(c);
          vec4 pos = texelFetch(tPos, c, 0), vel = texelFetch(tVel, c, 0);
          float e = texelFetch(tMap, c, 0).r;
          vec3 goal, n = vec3(0.0, 1.0, 0.0);
          bool rain = e < 0.0;
          float fall = 0.0;
          if (rain) {
            vec3 well = uWells[int(rnd(id, 5.0) * ${WELLS}.0)];
            fall = fract(uTime * (0.05 + 0.05 * rnd(id, 6.0)) + rnd(id, 7.0));
            vec2 o = (vec2(rnd(id, 8.0), rnd(id, 9.0)) - 0.5) * 0.42;
            goal = well + vec3(o.x, 0.0, o.y) + uSun / -uSun.y * well.y * fall;
          } else {
            vec3 at;
            spot(id, e, at, n);
            goal = (uForm * vec4(at, 1.0)).xyz;
            n = normalize(mat3(uForm) * n);
            // A few drops hover off the surface like spray.
            float spray = rnd(id, 10.0);
            if (spray > (uPic.x > 0.0 ? 0.97 : 0.95) && (uPic.x <= 0.0 || fract(e) > 0.1)) goal += uSpray * n * pow(rnd(id, 11.0), 3.0) * (uPic.x > 0.0 ? 0.2 : 0.45) + uSpray * swirl(goal * 1.3 + spray * 40.0) * 0.012;
          }
          float wait = 0.12 + 0.55 * rnd(id, 12.0) + 0.09 * clamp(goal.y, 0.0, 4.0);
          float hold = uSnap > 0.5 ? 1.0 : smoothstep(wait, wait + 0.75, uAge);
          if (uSnap > 0.5 || (rain && hold > 0.98)) {
            oPos = vec4(goal, 1.0);
            oVel = vec4(uSun * 0.4, 0.0);
            return;
          }
          vec3 p = pos.xyz, v = vel.xyz;
          // At the gate the drops keep to their place, loose ones would cut through the side of the bowl.
          if (uSpray < 0.5 && hold > 0.98) {
            vec3 next = mix(p, goal, 1.0 - exp(-uDt * 40.0));
            oPos = vec4(next, 1.0);
            oVel = vec4((next - p) / max(uDt, 0.004) * 0.3, vel.w * 0.8);
            return;
          }
          vec3 push = (goal - p) * mix(1.5, 95.0, hold * hold);
          push += swirl(p * 0.9 + rnd(id, 13.0)) * 2.6 * (1.0 - hold);
          // The pointer moves the air on a plane through the model.
          vec3 off = p - uHand;
          off -= uFacing * dot(off, uFacing) * 0.75;
          float near = exp(-dot(off, off) * 9.0);
          push += (uSwipe * 11.0 + off * length(uSwipe) * 26.0 + swirl(p * 4.0) * length(uSwipe) * 2.5) * near;
          v = (v + push * uDt) * exp(-uDt * mix(2.2, 15.0, hold));
          p += v * uDt;
          if (p.y < 0.02) { p.y = 0.02; v.y = abs(v.y) * 0.3; }
          oPos = vec4(p, 1.0);
          oVel = vec4(v, mix(vel.w, clamp(length(v) * 0.45, 0.0, 1.0), 0.18));
        }`,
    })
  }

  private makeSkin(chunk: string) {
    return new ShaderMaterial({
      glslVersion: GLSL3,
      uniforms: this.shared,
      vertexShader: /* glsl */ `
        precision highp sampler2D;
        uniform sampler2D tPos, tVel;
        uniform float uSize, uGrow, uLamps, uRain, uAge, uSpray;
        uniform vec3 uSky, uKey;
        out vec3 vCol;
        ${chunk}
        void main() {
          ivec2 c = ivec2(gl_VertexID % ${SIDE}, gl_VertexID / ${SIDE});
          vec2 id = vec2(c);
          vec3 p = texelFetch(tPos, c, 0).xyz;
          float heat = texelFetch(tVel, c, 0).w;
          float e = texelFetch(tMap, c, 0).r;
          float size = 0.75 + 0.5 * rnd(id, 14.0);
          vec3 col;
          if (e < 0.0) {
            col = (uSky * vec3(1.0, 0.93, 0.8) + uLamps * vec3(0.3, 0.16, 0.06)) * (0.5 + rnd(id, 15.0)) * uRain;
            size *= 0.8;
          } else if (uPic.x > 0.0) {
            // Colour straight from the photo, only the size changes a little with it.
            int i = int(e + 0.5), cols = int(uPic.x);
            vec3 photo = texelFetch(tPic, ivec2(i % cols, i / cols), 0).rgb;
            float tone = dot(photo, vec3(0.3, 0.55, 0.15));
            col = photo * 1.1 + vec3(0.010, 0.022, 0.026);
            size = uPic.w * (1.02 + 0.12 * smoothstep(0.0, 0.5, tone));
          } else {
            vec3 at, n;
            spot(id, e, at, n);
            n = normalize(mat3(uForm) * n);
            vec3 base = texelFetch(eC, cell(e), 0).rgb;
            vec3 look = normalize(cameraPosition - p);
            float key = max(dot(n, normalize(vec3(0.45, 0.85, 0.55))), 0.0);
            float rim = pow(1.0 - max(dot(n, look), 0.0), 2.5);
            float spark = step(0.985, rnd(id, 16.0));
            size *= uGrow;
            col = base * (0.2 + 0.62 * key + 0.16 * max(n.z, 0.0)) * uKey + base * rim * 0.3 + (0.15 + base) * spark * 0.8;
            col *= 0.86 + 0.28 * rnd(id, 17.0);
          }
          col = mix(col, (col + vec3(0.12, 0.42, 0.4)) * 0.8, clamp(heat * 0.8, 0.0, 0.6) * (uPic.x > 0.0 ? 0.35 : 1.0));
          vCol = col;
          vec4 v = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * v;
          // Only a little dust is in the air while the hall is being built.
          bool early = e >= 0.0 && uSpray > 0.5 && rnd(id, 19.0) > 0.06 + smoothstep(-0.4, 0.9, uAge);
          if (e < -1.5 || (e < 0.0 && uRain < 0.01) || early) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = max(1.0, uSize * size * (1.0 + heat * 0.35) / -v.z);
        }`,
      fragmentShader: /* glsl */ `
        precision highp float;
        in vec3 vCol;
        out vec4 oCol;
        void main() {
          vec2 d = gl_PointCoord - 0.5;
          float r = dot(d, d) * 4.0;
          if (r > 1.0) discard;
          oCol = vec4(vCol * (1.12 - 0.4 * r), 1.0);
        }`,
    })
  }

  setWells(wells: Vector3[], sun: Vector3) {
    this.shared.uSun.value.copy(sun)
    // Rain comes from the wells whose light lands closest to the stone.
    const near = wells
      .map((w) => ({ w, d: Math.hypot(w.x - (sun.x / sun.y) * w.y, w.z - (sun.z / sun.y) * w.y) }))
      .sort((a, b) => a.d - b.d)
    this.shared.uWells.value.forEach((v, i) => v.copy(near[i % near.length].w))
  }

  /** Copies the model's current state to the GPU. */
  upload(o: Target) {
    const n = used.count
    const { p, s, c, q } = this.e
    const [P, S, C, Q] = [p, s, c, q].map((t) => t.image.data as unknown as Float32Array)
    for (let i = 0; i < n; i++) {
      const a = i * 3
      const b = i * 4
      for (let k = 0; k < 3; k++) {
        P[b + k] = o.p[a + k]
        S[b + k] = o.s[a + k]
        C[b + k] = o.c[a + k]
      }
      P[b + 3] = this.hidden[i * 2]
      S[b + 3] = this.hidden[i * 2 + 1]
    }
    Q.set(o.q.subarray(0, n * 4))
    p.needsUpdate = s.needsUpdate = c.needsUpdate = q.needsUpdate = true
  }

  /** One drop for every point of the photo. */
  assignPicture(p: Picture) {
    this.shared.tPic.value = p.texture
    this.shared.uPic.value.set(p.cols, p.rows, p.unit, 1)
    this.points.material = this.skin[(this.axis = 'y')]
    const map = this.map.image.data as unknown as Float32Array
    const stride = 7919
    // Only spare drops, marked by the fraction, may wander off, so the face has no holes.
    const count = Math.min(p.cells.length, DROPS)
    for (let i = 0; i < DROPS; i++) map[(i * stride) % DROPS] = p.cells[Math.floor(((i % count) * p.cells.length) / count)] + (i < count ? 0 : 0.25)
    this.map.needsUpdate = true
    return count
  }

  /** Shares the drops out over the visible surface of the model. Some of the rest rains from the dome. */
  assign(o: Target, columns: 'y' | 'z' | undefined, density: number) {
    this.shared.uPic.value.set(0, 0, 0, 0)
    this.axis = columns ?? 'y'
    this.points.material = this.skin[this.axis]
    const n = used.count
    this.hide(o, n, columns)
    const { x: ex, y: ey, z: ez } = this.eye
    const w = this.weights
    let sum = 0
    for (let i = 0; i < n; i++) {
      const a = i * 3
      const [dx, dy, dz] = [ex - o.p[a], ey - o.p[a + 1], ez - o.p[a + 2]]
      const l = 1 / Math.hypot(dx, dy, dz)
      const [sx, sy, sz] = [o.s[a], o.s[a + 1], o.s[a + 2]]
      const h0 = 1 - this.hidden[i * 2]
      const h1 = 1 - this.hidden[i * 2 + 1]
      const deepAxis = columns === 'z'
      sum += sy * sz * Math.abs(dx) * l * h0 + sx * sz * Math.abs(dy) * l * (deepAxis ? h1 : 1) + sx * sy * Math.abs(dz) * l * (deepAxis ? 1 : h1)
      w[i] = sum
    }
    const scale = this.form.getMaxScaleOnAxis()
    const count = Math.min(Math.floor(DROPS * 0.94), Math.floor(sum * scale * scale * density))
    const map = this.map.image.data as unknown as Float32Array
    // Steps through the texture with a stride coprime to its size, so neighbours in the model come from everywhere.
    const stride = 7919
    let e = 0
    for (let i = 0; i < DROPS; i++) {
      const slot = (i * stride) % DROPS
      if (i >= count) {
        map[slot] = i - count < DROPS * 0.03 ? -1 : -2
        continue
      }
      const goal = ((i + 0.5) / count) * sum
      while (e < n - 1 && w[e] < goal) e++
      map[slot] = e
    }
    this.map.needsUpdate = true
    // Fewer drops than the surface needs: each one grows to keep the model closed.
    this.shared.uGrow.value = Math.min(2.2, Math.max(1, Math.sqrt((sum * scale * scale * density) / count)))
    return count
  }

  /** Part of each side face that a neighbouring column covers. */
  private hide(o: Target, n: number, columns: 'y' | 'z' | undefined) {
    this.hidden.fill(0)
    if (!columns) return
    const [u, v, w] = columns === 'y' ? [0, 2, 1] : [0, 1, 2]
    const grid = new Map<number, number>()
    const key = (a: number, b: number) => Math.round(a * 50) * 100003 + Math.round(b * 50)
    for (let i = 0; i < n; i++) {
      const k = key(o.p[i * 3 + u], o.p[i * 3 + v])
      if (o.s[i * 3 + w] > 0 && !grid.has(k)) grid.set(k, i)
    }
    const eye = [this.eye.x, this.eye.y, this.eye.z]
    const top = (i: number) => o.p[i * 3 + w] + o.s[i * 3 + w] / 2
    const find = (a: number, b: number) => {
      const k = key(a, b)
      return grid.get(k) ?? grid.get(k + 1) ?? grid.get(k - 1) ?? grid.get(k + 100003) ?? grid.get(k - 100003)
    }
    for (let i = 0; i < n; i++) {
      const a = o.p[i * 3 + u]
      const b = o.p[i * 3 + v]
      const h = o.s[i * 3 + w]
      if (!h) continue
      const cover = (j: number | undefined) => (j === undefined || j === i ? 0 : Math.min(0.97, Math.max(0, (top(j) - (top(i) - h)) / h)))
      this.hidden[i * 2] = cover(find(a + Math.sign(eye[u] - a) * o.s[i * 3 + u], b))
      this.hidden[i * 2 + 1] = cover(find(a, b + Math.sign(eye[v] - b) * o.s[i * 3 + v]))
    }
  }

  /** `picture` is the size of a photo drop relative to an ordinary one. */
  setLook(size: number, rain: number, spray: number, picture: number) {
    this.shared.uSize.value = size
    this.shared.uRain.value = rain
    this.shared.uSpray.value = spray
    this.shared.uPic.value.w = picture
  }

  hand(at: Vector3, swipe: Vector3, facing: Vector3) {
    this.shared.uHand.value.copy(at)
    this.shared.uSwipe.value.copy(swipe)
    this.shared.uFacing.value.copy(facing)
  }

  step(dt: number, age: number, snap: boolean) {
    const u = this.shared
    u.uDt.value = dt
    u.uAge.value = age
    u.uSnap.value = snap ? 1 : 0
    u.tPos.value = this.rts[0].textures[0]
    u.tVel.value = this.rts[0].textures[1]
    this.quad.material = this.sim[this.axis]
    this.renderer.setRenderTarget(this.rts[1])
    this.renderer.render(this.scene, this.flat)
    this.renderer.setRenderTarget(null)
    this.rts.reverse()
    u.tPos.value = this.rts[0].textures[0]
    u.tVel.value = this.rts[0].textures[1]
  }

  dispose() {
    this.rts.forEach((t) => t.dispose())
    this.points.geometry.dispose()
  }
}
