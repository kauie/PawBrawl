const labels = { 0: 'person', 15: 'cat', 16: 'dog' }
export const size = 640
export function pixels(bytes, channels = 3, flip = false) {
  const n = size * size,
    data = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) {
    const src = (flip ? i + size - 1 - 2 * (i % size) : i) * channels
    for (let c = 0; c < 3; c++) data[c * n + i] = bytes[src + c] / 255
  }
  return data
}
const clip = (n) => Math.min(1, Math.max(0, n))
export function decode({ logits, pred_boxes }, flip = false) {
  const out = [],
    scores = logits.data,
    boxes = pred_boxes.data
  for (let i = 0; i < boxes.length / 4; i++) {
    let index = 0
    for (let j = 1; j < 80; j++)
      if (scores[i * 80 + j] > scores[i * 80 + index]) index = j
    const label = labels[index],
      score = 1 / (1 + Math.exp(-scores[i * 80 + index]))
    if (!label || !(score >= 0.16)) continue
    const [cx, cy, w, h] = boxes.subarray(4 * i, 4 * i + 4),
      x = flip ? 1 - cx : cx
    const box = [
      clip(x - w / 2),
      clip(cy - h / 2),
      clip(x + w / 2),
      clip(cy + h / 2),
    ]
    if (area(box) > 0) out.push({ label, score, box })
  }
  return out
}
const area = ([x, y, r, b]) => Math.max(0, r - x) * Math.max(0, b - y)
function overlap(a, b) {
  const i = area(
    a.map((v, j) => (j < 2 ? Math.max(v, b[j]) : Math.min(v, b[j]))),
  )
  return i / (area(a) + area(b) - i)
}
// Inspect one weak, small candidate for a category absent from the main scan.
export function focusRegion(views, width, height) {
  const raw = views.flat().sort((a, b) => b.score - a.score)
  const span = (d) => Math.max(d.box[2] - d.box[0], d.box[3] - d.box[1])
  const target = raw.find(
    (d) =>
      d.score >= 0.16 &&
      d.score < 0.5 &&
      span(d) < 0.3 &&
      !raw.some((k) => k.label === d.label && k.score >= 0.5),
  )
  if (!target || Math.min(width, height) < 96) return null
  const [x, y, r, b] = target.box
  const scale = Math.min(0.78, Math.max(0.3, span(target) * 3))
  const w = Math.round(width * scale),
    h = Math.round(height * scale)
  return {
    width: w,
    height: h,
    left: Math.max(
      0,
      Math.min(width - w, Math.round(((x + r) * width) / 2 - w / 2)),
    ),
    top: Math.max(
      0,
      Math.min(height - h, Math.round(((y + b) * height) / 2 - h / 2)),
    ),
  }
}
export function restore(box, region, width, height) {
  return box.map((v, i) =>
    i % 2
      ? (region.top + v * region.height) / height
      : (region.left + v * region.width) / width,
  )
}
export function combine(views, zoom = []) {
  const original = views.flat()
  // A weak prediction needs spatial agreement across views.
  const same = (a, b) => a.label === b.label && overlap(a.box, b.box) >= 0.45
  const confirmed = new Set()
  for (const [index, view] of views.entries()) {
    for (const d of view) {
      if (d.score >= 0.5 || d.score < 0.3) continue
      const others = [...views.filter((_, i) => i !== index).flat(), ...zoom]
      if (
        others.some(
          (k) =>
            same(d, k) &&
            k.score >= 0.3 &&
            Math.max(k.score, d.score) >= (d.label === 'person' ? 0.4 : 0.34),
        )
      )
        confirmed.add(d)
    }
  }
  for (const d of zoom) {
    if (
      d.score >= 0.5 &&
      original.some(
        (k) =>
          k.label === d.label &&
          k.score >= 0.16 &&
          overlap(d.box, k.box) >= (area(d.box) < 0.005 ? 0.2 : 0.45),
      )
    )
      confirmed.add(d)
  }
  const raw = original.filter((d) => d.score >= 0.22)
  return verdict([...new Set([...raw, ...confirmed])], confirmed)
}
export function verdict(raw, confirmed = new Set()) {
  const detections = []
  for (const d of raw.sort((a, b) => b.score - a.score)) {
    if (d.score < 0.5 && !confirmed.has(d)) continue
    if (
      !detections.some(
        (k) => overlap(d.box, k.box) > (d.label === k.label ? 0.52 : 0.85),
      )
    )
      detections.push(d)
  }
  const has = (l) => detections.some((d) => d.label === l)
  const result =
    has('cat') && has('dog')
      ? 'both'
      : has('cat')
        ? 'cat'
        : has('dog')
          ? 'dog'
          : has('person')
            ? 'person'
            : raw.length
              ? 'unsure'
              : 'none'
  return { result, detections }
}
