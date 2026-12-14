import { writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const url =
  'https://huggingface.co/onnx-community/rtdetr_r50vd_coco_o365/resolve/c24553bcd0d5974f3beda1f62f22030033a533ec/onnx/model.onnx'
const r = await fetch(url)
if (!r.ok) throw Error('Model download failed: ' + r.status)
const bytes = Buffer.from(await r.arrayBuffer())
if (
  createHash('sha256').update(bytes).digest('hex') !==
  '505f5560d880430212f1730b21084103bedb41d9ea1347d516b8cfa09cf4a9e2'
)
  throw Error('Unexpected model checksum')
await writeFile(new URL('./r50.onnx', import.meta.url), bytes, { flag: 'wx' })
