import { statSync } from 'node:fs'
import { defineConfig } from 'vite'
const headers = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
}
export default defineConfig({
  base: './',
  define: {
    __MODEL_BYTES__: JSON.stringify(
      statSync(new URL('./public/models/detector.onnx', import.meta.url)).size,
    ),
  },
  preview: { headers },
  server: { headers, proxy: { '/api': 'http://127.0.0.1:8787' } },
  build: { target: 'es2022' },
  worker: { format: 'es' },
})
