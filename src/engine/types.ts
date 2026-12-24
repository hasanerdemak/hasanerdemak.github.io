import type { DataTexture, Ray } from 'three'

const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
const weak = typeof navigator !== 'undefined' && (navigator.hardwareConcurrency ?? 8) <= 4

/** Full detail on computers, a coarser grid on phones and weak machines. */
export const HI = !coarse && !weak
export const N = HI ? 22000 : 9000

export type SceneId = 'bowl' | 'name' | 'trim' | 'freya' | 'turkey' | 'sea' | 'bowling' | 'portrait' | 'rally'
export type View = 'gate' | 'home' | 'work' | 'project' | 'about' | 'contact'

/** Where a form writes the state it wants: one entry per element, not per rendered block. */
export interface Target {
  p: Float32Array
  s: Float32Array
  /** Linear colour. Values above 1 glow. */
  c: Float32Array
  q: Float32Array
}

export interface Pointer {
  /** Normalised device coordinates. */
  x: number
  y: number
  /** Seconds since the pointer last moved. */
  idle: number
  ray: Ray
}

export interface Context {
  t: number
  dt: number
  pointer: Pointer
  portrait: boolean
  reduced: boolean
  /** Glide from the current pose to whatever the form writes next. `lift` scatters blocks on the way. */
  morph(seconds: number, lift?: number): void
  /** Publish a value the page shows. */
  emit(key: string, value: string | number): void
}

export interface Framing {
  /** Metres the model stands in front of its usual place. */
  near?: number
  target: [number, number, number]
  /** Degrees around the vertical axis and above the horizon. */
  azimuth: number
  elevation: number
  /** World size that has to fit in the free part of the screen. */
  width: number
  height: number
}

/** A photo on a grid. Each drop stands for one of `cells`. */
export interface Picture {
  /** Linear colour, and depth in the fourth channel. */
  texture: DataTexture
  cells: number[]
  cols: number
  rows: number
  /** Width of one grid cell in the model's own space. */
  unit: number
  step: number
}

export interface Form {
  picture?: Picture | null
  /** Axis along which neighbouring elements stand side by side, so their shared faces stay hidden. */
  columns?: 'y' | 'z'
  view(portrait: boolean): Framing
  enter?(ctx: Context): void
  /** Writes targets. Returns true while the form keeps moving on its own. */
  update(out: Target, ctx: Context): boolean
  tap?(ctx: Context): void
  send?(key: string, value: number, ctx: Context): void
}
