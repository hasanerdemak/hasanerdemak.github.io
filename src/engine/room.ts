import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  LineSegments,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  TextureLoader,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type PerspectiveCamera,
  type Scene,
  type Texture,
  type WebGLRenderer,
} from 'three'
import { HI } from './types'

type Span = [offset: number, count: number]
interface Manifest {
  q: number
  sun: [number, number, number]
  eyes: [number, number, number, number, number, number, number][]
  groups: Record<string, { pos: Span; uv: Span; index: Span; lines: Span; tri: Span }>
}

export const RIPPLES = 6
/** Seconds after which the whole hall stands. */
export const OPENED = 9

export const light = {
  uTime: { value: 0 },
  uSky: { value: new Color(1, 1, 1) },
  uLamps: { value: 1 },
  /** Seconds since the visitor came in. Below zero only the stone and the stars are there. */
  uOpen: { value: -1 },
  /** Fades the hall, never the model. */
  uDim: { value: 0 },
  /** Radius of the thin wave that runs out on every change of scene. */
  uPulse: { value: 99 },
  uGlow: { value: new Color() },
  uGlowAt: { value: new Vector3(0, 2.3, 0) },
  uMirror: { value: null as Texture | null },
  uScreen: { value: new Vector2(1, 1) },
  uRipple: { value: Array.from({ length: RIPPLES }, () => new Vector4(0, 0, -99, 0)) },
}

const noise = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float grain(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) { return 0.55 * grain(p) + 0.3 * grain(p * 2.1 + 7.3) + 0.15 * grain(p * 4.3 - 3.1); }
`

/** When the light reaches a point: down onto the stone, over the dome, then down the arches and walls like water. */
const wave = {
  stone: '1.9 + 0.4 * distance(p, vec3(0.0, 0.65, 0.0))',
  floor: '2.7 + 0.25 * length(p.xz)',
  dome: '2.5 + 0.2 * length(p.xz) + 0.1 * (10.6 - p.y)',
  near: '3.3 + 0.2 * (5.8 - p.y) + 0.05 * length(p.xz)',
  far: '3.6 + 0.18 * (5.3 - p.y) + 0.06 * length(p.xz)',
}
export type Part = keyof typeof wave
const PARTS = Object.keys(wave) as Part[]
const front = (part: Part) => /* glsl */ `
  float arrival(vec3 p) {
    float h = atan(p.z, p.x) * 6.0 + length(p.xz) * 0.4;
    float drip = ${part === 'floor' || part === 'dome' ? '0.7 * grain(p.xz * 2.0) + 0.5 * grain(p.xz * 8.0)' : '0.75 * grain(vec2(h * 3.0, p.y * 0.4)) + 0.35 * grain(vec2(h * 12.0, p.y * 0.6 + 4.0))'};
    return ${wave[part]} + drip * 0.75;
  }
`

const surface = (part: Part, day: Texture, night: Texture) =>
  new ShaderMaterial({
    side: DoubleSide,
    uniforms: { ...light, tDay: { value: day }, tNight: { value: night } },
    vertexShader: 'varying vec2 vUv; varying vec3 vAt; void main() { vUv = uv; vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tDay, tNight, uMirror;
      uniform vec3 uSky, uGlow, uGlowAt;
      uniform float uTime, uLamps, uOpen, uDim;
      uniform vec2 uScreen;
      uniform vec4 uRipple[${RIPPLES}];
      varying vec2 vUv; varying vec3 vAt;
      ${noise}
      ${front(part)}
      void main() {
        float since = 9.0;
        if (uOpen < ${OPENED.toFixed(1)}) {
          since = uOpen - arrival(vAt);
          if (since < 0.0) discard;
        }
        vec3 day = texture2D(tDay, vUv).rgb, night = texture2D(tNight, vUv).rgb;
        day = day * day * day * 3.0;
        night = night * night * night * 1.5;
        vec3 col = day * uSky * 1.4 + night * uLamps * 3.4;
        // The model in the middle lights the hall in its own colour.
        vec3 toGlow = uGlowAt - vAt;
        vec3 body = (day + night * vec3(0.7, 1.0, 1.7)) / (0.05 + dot(day + night, vec3(0.4)));
        col += body * uGlow * 0.11 / (0.6 + dot(toGlow, toGlow) * 0.55);
        ${
          part === 'floor'
            ? /* glsl */ `
        vec2 wave = vec2(grain(vAt.xz * 2.6 + uTime * 0.35) - grain(vAt.xz * 2.6 + 9.0 - uTime * 0.3), grain(vAt.zx * 2.4 - uTime * 0.32) - grain(vAt.zx * 2.4 + 5.0 + uTime * 0.36)) * 0.016;
        for (int i = 0; i < ${RIPPLES}; i++) {
          vec2 d = vAt.xz - uRipple[i].xy;
          float r = length(d) + 1e-3, age = uTime - uRipple[i].z, x = r - age * 1.5;
          wave += d / r * sin(x * 17.0) * exp(-x * x * 5.0) * exp(-age * 0.9) * uRipple[i].w * step(0.0, age);
        }
        float wet = smoothstep(0.28, 0.6, fbm(vAt.xz * 0.55 + 3.0));
        vec3 look = normalize(cameraPosition - vAt);
        float facing = pow(1.0 - max(look.y, 0.0), 4.0);
        vec2 at = gl_FragCoord.xy / uScreen + wave * vec2(1.0, 1.8);
        vec3 mirror = textureLod(uMirror, at, mix(3.2, 0.7, wet)).rgb;
        col = col * mix(0.72, 0.5, wet) + mirror * mix(0.2, 0.7, wet) * (0.4 + 1.1 * facing);`
            : ''
        }
        // Steam: thicker far away and near the floor.
        float far = distance(cameraPosition, vAt);
        float mist = (1.0 - exp(-far * 0.013)) * (0.55 + 0.9 * fbm(vAt.xy * 0.35 + vec2(uTime * 0.03, -uTime * 0.05))) * mix(1.25, 0.55, smoothstep(0.0, 4.5, vAt.y));
        vec3 air = uSky * vec3(0.07, 0.11, 0.125) + uLamps * vec3(0.06, 0.03, 0.013) + uGlow * 0.012;
        col = mix(col, air, clamp(mist, 0.0, 0.85));
        if (since < 4.0) {
          float hot = exp(-since * 3.0);
          col = col * smoothstep(0.1, 0.9, since) + vec3(0.03, 0.52, 0.48) * hot * 0.8 + vec3(0.75, 1.0, 0.9) * exp(-since * 9.0) * 1.5;
        }
        col *= uDim;
        gl_FragColor = vec4(col, 1.0);
      }`,
  })

/** Outlines come first, part by part. Later a thin wave runs through them on every change of scene. */
const drawing = (part: Part, start: number, idle: number) =>
  new ShaderMaterial({
    uniforms: light,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z -= 0.0006 * gl_Position.w; }',
    fragmentShader: /* glsl */ `
      uniform float uOpen, uPulse, uDim, uTime;
      uniform vec3 uGlow;
      varying vec3 vAt;
      ${noise}
      ${front(part)}
      void main() {
        float r = length(vAt - vec3(0.0, 0.6, 0.0));
        float on = exp(-pow((uPulse - r) * 1.5, 2.0)) * 0.55;
        if (uOpen < ${OPENED.toFixed(1)}) {
          float drawn = uOpen - ${start.toFixed(2)} - 0.05 * length(vAt.xz) - 0.05 * vAt.y;
          on = smoothstep(0.0, 0.25, drawn) * (0.4 + 1.1 * exp(-max(drawn, 0.0) * 3.0));
          on = max(on, ${idle.toFixed(2)} * (0.75 + 0.5 * grain(vec2(uTime * 2.0, vAt.y * 1.5 + vAt.x)))) * (1.0 - smoothstep(0.0, 0.5, uOpen - arrival(vAt)));
        }
        gl_FragColor = vec4(mix(vec3(0.45, 0.95, 0.9), uGlow, 0.2) * on * uDim, 1.0);
      }`,
  })

/** The dark before the hall: warm dust and a floor of hexagonal slabs that only shows where the light falls. */
const nothing = () =>
  new ShaderMaterial({
    uniforms: { ...light, uUnproject: { value: new Matrix4() } },
    depthTest: false,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform mat4 uUnproject;
      varying vec3 vRay;
      void main() { vec4 a = uUnproject * vec4(position.xy, 1.0, 1.0); vRay = a.xyz / a.w - cameraPosition; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uOpen, uDim;
      varying vec3 vRay;
      ${noise}
      float slab(vec2 p) {
        const vec2 s = vec2(1.0, 1.7320508);
        vec2 a = mod(p, s) - s * 0.5, b = mod(p - s * 0.5, s) - s * 0.5;
        vec2 g = abs(dot(a, a) < dot(b, b) ? a : b);
        return 0.5 - max(dot(g, s * 0.5), g.x);
      }
      void main() {
        vec3 d = normalize(vRay);
        vec2 p = d.xy / max(-d.z, 0.05);
        float cloud = fbm(vec2(p.x * 1.8 + uTime * 0.015, p.y * 3.0 - uTime * 0.02) + 0.8 * fbm(p * 3.0));
        vec3 col = vec3(0.0010, 0.0022, 0.0026) + vec3(0.0050, 0.0095, 0.0100) * smoothstep(0.35, 0.85, cloud);
        if (d.y < -0.002) {
          vec3 g = cameraPosition - d * cameraPosition.y / d.y;
          float r = length(g.xz);
          float width = fwidth(g.x) + fwidth(g.z);
          float seam = 1.0 - smoothstep(0.012, 0.024 + width * 1.2, slab(g.xz * 1.3));
          float pool = exp(-r * r * 0.085) * (0.5 + 0.8 * fbm(g.xz * 0.8 + uTime * 0.03));
          col += vec3(0.105, 0.082, 0.055) * pool * (0.35 + 0.9 * (1.0 - seam) * (0.6 + 0.5 * grain(floor(g.xz * 2.0)))) + vec3(0.05, 0.12, 0.115) * seam * exp(-r * 0.22) * 0.28;
        }
        float flash = smoothstep(1.9, 3.2, uOpen) * smoothstep(7.0, 4.2, uOpen);
        col += vec3(0.006, 0.034, 0.034) * flash * exp(-dot(p, p) * 1.2);
        gl_FragColor = vec4(col * uDim, 1.0);
      }`,
  })

/** Light falling through the wells of the dome, drawn as soft hollow columns. */
const shaft = (gate: boolean) =>
  new ShaderMaterial({
    uniforms: light,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    vertexShader:
      'varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vAt; void main() { vUv = uv; vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - p.xyz); gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: /* glsl */ `
      uniform vec3 uSky; uniform float uTime, uOpen, uDim;
      varying vec3 vN, vV, vAt; varying vec2 vUv;
      ${noise}
      void main() {
        float soft = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
        float dust = 0.35 + 1.1 * fbm(vec2(vAt.x + vAt.z, vAt.y * 0.7 - uTime * 0.12) * 1.3);
        float fade = mix(0.25, 1.0, vUv.y) * smoothstep(0.0, 0.08, vUv.y);
        float open = ${gate ? 'mix(1.0, 0.0, smoothstep(2.5, 6.5, uOpen)) * 4.2' : 'smoothstep(3.0, 7.0, uOpen)'};
        gl_FragColor = vec4(uSky * vec3(1.0, 0.95, 0.86) * soft * dust * fade * open * uDim * 0.05, 1.0);
      }`,
  })

const steam = () =>
  new ShaderMaterial({
    uniforms: light,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: 'varying vec2 vUv; varying vec3 vAt; void main() { vUv = uv; vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: /* glsl */ `
      uniform vec3 uSky, uGlow; uniform float uTime, uLamps, uOpen, uDim;
      varying vec2 vUv; varying vec3 vAt;
      ${noise}
      void main() {
        vec2 q = vAt.xy * vec2(0.8, 1.1) + vec2(vAt.z * 1.7 + uTime * 0.07, -uTime * 0.13);
        float cloud = smoothstep(0.42, 0.95, fbm(q + 0.6 * fbm(q * 1.7)));
        float edge = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x) * smoothstep(0.0, 0.12, vUv.y) * pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.4);
        vec3 col = uSky * vec3(0.09, 0.115, 0.125) + uLamps * vec3(0.09, 0.05, 0.024) + uGlow * 0.05;
        gl_FragColor = vec4(col * cloud * edge * smoothstep(4.0, 7.5, uOpen) * uDim * 0.75, 1.0);
      }`,
  })

/** Blender is z-up, three.js is y-up. */
const turnUp = (raw: Int16Array, q: number) => {
  const out = new Float32Array(raw.length)
  for (let i = 0; i < raw.length; i += 3) {
    out[i] = raw[i] / q
    out[i + 1] = raw[i + 2] / q
    out[i + 2] = -raw[i + 1] / q
  }
  return out
}

export class Room {
  readonly group = new Group()
  /** Drawn behind everything until the hall stands. */
  readonly nothing: Mesh<PlaneGeometry, ShaderMaterial>
  /** Where rain falls from, and the direction of the light. */
  wells: Vector3[] = []
  sun = new Vector3(0, -1, 0)
  private target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter })
  private floor: Mesh | null = null
  private camera: PerspectiveCamera | null = null
  private flip = new Matrix4().makeScale(1, -1, 1)
  private next = 0

  constructor() {
    this.nothing = new Mesh(new PlaneGeometry(2, 2), nothing())
    this.nothing.frustumCulled = false
    this.nothing.renderOrder = -10
    this.group.add(this.nothing)
    light.uMirror.value = this.target.texture
  }

  update(camera: PerspectiveCamera) {
    this.nothing.visible = light.uOpen.value < OPENED
    ;(this.nothing.material.uniforms.uUnproject.value as Matrix4).multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
  }

  async load(base: string, renderer: WebGLRenderer, progress: (share: number) => void) {
    const loader = new TextureLoader()
    const small = HI ? '' : '-s'
    let done = 0
    const step = <T,>(value: T) => (progress(++done / (2 + PARTS.length * 2)), value)
    const texture = async (name: string) => {
      const t = await loader.loadAsync(`${base}${name}${small}.webp`)
      t.anisotropy = 8
      return step(t)
    }
    const get = async (file: string) => {
      const r = await fetch(base + file)
      if (!r.ok) throw new Error(`${file}: ${r.status}`)
      return r
    }
    const [info, bin, ...maps] = await Promise.all([
      get('room.json').then((r) => r.json() as Promise<Manifest>).then(step),
      get('room.bin').then((r) => r.arrayBuffer()).then(step),
      ...PARTS.flatMap((n) => [texture(`${n}-day`), texture(`${n}-night`)]),
    ])
    maps.forEach((t) => renderer.initTexture(t))
    const starts: Record<Part, [number, number]> = { stone: [0, 0.42], floor: [0.2, 0], near: [0.35, 0], far: [0.8, 0], dome: [0.7, 0] }
    PARTS.forEach((name, i) => {
      const g = info.groups[name]
      const geometry = new BufferGeometry()
      geometry.setAttribute('position', new BufferAttribute(turnUp(new Int16Array(bin, ...g.pos), info.q), 3))
      geometry.setAttribute('uv', new BufferAttribute(new Uint16Array(bin, ...g.uv), 2, true))
      geometry.setIndex(new BufferAttribute(new Uint32Array(bin, ...g.index), 1))
      const mesh = new Mesh(geometry, surface(name, maps[i * 2], maps[i * 2 + 1]))
      if (name === 'floor') this.floor = mesh
      const edges = new BufferGeometry()
      edges.setAttribute('position', new BufferAttribute(turnUp(new Int16Array(bin, ...g.lines), info.q), 3))
      this.group.add(mesh, new LineSegments(edges, drawing(name, ...starts[name])))
    })
    for (const name of ['lamp', 'day']) {
      const geometry = new BufferGeometry()
      geometry.setAttribute('position', new BufferAttribute(turnUp(new Int16Array(bin, ...info.groups[name].tri), info.q), 3))
      const colour = name === 'lamp' ? 'vec3(1.0, 0.56, 0.24) * (0.35 + 5.0 * uLamps)' : 'uSky * vec3(0.8, 0.95, 1.0) * 2.0'
      const material = new ShaderMaterial({
        side: DoubleSide,
        uniforms: light,
        vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform vec3 uSky; uniform float uLamps, uOpen, uDim, uTime; varying vec3 vAt; void main() { gl_FragColor = vec4(${colour} * uDim * ${name === 'day' ? 'max(smoothstep(1.2, 3.2, uOpen), 0.10 + 0.05 * sin(uTime * 1.3 + floor(vAt.x * 1.5) * 7.0 + floor(vAt.z * 1.5) * 3.0))' : 'smoothstep(4.6, 6.6, uOpen)'}, 1.0); }`,
      })
      this.group.add(new Mesh(geometry, material))
    }

    this.sun.set(info.sun[0], info.sun[2], -info.sun[1])
    const down = this.sun.clone().negate()
    const beam = shaft(false)
    const reach = 11 / down.y
    const first = new Mesh(new CylinderGeometry(0.55, 1.5, reach, 28, 1, true), shaft(true))
    first.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), down))
    first.position.copy(down).multiplyScalar(reach / 2)
    this.group.add(first)
    for (const [x, y, z, nx, ny, nz, r] of info.eyes) {
      const from = new Vector3(x, z, -y)
      this.wells.push(from)
      // A well only lets the sun through when it is roughly in line with it.
      if (new Vector3(nx, nz, -ny).dot(down) < 0.86) continue
      const length = from.y / down.y
      const tube = new Mesh(new CylinderGeometry(r * 0.72, r * 1.02, length, 20, 1, true), beam)
      tube.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), down))
      tube.position.copy(from).addScaledVector(this.sun, length / 2)
      this.group.add(tube)
    }
    const cloud = steam()
    for (const [x, z, w, h] of [[-3.4, -5.2, 9, 3], [3.2, -3.6, 8, 2.6], [0.4, -2.2, 7, 2], [-3, 0.6, 6, 1.7], [3.1, 1.2, 6, 1.5], [0, 2.6, 7, 1.1]]) {
      const puff = new Mesh(new PlaneGeometry(w, h), cloud)
      puff.position.set(x, h / 2, z)
      puff.renderOrder = 5
      this.group.add(puff)
    }
  }

  ripple(x: number, z: number, power: number) {
    light.uRipple.value[this.next++ % RIPPLES].set(x, z, light.uTime.value, power)
  }

  resize(w: number, h: number, share: number) {
    this.target.setSize(Math.max(1, Math.round(w * share)), Math.max(1, Math.round(h * share)))
    light.uScreen.value.set(w, h)
  }

  /** Draws the hall upside down for the wet floor. */
  reflect(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
    if (!this.floor || light.uOpen.value < 2) return
    const c = (this.camera ??= camera.clone())
    c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false
    c.projectionMatrix.copy(camera.projectionMatrix)
    c.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    c.matrixWorld.multiplyMatrices(this.flip, camera.matrixWorld)
    c.matrixWorldInverse.copy(c.matrixWorld).invert()
    const before = this.nothing.visible
    this.floor.visible = this.nothing.visible = false
    renderer.setRenderTarget(this.target)
    renderer.clear()
    renderer.render(scene, c)
    renderer.setRenderTarget(null)
    this.floor.visible = true
    this.nothing.visible = before
  }

  dispose() {
    this.target.dispose()
  }
}
