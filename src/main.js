import '@fontsource-variable/anybody/wdth.css'
import '@fontsource-variable/spline-sans/index.css'
import './styles.css'
import './outcomes.css'
import './experience.css'
import { controls, camera, score, saveCard } from './controls.js'
import { fight, finish, stop } from './fight.js'
const $ = (id) => document.getElementById(id)
const icons = {
  camera: 'M3 7H7L9 4H15L17 7H21V20H3ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13',
  reset: 'M4 11a8 8 0 1 1 2 7M4 5v6h6',
  download: 'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17h.01',
  upload: 'M12 16V3m-5 5 5-5 5 5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
  lock: 'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 15v2',
  settings: 'M2 7h6m4 0h10M2 17h10m4 0h6M8 5h4v4H8ZM12 15h4v4h-4Z',
  pause: 'M9 6v12M15 6v12',
  play: 'M7 4v16l12-8Z',
  mute: 'M3 9h4l5-5v16l-5-5H3ZM16 10l5 5m0-5-5 5',
  volume: 'M3 9h4l5-5v16l-5-5H3ZM16 9q3 3 0 6M19 5q6 7 0 14',
}
function icon(node, key) {
  node.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' +
    (key === 'pause' ? 4 : 2) +
    '" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    icons[key] +
    '"/></svg>'
}
document.querySelectorAll('[data-icon]').forEach((n) => icon(n, n.dataset.icon))
let server = false,
  job,
  worker,
  result
const localAPI = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
if (!localAPI) {
  $('modeOptions').hidden = true
  $('serverNotice').hidden = true
}
$('modeOptions').onchange = (e) => {
  server = localAPI && e.target.value === 'server'
  $('privacy').textContent = server
    ? 'Local server · Sends photo to API'
    : 'On device · Photos stay private'
}
function toggle(id, on, yes, no) {
  $(id).setAttribute('aria-pressed', String(on))
  icon($(id), on ? yes : no)
}
function motion(on) {
  document.body.classList.toggle('still', !on)
  toggle('motion', on, 'pause', 'play')
  if (!on) endDemo()
  if (result) finish(result, false, true)
  else if (job) fight(true)
}
let demoTimer
function endDemo() {
  clearTimeout(demoTimer)
  if (!job && !result) stop()
  $('demo').ariaPressed = 'false'
}
$('demo').onclick = () => {
  if ($('demo').ariaPressed === 'true') {
    endDemo()
    return
  }
  if (document.body.classList.contains('still')) {
    $('mode').click()
    $('animations').focus()
    return
  }
  $('demo').ariaPressed = 'true'
  fight()
  demoTimer = setTimeout(endDemo, 4500)
}
controls(toggle, motion)
camera(run)
$('save').onclick = saveCard
$('replay').onclick = () => finish(result, true)
$('choose').onclick = () => $('file').click()
$('file').onchange = (e) => {
  const f = e.target.files[0]
  e.target.value = ''
  if (f) run(f)
}
for (const [name, path] of Object.entries({
  Cat: 'cat.jpg',
  Dog: 'dog.jpg',
  Both: 'both.jpg',
  Human: 'person.png',
  Other: 'toaster.jpg',
})) {
  const btn = document.createElement('button'),
    img = new Image()
  img.alt = ''
  img.src = './samples/' + path
  btn.append(img, name)
  btn.onclick = () => run(img.src)
  $('samples').append(btn)
}
for (const type of ['dragover', 'dragleave', 'drop'])
  document.addEventListener(type, (e) => {
    e.preventDefault()
    $('drop').classList.toggle('over', type === 'dragover')
    if (
      type === 'drop' &&
      !document.querySelector('dialog[open]') &&
      e.dataTransfer.files.length
    )
      run(e.dataTransfer.files[0])
  })
function reset() {
  endDemo()
  $('demo').hidden = false
  job?.abort()
  job = null
  result = null
  stop()
  URL.revokeObjectURL($('preview').src)
  $('preview').removeAttribute('src')
  $('start').hidden = false
  $('scan').hidden = true
  $('samples').hidden = false
  $('boxes').replaceChildren()
  $('stats').replaceChildren()
  $('error').textContent = ''
  $('progress').hidden = true
  $('exportCard').hidden = true
  $('withPhoto').checked = false
  $('replay').hidden = true
  $('reset').textContent = 'Cancel'
}
$('reset').onclick = () => {
  reset()
  $('choose').focus()
}
function local(image, signal) {
  return new Promise((resolve, reject) => {
    worker ??= new Worker(new URL('./inference.js', import.meta.url), {
      type: 'module',
    })
    const discard = () => {
      worker?.terminate()
      worker = null
      reject(Error('Could not load the detector. Try again.'))
    }
    signal.addEventListener('abort', discard, { once: true })
    worker.onerror = discard
    worker.onmessage = ({ data }) => {
      if (data.progress) {
        const { received, total } = data.progress
        $('progress').hidden = false
        $('bytes').textContent =
          (received / 1e6).toFixed(1) +
          ' MB' +
          (total ? ' of ' + (total / 1e6).toFixed(1) + ' MB' : '')
        if (total) {
          $('download').max = total
          $('download').value = received
        } else $('download').removeAttribute('value')
        return
      }
      $('progress').hidden = true
      if (typeof data === 'string') {
        $('headline').textContent = data + '…'
        return
      }
      signal.removeEventListener('abort', discard)
      if (data.error) discard()
      else resolve(data)
    }
    worker.postMessage(
      { image, url: new URL('./models/detector.onnx', document.baseURI).href },
      [image],
    )
  })
}
async function backend(blob, signal) {
  const res = await fetch('/api/detect', { method: 'POST', body: blob, signal })
  if (!res.headers.get('content-type')?.includes('application/json'))
    throw Error(
      'Local server unavailable. Switch to on-device mode or start the API.',
    )
  const data = await res.json()
  if (!res.ok) throw Error(data.error)
  return data
}
async function run(file) {
  reset()
  const useApi = server
  $('demo').hidden = true
  job = new AbortController()
  const { signal } = job
  $('start').hidden = true
  $('samples').hidden = true
  $('scan').hidden = false
  $('headline').setAttribute('aria-live', 'polite')
  $('engine').textContent = useApi
    ? 'Local server · Detail scan'
    : 'On-device scan'
  $('headline').textContent = 'Preparing photo…'
  $('note').textContent = useApi
    ? 'Checking your photo on the server.'
    : 'The first scan loads the model. Your photo stays here.'
  try {
    const blob =
      typeof file === 'string'
        ? await (await fetch(file, { signal })).blob()
        : file
    signal.throwIfAborted()
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(blob.type) ||
      blob.size > 12 * 1024 * 1024
    )
      throw Error('Choose a JPG, PNG or WebP up to 12 MB.')
    $('preview').src = URL.createObjectURL(blob)
    await $('preview').decode()
    signal.throwIfAborted()
    if ($('preview').naturalWidth * $('preview').naturalHeight > 40000000)
      throw Error('Choose a photo under 40 megapixels.')
    fight()
    $('headline').textContent = 'Reading photo…'
    $('reset').focus({ preventScroll: true })
    const image = useApi ? null : await createImageBitmap(blob)
    if (signal.aborted) {
      image?.close()
      return
    }
    const data = await (useApi ? backend(blob, signal) : local(image, signal))
    signal.throwIfAborted()
    job = null
    result = data.result
    score(result)
    $('exportCard').hidden = false
    finish(result)
    show(data)
  } catch (e) {
    if (signal.aborted) return
    reset()
    $('error').textContent =
      e.name === 'EncodingError'
        ? 'Could not read that photo. Choose another.'
        : e.message
    $('choose').focus()
  }
}
const colors = { cat: '#ffcb42', dog: '#69d6ff', person: '#d4b4ff' }
const names = { cat: 'Cat', dog: 'Dog', person: 'Human' }
function show({ result, detections }) {
  $('headline').textContent = {
    cat: 'Cat wins!',
    dog: 'Dog wins!',
    both: 'Cat and dog!',
    person: 'Human detected',
    none: 'No match',
    unsure: 'Too close to call',
  }[result]
  $('note').textContent =
    {
      none: 'No cat, dog or person detected.',
      unsure: 'Try a closer, brighter photo.',
      person: 'No cat or dog detected.',
    }[result] ||
    (detections.some((d) => d.score < 0.5)
      ? 'A low-scoring subject appeared in multiple views. Check the box or try a closer photo.'
      : 'Model scores can be wrong, especially for small or hidden subjects.')
  const count = {}
  for (const {
    label,
    score,
    box: [x, y, r, b],
  } of detections) {
    const name = names[label] + ' ' + (count[label] = (count[label] || 0) + 1)
    const tag = document.createElement('b'),
      rect = document.createElement('div'),
      caption = document.createElement('span')
    tag.textContent = name + ' · ' + Math.round(score * 100) + '%'
    tag.style.setProperty('--tint', colors[label])
    $('stats').append(tag)
    rect.className = 'box'
    rect.style.setProperty('--tint', colors[label])
    Object.assign(rect.style, {
      left: x * 100 + '%',
      top: y * 100 + '%',
      width: (r - x) * 100 + '%',
      height: (b - y) * 100 + '%',
    })
    caption.textContent = name
    caption.style.whiteSpace = 'nowrap'
    caption.className = 'boxLabel'
    $('boxes').append(rect, caption)
  }
  arrangeLabels()
  $('headline').focus({ preventScroll: true })
  $('reset').textContent = 'New round'
  $('replay').hidden = !['cat', 'dog', 'both', 'person'].includes(result)
}

// Keep the badges above all outlines, moving only the text if boxes intersect.
function arrangeLabels() {
  const frame = $('boxes'),
    placed = []
  if (!frame.offsetWidth) return
  for (const rect of frame.querySelectorAll('.box')) {
    const tag = rect.nextElementSibling
    tag.style.background = rect.style.getPropertyValue('--tint')
    const w = tag.offsetWidth,
      h = tag.offsetHeight
    const left = rect.offsetLeft,
      top = rect.offsetTop
    const right = left + rect.offsetWidth - w,
      bottom = top + rect.offsetHeight - h
    const locations = [
      [left, top],
      [right, top],
      [left, bottom],
      [right, bottom],
    ].map(([x, y]) => [
      Math.max(0, Math.min(frame.offsetWidth - w, x)),
      Math.max(0, Math.min(frame.offsetHeight - h, y)),
    ])
    const choice = locations.find(([x, y]) =>
      placed.every(
        ([l, t, r, b]) => x >= r || y >= b || x + w <= l || y + h <= t,
      ),
    )
    tag.style.visibility = choice ? 'visible' : 'hidden'
    if (!choice) continue
    const [x, y] = choice
    tag.style.left = x + 'px'
    tag.style.top = y + 'px'
    placed.push([x, y, x + w, y + h])
  }
}
new ResizeObserver(arrangeLabels).observe($('boxes'))
