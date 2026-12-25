// ─── SMART SIZE CHART — EDIT ME ─────────────────────────────────────────
// Configurable women's dress size chart used by the "Find My Size" guide.
// Weight ranges are in KG, heights in CM.
//
// NOTE: replace these ranges with your actual brand size-chart measurements
// before launch. The recommendation logic reads only this file, so updating
// the numbers here updates the whole store.
//
// Range overlaps are intentional (real bodies don't fit neat bands) — when a
// weight matches multiple sizes, the size whose range center is closest wins.

export interface SizeChartEntry {
  size: string
  weightMinKg: number
  weightMaxKg: number
}

export const SIZE_CHART: SizeChartEntry[] = [
  { size: 'XS', weightMinKg: 40, weightMaxKg: 50 },
  { size: 'S', weightMinKg: 45, weightMaxKg: 60 },
  { size: 'M', weightMinKg: 55, weightMaxKg: 70 },
  { size: 'L', weightMinKg: 70, weightMaxKg: 85 },
  { size: 'XL', weightMinKg: 85, weightMaxKg: 100 },
  { size: '2XL', weightMinKg: 100, weightMaxKg: 115 },
  { size: '3XL', weightMinKg: 115, weightMaxKg: 130 },
  { size: '4XL', weightMinKg: 130, weightMaxKg: 145 },
  { size: '5XL', weightMinKg: 145, weightMaxKg: 160 },
  { size: '6XL', weightMinKg: 160, weightMaxKg: 175 },
  { size: '7XL', weightMinKg: 175, weightMaxKg: 190 },
  { size: '8XL', weightMinKg: 190, weightMaxKg: 205 },
  { size: '9XL', weightMinKg: 205, weightMaxKg: 220 },
  { size: '10XL', weightMinKg: 220, weightMaxKg: 235 },
]

// Inputs outside these bounds are rejected as unreasonable.
export const WEIGHT_RANGE_KG = { min: 30, max: 250 } as const
export const HEIGHT_RANGE_CM = { min: 120, max: 230 } as const

// Taller customers get one size up for length/drape — documented, adjustable.
export const TALL_HEIGHT_CM = 178

export type SizeRecommendation =
  | { status: 'ok'; size: string; note: string | null }
  | { status: 'out-of-range'; message: string }
  | { status: 'invalid'; message: string }

function indexOfSize(size: string): number {
  // Accept both '2XL' and 'XXL' spellings.
  const normalized = size.toUpperCase() === 'XXL' ? '2XL' : size.toUpperCase()
  return SIZE_CHART.findIndex((e) => e.size === normalized)
}

export function recommendSize(weightKg: number, heightCm: number): SizeRecommendation {
  if (
    !Number.isFinite(weightKg) ||
    weightKg < WEIGHT_RANGE_KG.min ||
    weightKg > WEIGHT_RANGE_KG.max ||
    !Number.isFinite(heightCm) ||
    heightCm < HEIGHT_RANGE_CM.min ||
    heightCm > HEIGHT_RANGE_CM.max
  ) {
    return { status: 'invalid', message: 'invalid' }
  }

  const matches = SIZE_CHART.filter(
    (e) => weightKg >= e.weightMinKg && weightKg <= e.weightMaxKg
  )

  if (matches.length === 0) {
    const smallest = SIZE_CHART[0]
    const largest = SIZE_CHART[SIZE_CHART.length - 1]
    if (weightKg < smallest.weightMinKg) {
      return {
        status: 'out-of-range',
        message: `below-chart:${smallest.size}`,
      }
    }
    return {
      status: 'out-of-range',
      message: `above-chart:${largest.size}`,
    }
  }

  // Pick the match whose range center is closest to the entered weight.
  let best = matches[0]
  let bestDistance = Infinity
  for (const entry of matches) {
    const center = (entry.weightMinKg + entry.weightMaxKg) / 2
    const distance = Math.abs(weightKg - center)
    if (distance < bestDistance) {
      best = entry
      bestDistance = distance
    }
  }

  let index = indexOfSize(best.size)
  let note: string | null = null

  // Height adjustment: very tall customers get one size up (when available).
  if (heightCm >= TALL_HEIGHT_CM && index < SIZE_CHART.length - 1) {
    index += 1
    note = 'height-upsize'
  }

  return { status: 'ok', size: SIZE_CHART[index].size, note }
}
