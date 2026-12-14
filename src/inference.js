// Keep the runtime in a separate worker chunk so its child threads do not load this message handler.
import {
  decode,
  combine,
  pixels,
  size,
  focusRegion,
  restore,
} from './detect.js'
async function download(url) {
  const response = await fetch(url)
  if (!response.ok) throw Error('Detector unavailable')
  if (!response.body) return new Uint8Array(await response.arrayBuffer())
  // Streamed bytes are already decompressed, even when the header shows compressed length.
  const total = __MODEL_BYTES__
  const reader = response.body.getReader()
  const bytes = new Uint8Array(total)
  let received = 0,
    last = -100
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    bytes.set(value, received)
    received += value.length
    if (performance.now() - last >= 75 || received === total) {
      self.postMessage({ progress: { received, total } })
      last = performance.now()
    }
  }
  if (received !== total) throw Error('Incomplete model')
  return bytes
}
let model
self.onmessage = async ({ data: { image, url } }) => {
  try {
    const ort = await import('onnxruntime-web/wasm')
    ort.env.wasm.numThreads = self.crossOriginIsolated
      ? Math.min(4, navigator.hardwareConcurrency || 1)
      : 1
    if (!model) {
      self.postMessage('Loading detector')
      const bytes = await download(url)
      self.postMessage('Preparing detector')
      model = await ort.InferenceSession.create(bytes, {
        graphOptimizationLevel: 'basic',
      })
    }
    self.postMessage('Reading photo')
    const ctx = new OffscreenCanvas(size, size).getContext('2d', {
      alpha: false,
    })
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, size, size)
    ctx.drawImage(image, 0, 0, size, size)
    async function scan(flip = false) {
      const data = pixels(ctx.getImageData(0, 0, size, size).data, 4, flip)
      const output = await model.run({
        pixel_values: new ort.Tensor('float32', data, [1, 3, size, size]),
      })
      return decode(output, flip)
    }
    const views = [await scan()]
    self.postMessage('Checking a mirrored view')
    views.push(await scan(true))
    const region = focusRegion(views, image.width, image.height)
    const zoom = []
    if (region) {
      self.postMessage('Checking small details')
      ctx.fillRect(0, 0, size, size)
      ctx.drawImage(
        image,
        region.left,
        region.top,
        region.width,
        region.height,
        0,
        0,
        size,
        size,
      )
      for (const d of await scan())
        zoom.push({
          ...d,
          box: restore(d.box, region, image.width, image.height),
        })
    }
    self.postMessage(combine(views, zoom))
  } catch (e) {
    console.error(e)
    self.postMessage({
      error: 'Device scan failed. Reload or try the local server.',
    })
  } finally {
    image.close()
  }
}
