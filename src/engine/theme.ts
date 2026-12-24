import type { SceneId } from './types'

/** The hall goes from dawn to night from the first stop to the last: colour of the light from the dome, then strength of the lamps. */
export interface Hour {
  sky: [number, number, number]
  lamps: number
}

export const hours: Record<SceneId, Hour> = {
  bowl: { sky: [1.2, 0.95, 0.75], lamps: 0.3 },
  name: { sky: [1.5, 1.12, 0.86], lamps: 0.35 },
  portrait: { sky: [0.5, 0.62, 0.72], lamps: 0.5 },
  trim: { sky: [1.2, 1.24, 1.22], lamps: 0.45 },
  freya: { sky: [1.5, 0.92, 0.46], lamps: 0.6 },
  turkey: { sky: [1.25, 0.52, 0.3], lamps: 0.95 },
  sea: { sky: [0.52, 0.38, 0.72], lamps: 1.15 },
  bowling: { sky: [0.34, 0.26, 0.78], lamps: 1.1 },
  rally: { sky: [0.12, 0.38, 0.72], lamps: 1.25 },
}
