import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const s = await preview({ preview: { host: '127.0.0.1', port: 5218 } })
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 940 } })
  const errors = []
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 240))
  })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url())
  })
  let uploads = 0
  p.on('request', (r) => {
    if (r.method() === 'POST') uploads++
  })
  await p.goto(s.resolvedUrls.local[0])
  await p.evaluate(() => document.fonts.ready)
  const snap = async (name) => {
    if (process.argv[2])
      await p.screenshot({
        path: process.argv[2] + '/' + name + '.jpg',
        quality: 92,
        fullPage: true,
      })
  }
  await p.waitForTimeout(400)
  assert.equal(await p.title(), 'PawBrawl | Cat vs Dog AI Photo Arena')
  assert.equal((await p.textContent('h1')).trim(), 'PawBrawl')
  assert.equal(await p.locator('#arena .signature').count(), 0)
  assert.equal(
    await p.getAttribute('#credit', 'href'),
    'https://github.com/kauie',
  )
  await snap('desktop')
  for (const w of [320, 390, 768, 1024, 1440]) {
    await p.setViewportSize({ width: w, height: w < 700 ? 844 : 920 })
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    if (w === 390) await snap('phone')
  }
  await p.click('#demo')
  assert.equal(await p.getAttribute('#demo', 'aria-pressed'), 'true')
  await p.click('#demo')
  assert.equal(await p.getAttribute('#demo', 'aria-pressed'), 'false')
  await p.click('#info')
  await p.click('#done')
  await p.setInputFiles('#file', {
    name: 'bad.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('not a jpeg'),
  })
  await p.waitForSelector('#error:not(:empty)')
  await p.getByText('Cat', { exact: true }).click()
  await p.click('#reset')
  for (const [sample, headline, count] of [
    ['Both', 'Cat and dog!', 2],
    ['Cat', 'Cat wins!', 1],
    ['Dog', 'Dog wins!', 1],
    ['Human', 'Human detected', 1],
    ['Other', 'No match', 0],
  ]) {
    const start = Date.now()
    await p.getByText(sample, { exact: true }).click()
    if (sample === 'Both') {
      await p.waitForTimeout(315)
      await snap('punch')
    }
    await p.waitForFunction(
      () =>
        document.querySelector('#reset').innerText === 'New round' ||
        document.querySelector('#error').innerText,
      null,
      { timeout: 90000 },
    )
    assert.equal(await p.locator('#error').innerText(), '')
    assert.equal(await p.locator('#headline').innerText(), headline)
    assert.equal(await p.locator('.box').count(), count)
    console.log(
      sample,
      Date.now() - start,
      await p.locator('#stats').innerText(),
    )
    await p.waitForSelector('#call:not([hidden])')
    await p.waitForTimeout(720)
    const expected = {
      Cat: 'cat',
      Dog: 'dog',
      Both: 'both',
      Human: 'person',
      Other: 'none',
    }[sample]
    assert.equal(await p.getAttribute('#arena', 'data-outcome'), expected)
    assert.equal(
      await p.locator('.dizzy:visible').count(),
      sample === 'Human' ? 2 : ['Dog', 'Cat'].includes(sample) ? 1 : 0,
    )
    assert.equal(await p.locator('#embrace').isVisible(), sample === 'Both')
    await snap(expected + '-end')
    if (sample !== 'Other') {
      await p.click('#replay')
      await p.waitForTimeout(520)
      await p.click('#motion')
      assert.equal(await p.getAttribute('#arena', 'data-outcome'), expected)
      await p.click('#motion')
    }
    await p.click('#reset')
    assert.equal(await p.getAttribute('#arena', 'data-outcome'), null)
  }
  assert.equal(uploads, 0)
  assert.deepEqual(errors, [])
  if (process.env.TEST_API) {
    await p.click('#mode')
    await p.check('[value=server]')
    await p.click('#done')
    await p.setInputFiles('#file', 'public/samples/both.jpg')
    await p.waitForSelector('#stats b')
    assert.equal(await p.locator('.box').count(), 2)
    assert.equal(uploads, 1)
  }
  console.log('Browser checks passed')
} finally {
  await b.close()
  s.httpServer.closeAllConnections()
  s.httpServer.close()
}
