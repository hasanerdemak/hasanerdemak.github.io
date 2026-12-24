import { DataTexture, FloatType, NearestFilter, RGBAFormat } from 'three'
import type { Form, Framing, Picture, Target } from '../types'
import { hideFrom } from '../util'
import { HI, N } from '../types'

/** Every drop is one point of the photo, in its own colour, so the face stays readable. */
export class Portrait implements Form {
  picture: Picture | null = null

  view(): Framing {
    // Turned to the angle of the camera, so the photo keeps its proportions.
    return { target: [0, 0, 0], azimuth: 0, elevation: 7.5, width: 10.4, height: 11, near: 1.9 }
  }

  async load(url: string) {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const g = canvas.getContext('2d', { willReadFrequently: true })!
    g.drawImage(image, 0, 0)
    const cols = image.width
    const rows = image.height / 2
    const { data } = g.getImageData(0, 0, cols, rows * 2)
    const out = new Float32Array(cols * rows * 4)
    const cells: number[] = []
    const linear = (v: number) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    const step = HI ? 1 : 2
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x
        const depth = data[(i + rows * cols) * 4]
        for (let k = 0; k < 3; k++) out[i * 4 + k] = linear(data[i * 4 + k])
        out[i * 4 + 3] = depth / 255
        // The chest and the sleeves, which the photo cuts off, thin out into loose drops.
        const edge = Math.min((1 - y / rows) / 0.2, Math.min(x, cols - 1 - x) / (cols * 0.09))
        const kept = Math.min(1, edge ** 1.4 + 0.02)
        const dice = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1
        if (dice < kept && depth > 12 && x % step === 0 && y % step === 0) cells.push(i)
      }
    const texture = new DataTexture(out, cols, rows, RGBAFormat, FloatType)
    texture.minFilter = texture.magFilter = NearestFilter
    texture.needsUpdate = true
    this.picture = { texture, cells, cols, rows, unit: 10 / cols, step }
  }

  update(out: Target) {
    out.p.fill(0, 0, 3)
    out.s.fill(0.1, 0, 3)
    out.c.set([0.55, 0.42, 0.32])
    hideFrom(out, 1, N)
    return false
  }
}
