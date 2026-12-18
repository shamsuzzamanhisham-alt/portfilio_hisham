// Keep the extra projects on the outer rings, where there is more room.
export function groupRings(items) {
  if (!items.length) return []
  const count = Math.ceil(items.length / 8)
  const size = Math.floor(items.length / count)
  const small = count - (items.length % count)
  let start = 0
  return Array.from({length: count}, (_, i) => {
    const end = start + size + Number(i >= small)
    const ring = items.slice(start, end)
    start = end
    return ring
  })
}

// Measurements in card widths. Allow diagonal clearance as the cards turn.
export function geometry(rings) {
  const inner = rings[0].length <= 6 ? 1.47 : 1.9
  const spacing = 1.44
  const diameter = 2 * (inner + (rings.length - 1) * spacing + .57)
  return {card: 100 / diameter, radii: rings.map((_, i) => (inner + i * spacing) / diameter * 100)}
}
