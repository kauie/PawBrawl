// Pass a directory of COCO val2017 labels (YOLO format). Only public validation images are requested.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
const skip = process.argv.includes('--fresh') ? 8 : 0
const cache = process.env.COCO_IMAGES
const folder = process.argv[2],
  groups = {},
  cases = []
for (const f of readdirSync(folder)
  .sort()
  .filter((f) => /^\d+\.txt$/.test(f))) {
  const labels = [
    ...new Set(
      readFileSync(join(folder, f), 'utf8')
        .trim()
        .split('\n')
        .map(
          (line) => ({ 0: 'person', 15: 'cat', 16: 'dog' })[line.split(' ')[0]],
        )
        .filter(Boolean),
    ),
  ].sort()
  const group = labels.join('+') || 'none'
  groups[group] = (groups[group] || 0) + 1
  if (groups[group] <= skip || groups[group] > skip + 8) continue
  cases.push({ id: f.slice(0, -4), labels })
}
console.log('Selected', cases.length)
const stats = {},
  counts = {}
let ok = 0,
  processed = 0
for (const { id, labels } of cases) {
  const photo = cache
    ? new Response(readFileSync(join(cache, id + '.jpg')))
    : await fetch(
        'https://s3.amazonaws.com/images.cocodataset.org/val2017/' +
          id +
          '.jpg',
        { signal: AbortSignal.timeout(10000) },
      )
  if (!photo.ok) {
    console.log(id, photo.status)
    continue
  }
  const response = await fetch('http://127.0.0.1:8787/api/detect', {
    method: 'POST',
    headers: { 'Content-Type': 'image/jpeg' },
    body: await photo.arrayBuffer(),
  })
  if (!response.ok) throw Error(await response.text())
  const { detections, result } = await response.json()
  const predicted = [...new Set(detections.map((d) => d.label))].sort()
  processed++
  const key = labels.join('+') || 'none'
  counts[key] ??= [0, 0]
  counts[key][1]++
  if (labels.join() === predicted.join() && result !== 'unsure') {
    ok++
    counts[key][0]++
  } else console.log(id, labels, predicted, result)
  for (const label of ['cat', 'dog', 'person']) {
    stats[label] ??= { tp: 0, fp: 0, fn: 0 }
    if (predicted.includes(label))
      stats[label][labels.includes(label) ? 'tp' : 'fp']++
    else if (labels.includes(label)) stats[label].fn++
  }
}
console.log({ processed, ok, stats, counts })
