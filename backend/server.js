import http from 'node:http'
import { fileURLToPath } from 'node:url'
import * as ort from 'onnxruntime-node'
import sharp from 'sharp'
import {
  pixels,
  decode,
  combine,
  focusRegion,
  restore,
  size,
} from '../src/detect.js'

const model = await ort.InferenceSession.create(
  fileURLToPath(new URL('./r50.onnx', import.meta.url)),
  { intraOpNumThreads: 4 },
)
const max = 12 * 1024 * 1024
let busy = false
http
  .createServer(async (req, res) => {
    const send = (code, data) => {
      res.writeHead(code, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      })
      res.end(JSON.stringify(data))
    }
    if (req.method === 'GET' && req.url === '/api/health')
      return send(200, { ready: true, model: 'RT-DETR R50' })
    if (req.method !== 'POST' || req.url !== '/api/detect')
      return send(404, { error: 'Unknown endpoint' })
    if (
      !['image/png', 'image/webp', 'image/jpeg'].includes(
        req.headers['content-type'],
      )
    )
      return send(415, { error: 'Use JPEG, PNG or WebP' })
    if (busy) return send(503, { error: 'Scanner busy. Try again.' })
    busy = true
    try {
      let length = 0
      const chunks = []
      for await (const chunk of req) {
        length += chunk.length
        if (length > max) return send(413, { error: 'File exceeds 12 MB' })
        chunks.push(chunk)
      }
      const img = sharp(Buffer.concat(chunks), { limitInputPixels: 40000000 })
      const meta = await img.metadata()
      if (!['jpeg', 'webp', 'png'].includes(meta.format) || meta.pages > 1)
        return send(415, { error: 'Unsupported image' })
      const data = await img
        .clone()
        .rotate()
        .flatten({ background: '#fff' })
        .resize(size, size, { fit: 'fill' })
        .toColourspace('srgb')
        .raw()
        .toBuffer()
      const all = []
      for (const flip of [false, true]) {
        const pixel_values = new ort.Tensor('float32', pixels(data, 3, flip), [
          1,
          3,
          size,
          size,
        ])
        const output = await model.run({ pixel_values }).catch(() => null)
        if (!output) return send(500, { error: 'Scan failed' })
        all.push(decode(output, flip))
      }
      const swapped = meta.orientation >= 5 && meta.orientation <= 8
      const width = swapped ? meta.height : meta.width,
        height = swapped ? meta.width : meta.height
      const region = focusRegion(all, width, height)
      const zoom = []
      if (region) {
        const crop = await img
          .autoOrient()
          .extract(region)
          .flatten({ background: '#fff' })
          .resize(size, size, { fit: 'fill' })
          .toColourspace('srgb')
          .raw()
          .toBuffer()
        const pixel_values = new ort.Tensor('float32', pixels(crop), [
          1,
          3,
          size,
          size,
        ])
        const output = await model.run({ pixel_values }).catch(() => null)
        if (!output) return send(500, { error: 'Detail scan failed' })
        for (const d of decode(output))
          zoom.push({ ...d, box: restore(d.box, region, width, height) })
      }
      send(200, combine(all, zoom))
    } catch {
      send(400, { error: 'Invalid image or over 40 megapixels' })
    } finally {
      busy = false
    }
  })
  .listen(Number(process.env.ARENA_PORT || 8787), '127.0.0.1', () =>
    console.log('Arena API ready on loopback'),
  )
