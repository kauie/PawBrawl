import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const s = await preview({ preview: { host: '127.0.0.1', port: 5227 } })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-fake-device-for-media-stream'],
})
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = [],
    posts = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (r.method() === 'POST') posts.push(r.url())
  })
  p.setDefaultTimeout(13000)
  const snap = async (name) => {
    if (process.argv[2])
      await p.screenshot({
        path: process.argv[2] + '/' + name + '.jpg',
        quality: 90,
        fullPage: true,
      })
  }
  await p.addInitScript(() => {
    const Native = window.AudioContext
    window.AudioContext = class extends Native {
      constructor() {
        super()
        window.audio = this
      }
      createGain() {
        const g = super.createGain()
        window.master ??= g
        return g
      }
      createDynamicsCompressor() {
        const c = super.createDynamicsCompressor()
        window.analyzer = this.createAnalyser()
        c.connect(window.analyzer)
        return c
      }
      createOscillator() {
        window.notes = (window.notes || 0) + 1
        return super.createOscillator()
      }
    }
    window.calls = 0
    const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = async (opts) => {
      window.calls++
      if (!window.allowCamera)
        throw new DOMException('Denied', 'NotAllowedError')
      window.stream = await get(opts)
      return window.stream
    }
  })
  await p.goto(s.resolvedUrls.local[0])
  const state = (id) => p.getAttribute('#' + id, 'aria-pressed')
  assert.equal(await state('sound'), 'true')
  assert.equal(await state('motion'), 'true')
  assert.equal(await p.evaluate(() => window.calls), 0)
  await p.click('#demo')
  await p.waitForFunction(
    () => window.notes > 3 && window.audio.state === 'running',
  )
  await p.waitForFunction(() => {
    const samples = new Float32Array(window.analyzer.fftSize)
    window.analyzer.getFloatTimeDomainData(samples)
    return samples.some((v) => Math.abs(v) > 0.001)
  })
  await p.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await p.waitForFunction(() => window.audio.state === 'suspended')
  await p.evaluate(() => {
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await p.waitForFunction(() => window.audio.state === 'running')
  await p.click('#demo')
  await p.click('#privacyLink')
  assert(await p.isVisible('#policy'))
  await p.waitForTimeout(300)
  await snap('privacy')
  await p.keyboard.press('ArrowRight')
  assert(await p.isVisible('#settings'))
  await p.focus('#level')
  await p.keyboard.press('ArrowRight')
  await p.waitForFunction(
    () => Math.abs(window.master.gain.value - 0.56) < 0.001,
  )
  await p.uncheck('#effects')
  await p.waitForFunction(() => window.master.gain.value < 0.001)
  await p.uncheck('#animations')
  await p.check('[value=server]')
  await p.click('#done')
  await p.reload()
  assert.equal(await state('motion'), 'false')
  assert.equal(await state('sound'), 'false')
  await p.click('#mode')
  assert.equal(await p.inputValue('#level'), '56')
  assert(await p.isChecked('[value=device]'))
  await snap('settings')
  await p.click('#defaults')
  await p.click('#done')
  assert.equal(await state('motion'), 'true')
  assert.equal(await state('sound'), 'true')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.waitForSelector('body.still')
  await p.click('#camera')
  await p.waitForFunction(() =>
    document.querySelector('#camNote').textContent.includes('access is off'),
  )
  await p.click('#cancelCam')
  await p.context().grantPermissions(['camera'])
  await p.evaluate(() => (window.allowCamera = true))
  await p.click('#camera')
  await p.waitForSelector('#snap:enabled')
  await p.click('#snap')
  await p.waitForSelector('#scan:visible')
  assert(
    await p.evaluate(() =>
      window.stream.getTracks().every((t) => t.readyState === 'ended'),
    ),
  )
  await p.click('#reset')
  await p.evaluate(() => {
    window.readings = []
    const el = document.querySelector('#download')
    new MutationObserver(() =>
      window.readings.push([el.value, el.max]),
    ).observe(el, { attributes: true })
  })
  await p.getByText('Both', { exact: true }).click()
  await p.waitForSelector('#save:visible', { timeout: 90000 })
  console.log(await p.evaluate(() => window.readings.slice(-3)))
  assert(
    await p.evaluate(() =>
      window.readings.some(([v, m]) => v > 0 && v === m && m > 1000000),
    ),
  )
  assert.equal(await p.innerText('#score-both'), '1')
  await p.click('#replay')
  assert.equal(await p.innerText('#score-both'), '1')
  assert.equal(await p.isChecked('#withPhoto'), false)
  for (const [name, height] of [
    ['card', 690],
    ['photo', 1200],
  ]) {
    if (name === 'photo') await p.check('#withPhoto')
    const promise = p.waitForEvent('download')
    await p.click('#save')
    const file = await promise
    if (process.argv[2])
      await file.saveAs(process.argv[2] + '/' + name + '.png')
    const bytes = await readFile(await file.path())
    assert.equal(bytes.readUInt32BE(20), height)
  }
  const labels = await p
    .locator('.boxLabel')
    .evaluateAll((nodes) =>
      nodes.map((n) => n.getBoundingClientRect().toJSON()),
    )
  assert.equal(labels.length, 2)
  assert(
    labels[0].bottom <= labels[1].top ||
      labels[0].right <= labels[1].left ||
      labels[1].right <= labels[0].left ||
      labels[1].bottom <= labels[0].top,
  )
  await snap('mobile-hug')
  await p.click('#clearScore')
  assert.equal(await p.innerText('#score-both'), '0')
  await p.click('#reset')
  assert.equal(await p.isChecked('#withPhoto'), false)
  assert.deepEqual(posts, [])
  assert.deepEqual(errors, [])
  console.log(
    'Audio, preferences, reduced motion, tabs, simulated camera, progress, downloads, scoreboard and privacy passed.',
  )
} finally {
  await browser.close()
  s.httpServer.closeAllConnections()
  s.httpServer.close()
}
