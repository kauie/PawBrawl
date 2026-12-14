import test from 'node:test'
import assert from 'node:assert/strict'
import { decode, verdict, combine, focusRegion, restore } from './detect.js'
const cat = { label: 'cat', box: [0.2, 0.2, 0.5, 0.5], score: 0.81 }
const dog = { label: 'dog', box: [0.45, 0.35, 0.9, 0.9], score: 0.75 }
const person = { label: 'person', box: [0, 0, 0.7, 1], score: 0.9 }
test('Preserve separate animals, mixed labels and people', () => {
  const all = verdict([cat, dog, person, { ...cat, box: [0, 0.5, 0.1, 0.9] }])
  assert.equal(all.result, 'both')
  assert.equal(all.detections.length, 4)
  assert.equal(verdict([person]).result, 'person')
  assert.equal(verdict([dog, person]).detections.length, 2)
})
test('Suppress duplicates from repeated scans', () => {
  assert.deepEqual(verdict([{ ...cat, score: 0.6 }, cat]).detections, [cat])
})
test('No forced pet verdict on empty or uncertain input', () => {
  assert.equal(verdict([]).result, 'none')
  assert.equal(verdict([{ ...cat, score: 0.4 }]).result, 'unsure')
})
test('Map mirrored coordinates back and clip to photo', () => {
  const logits = { data: new Float32Array(80).fill(-8) },
    pred_boxes = { data: new Float32Array([0.25, 0.5, 1, 1]) }
  logits.data[15] = 5
  assert.deepEqual(decode({ logits, pred_boxes }, true)[0].box, [0.25, 0, 1, 1])
  logits.data[17] = 6
  assert.deepEqual(decode({ logits, pred_boxes }), [])
})

test('Mirror agreement can recover a second pet but a duplicate in one pass cannot', () => {
  const weak = { ...dog, score: 0.37 }
  assert.equal(combine([[cat, weak, weak], []]).result, 'cat')
  assert.equal(
    combine([[cat, weak], [{ ...weak, score: 0.32 }]]).result,
    'both',
  )
  assert.equal(
    combine([[cat, weak], [{ ...weak, box: [0, 0, 0.1, 0.1] }]]).result,
    'cat',
  )
})
test('Zoom stays within the original photo and requires corroboration', () => {
  const tiny = { label: 'person', score: 0.18, box: [0.96, 0.95, 1, 1] }
  const region = focusRegion([[tiny], []], 1000, 500)
  assert.deepEqual(region, { left: 700, top: 350, width: 300, height: 150 })
  assert.deepEqual(restore([0, 0, 1, 1], region, 1000, 500), [0.7, 0.7, 1, 1])
  assert.equal(combine([[tiny], []], [dog]).result, 'none')
  assert.equal(
    combine([[tiny], []], [{ ...tiny, score: 0.57 }]).result,
    'person',
  )
  assert.equal(focusRegion([[cat], [dog]], 800, 800), null)
})
test('Pets decide the round when people appear alongside them', () => {
  assert.equal(verdict([cat, dog, person]).result, 'both')
  assert.equal(verdict([cat, person]).result, 'cat')
  assert.equal(verdict([dog, person]).result, 'dog')
})
