import { mix, unlock, cue } from './audio.js'
const $ = (id) => document.getElementById(id)
const storageKey = 'arena:preferences'
const media = matchMedia('(prefers-reduced-motion: reduce)')
const defaults = { sound: true, volume: 55, motion: null }
let prefs = { ...defaults }
try {
  const saved = JSON.parse(localStorage.getItem(storageKey))
  if (typeof saved?.sound === 'boolean') prefs.sound = saved.sound
  if (typeof saved?.motion === 'boolean') prefs.motion = saved.motion
  if (
    Number.isInteger(saved?.volume) &&
    saved.volume >= 0 &&
    saved.volume <= 100
  )
    prefs.volume = saved.volume
} catch {
  /* Private browsing may block storage. */
}
export function controls(toggle, motion) {
  const dialog = $('guide')
  const tabs = [...dialog.querySelectorAll('[role=tab]')]
  function select(tab) {
    for (const t of tabs) {
      t.tabIndex = t === tab ? 0 : -1
      t.setAttribute('aria-selected', String(t === tab))
      $(t.getAttribute('aria-controls')).hidden = t !== tab
    }
    dialog.scrollTop = 0
    tab.focus()
  }
  function open(tab) {
    dialog.showModal()
    select($(tab))
  }
  for (const [i, t] of tabs.entries()) {
    t.onclick = () => select(t)
    t.onkeydown = (e) => {
      const target = {
        ArrowLeft: (i + 2) % 3,
        ArrowRight: (i + 1) % 3,
        Home: 0,
        End: 2,
      }[e.key]
      if (target !== undefined) {
        e.preventDefault()
        select(tabs[target])
      }
    }
  }
  $('info').onclick = () => open('howTab')
  $('privacyLink').onclick = () => open('privacyTab')
  $('mode').onclick = () => open('settingsTab')
  $('close').onclick = $('done').onclick = () => dialog.close()
  let previousMotion
  function render() {
    const animate = prefs.motion ?? !media.matches
    $('effects').checked = prefs.sound
    $('animations').checked = animate
    $('level').value = prefs.volume
    $('volumeValue').value = prefs.volume + '%'
    mix(prefs.sound, prefs.volume / 100)
    toggle('sound', prefs.sound && prefs.volume > 0, 'volume', 'mute')
    if (previousMotion !== animate) motion(animate)
    previousMotion = animate
  }
  function update(changes) {
    Object.assign(prefs, changes)
    render()
    try {
      localStorage.setItem(storageKey, JSON.stringify(prefs))
    } catch {}
  }
  function setSound(on) {
    update({ sound: on, volume: on && !prefs.volume ? 55 : prefs.volume })
    if (on) {
      unlock()
      cue('bell')
    }
  }
  $('effects').onchange = (e) => setSound(e.target.checked)
  $('sound').onclick = () => setSound(!prefs.sound || !prefs.volume)
  $('level').oninput = (e) =>
    update({
      volume: e.target.valueAsNumber,
      sound: e.target.valueAsNumber > 0,
    })
  $('level').onchange = () => {
    unlock()
    cue('bell')
  }
  $('motion').onclick = () => update({ motion: !$('animations').checked })
  $('animations').onchange = (e) => update({ motion: e.target.checked })
  $('defaults').onclick = () => {
    prefs = { ...defaults }
    try {
      localStorage.removeItem(storageKey)
    } catch {}
    $('modeOptions').querySelector('[value=device]').click()
    render()
  }
  media.addEventListener('change', () => {
    if (prefs.motion === null) render()
  })
  render()
}
export function camera(run) {
  const dialog = $('cameraDialog'),
    video = $('video'),
    note = $('camNote')
  let request = 0
  const stop = (stream) => stream?.getTracks().forEach((t) => t.stop())
  function release() {
    request++
    stop(video.srcObject)
    video.srcObject = null
    $('snap').disabled = true
  }
  dialog.onclose = release
  $('cancelCam').onclick = () => dialog.close()
  addEventListener('pagehide', release)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && dialog.open) dialog.close()
  })
  $('camera').onclick = async () => {
    const token = ++request
    dialog.showModal()
    note.textContent = 'Waiting for camera access…'
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Error()
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      if (token !== request || !dialog.open) {
        stop(stream)
        return
      }
      video.srcObject = stream
      await video.play()
      if (token !== request || !dialog.open) return
      note.textContent = $('modeOptions').querySelector('[value=server]')
        .checked
        ? 'Taking a photo sends it to the server.'
        : 'Your photo will be scanned on this device.'
      $('snap').disabled = false
    } catch (e) {
      if (token !== request) return
      release()
      note.textContent =
        e.name === 'NotAllowedError'
          ? 'Camera access is off. Allow it in your browser or choose a saved photo.'
          : 'Camera unavailable. Try choosing a saved photo.'
    }
  }
  $('snap').onclick = () => {
    if (!video.videoWidth || !video.videoHeight) return
    const canvas = document.createElement('canvas')
    const scale = Math.min(
      1,
      2560 / Math.max(video.videoWidth, video.videoHeight),
    )
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
    release()
    const token = request
    canvas.toBlob(
      (blob) => {
        if (!dialog.open || token !== request) return
        if (!blob) {
          note.textContent =
            'Could not capture this frame. Please reopen the camera.'
          return
        }
        dialog.close()
        run(blob)
      },
      'image/jpeg',
      0.93,
    )
  }
}
export function score(result) {
  const counter = $('score-' + result)
  if (counter) counter.textContent = Number(counter.textContent) + 1
}
$('clearScore').onclick = () =>
  document.querySelectorAll('.tally b').forEach((b) => (b.textContent = '0'))

// Draw a new PNG using only the opted-in pixels. Never copy original metadata.
export function saveCard() {
  const photo = $('withPhoto').checked
  const c = document.createElement('canvas')
  c.width = 1200
  c.height = photo ? 1200 : 690
  const g = c.getContext('2d')
  const ink = '#181621',
    paper = '#fff8e8'
  function text(line, y, size, fill = ink) {
    g.font = '900 ' + size + 'px "Anybody Variable",sans-serif'
    g.textAlign = 'center'
    g.fillStyle = fill
    g.fillText(line, 600, y, 1080)
  }
  g.fillStyle = ink
  g.fillRect(0, 0, 1200, c.height)
  g.fillStyle = paper
  g.fillRect(15, 15, 1170, c.height - 30)
  g.fillStyle = '#ffbd31'
  g.fillRect(15, 15, 1170, 390)
  g.fillStyle = '#5ccfff'
  g.beginPath()
  g.moveTo(670, 15)
  g.lineTo(1185, 15)
  g.lineTo(1185, 405)
  g.lineTo(530, 405)
  g.fill()
  for (let i = 0; i < 54; i++) {
    g.save()
    g.translate(600, 230)
    g.rotate((i * Math.PI) / 27)
    g.fillStyle = '#ffffff42'
    g.beginPath()
    g.moveTo(118, 0)
    g.lineTo(800, -24)
    g.lineTo(800, 24)
    g.fill()
    g.restore()
  }
  text('PawBrawl', 113, 52)
  g.save()
  g.translate(600, 246)
  g.rotate(-0.045)
  g.translate(-600, -246)
  g.fillStyle = ink
  g.fillRect(55, 154, 1090, 180)
  text($('call').textContent, 292, 113, paper)
  g.restore()
  if (photo) {
    const img = $('preview'),
      k = Math.min(1100 / img.naturalWidth, 482 / img.naturalHeight)
    const w = img.naturalWidth * k,
      h = img.naturalHeight * k
    g.drawImage(img, 600 - w / 2, 660 - h / 2, w, h)
  }
  const tags = [...$('stats').children].map((b) => b.textContent)
  text(
    tags.length
      ? tags.slice(0, 3).join('   /   ') +
          (tags.length > 3 ? '  +' + (tags.length - 3) : '')
      : $('headline').textContent,
    c.height - 159,
    44,
  )
  text('github.com/kauie', c.height - 65, 34)
  c.toBlob((blob) => {
    if (!blob) {
      $('error').textContent = 'Could not create the card. Try again.'
      return
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'PawBrawl.png'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 15000)
  })
}
