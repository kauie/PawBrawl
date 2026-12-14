import { artwork } from './art.js'
const $ = (id) => document.getElementById(id)
$('scene').innerHTML = artwork()
import { cue, silence } from './audio.js'
let sequence,
  animations = [],
  previous = -1
const combos = [
  ['slip', 'hit', 'clash', 'slip', 'hit', 'clash'],
  ['hit', 'slip', 'hit', 'hit', 'clash'],
  ['clash', 'hit', 'slip', 'clash', 'hit'],
  ['slip', 'slip', 'hit', 'clash', 'hit', 'hit'],
]
function dust(dir) {
  for (let i = 0; i < 8; i++) {
    const mote = document.createElement('i')
    mote.className = 'dust'
    mote.style.left = 50 + dir * (13 + Math.random() * 7) + '%'
    $('arena').append(mote)
    const anim = mote.animate(
      [
        { opacity: 0, transform: 'scale(.2)' },
        { opacity: 0.82, offset: 0.18 },
        {
          opacity: 0,
          transform:
            'translate(' +
            dir * (30 + Math.random() * 75) +
            'px,' +
            (-30 + Math.random() * 85) +
            'px) scale(1.7)',
        },
      ],
      { duration: 330 + Math.random() * 220, easing: 'ease-out' },
    )
    anim.onfinish = () => mote.remove()
  }
}
function play(node, steps, ms, options = {}) {
  const a = node.animate(steps, { duration: ms, easing: 'linear', ...options })
  animations.push(a)
  a.onfinish = () => {
    animations = animations.filter((x) => x !== a)
  }
}
function move(node, frames, ms) {
  play(
    node,
    frames.map(([offset, x, y, r = 0, k = 1]) => ({
      offset,
      transform:
        'translate(' +
        x +
        'px,' +
        y +
        'px) rotate(' +
        r +
        'deg) scale(' +
        k +
        ')',
    })),
    ms,
  )
}
function later(fn, ms) {
  const id = setTimeout(fn, ms)
  sequence.signal.addEventListener('abort', () => clearTimeout(id), {
    once: true,
  })
}
function strike(side, kind) {
  const a = $(side),
    b = $(side === 'cat' ? 'dog' : 'cat'),
    dir = side === 'cat' ? 1 : -1
  const dodge = kind === 'slip',
    finish = kind === 'win',
    clash = kind === 'clash'
  const dur = finish ? 820 : 620
  // Keep the forearm anchored while the glove follows the punch.
  const limbs = [a, b].map((f) => [
    f.querySelector('.lead'),
    f.querySelectorAll('.arm path'),
  ])
  const signal = sequence.signal
  const start = performance.now()
  function follow(now) {
    if (signal.aborted) return
    for (const [glove, paths] of limbs) {
      const { x, y } = new DOMPoint(132, 145).matrixTransform(
        new DOMMatrix(getComputedStyle(glove).transform),
      )
      for (const path of paths) path.setAttribute('d', 'M72 192L' + x + ' ' + y)
    }
    if (!signal.aborted && now - start < dur + 100)
      requestAnimationFrame(follow)
  }
  requestAnimationFrame(follow)
  move(
    a,
    [
      [0, 0, 0],
      [0.28, -48, 23, -10],
      [0.44, 167, -8, 9],
      [0.57, 151, 0, 7],
      [0.82, 30, 10, -4],
      [1, 0, 0],
    ],
    dur,
  )
  move(
    a.querySelector('.lead'),
    [
      [0, 0, 0],
      [0.28, -42, 12, 18],
      [0.44, clash ? -12 : 140, -104, -23, 1.16],
      [0.55, clash ? -18 : 130, -98, -19, 1.12],
      [0.84, -15, 6],
      [1, 0, 0],
    ],
    dur,
  )
  move(
    a.querySelector('.head'),
    [
      [0, 0, 0],
      [0.26, -10, 8, -8],
      [0.44, 15, -6, 5],
      [1, 0, 0],
    ],
    dur,
  )
  if (clash) {
    move(
      b,
      [
        [0, 0, 0],
        [0.28, -32, 16, -7],
        [0.44, 144, 0, 7],
        [0.59, 105, 0, 4],
        [1, 0, 0],
      ],
      dur,
    )
    move(
      b.querySelector('.lead'),
      [
        [0, 0, 0],
        [0.29, -32, 12],
        [0.44, 0, -90, -17],
        [0.59, 0, -87, -13],
        [1, 0, 0],
      ],
      dur,
    )
  } else if (dodge) {
    move(
      b,
      [
        [0, 0, 0],
        [0.23, 0, 0],
        [0.42, 8, 133, 15],
        [0.59, 26, 121, 10],
        [0.8, 50, 0, -6],
        [1, 0, 0],
      ],
      dur,
    )
  } else {
    move(
      b,
      [
        [0, 0, 0],
        [0.43, 20, 0],
        [0.5, -57, -12, -10],
        [0.69, finish ? -145 : -38, finish ? 80 : 15, finish ? -38 : -9],
        [1, 0, 0],
      ],
      dur,
    )
    move(
      b.querySelector('.head'),
      [
        [0, 0, 0],
        [0.43, 0, 0],
        [0.51, -8, -6, -19],
        [1, 0, 0],
      ],
      dur,
    )
  }
  later(() => {
    cue(kind, dir)
    if (!dodge) {
      dust(clash ? 0 : dir)
      // Hold contact briefly, then release the recoil.
      const held = animations.filter((a) => a.playState === 'running')
      held.forEach((a) => a.pause())
      later(
        () =>
          held.forEach((a) => {
            if (a.playState === 'paused') a.play()
          }),
        finish ? 66 : 36,
      )
    }
    if (dodge) return
    $('pow').textContent = clash ? 'BAM!' : finish ? 'K.O.!' : 'POW!'
    const x = 600 + (clash ? 0 : dir * 140)
    play(
      $('impact'),
      [0.22, finish ? 1.35 : 0.89, 0.64].map((k, i) => ({
        transform:
          'translate(' +
          x +
          'px,206px) rotate(' +
          (i * 10 - 17) +
          'deg) scale(' +
          k +
          ')',
        opacity: i === 2 ? 0 : 1,
      })),
      270,
    )
    move(
      $('scene'),
      [
        [0, 0, 0],
        [0.16, -7 * dir, 3],
        [0.4, 5 * dir, -4],
        [0.66, -3, 1],
        [1, 0, 0],
      ],
      190,
    )
  }, dur * 0.43)
}
export function stop() {
  silence()
  delete $('arena').dataset.pose
  document.querySelectorAll('.confetti,.dust').forEach((n) => n.remove())
  sequence?.abort()
  delete $('arena').dataset.outcome
  document
    .querySelectorAll('.arm path')
    .forEach((path) => path.setAttribute('d', 'M72 192L132 145'))
  for (const a of animations) a.cancel()
  animations = []
  $('versus').style.opacity = 1
  $('call').hidden = true
}
export function fight(quiet = false) {
  stop()
  if (!quiet) cue('start')
  if (document.body.classList.contains('still')) return
  sequence = new AbortController()
  $('versus').style.opacity = 0
  const choice =
    (previous + 1 + Math.floor(Math.random() * (combos.length - 1))) %
    combos.length
  previous = choice
  const pattern = combos[choice]
  let n = 0,
    cat = Math.random() < 0.5
  function combo() {
    const side = cat ? 'cat' : 'dog'
    const kind = pattern[n++ % pattern.length]
    cat = !cat
    strike(side, kind)
    later(combo, 735 + Math.random() * 145)
  }
  combo()
}
export function finish(result, replay = false, quiet = false) {
  stop()
  $('arena').dataset.pose = Math.random() < 0.5 ? 'pump' : 'salute'
  const call = $('call')
  call.textContent = {
    cat: 'CAT WINS!',
    dog: 'DOG WINS!',
    both: 'BEST BUDS!',
    person: 'DOUBLE K.O.!',
    none: 'NO CONTEST',
    unsure: 'TOO CLOSE!',
  }[result]
  $('versus').style.opacity = 0
  if (document.body.classList.contains('still')) {
    $('arena').dataset.outcome = result
    call.hidden = false
    if (!quiet) cue(result)
    return
  }
  sequence = new AbortController()
  let delay = 0
  if (replay) {
    const left = Math.random() < 0.5
    strike(left ? 'cat' : 'dog', 'slip')
    later(() => strike(left ? 'dog' : 'cat', 'hit'), 710)
    delay = 1430
  }
  const win = ['cat', 'dog'].includes(result)
  if (win) {
    later(() => strike(result, 'win'), delay)
    delay += 390
  } else if (result === 'person') {
    later(() => strike('cat', 'clash'), delay)
    delay += 300
  }
  later(() => {
    // Let each knockout take over at the exact point of impact.
    for (const id of ['cat', 'dog']) {
      if (result !== 'person' && (!win || id === result)) continue
      const fighter = $(id)
      fighter.style.setProperty(
        '--contact',
        getComputedStyle(fighter).transform,
      )
      for (const anim of animations)
        if (anim.effect.target === fighter) anim.cancel()
    }
    $('arena').dataset.outcome = result
  }, delay)
  delay += result === 'both' ? 810 : win || result === 'person' ? 560 : 0
  later(() => {
    call.hidden = false
    play(
      call,
      [
        { scale: 2.1, opacity: 0 },
        { scale: 0.9, opacity: 1, offset: 0.65 },
        { scale: 1 },
      ],
      300,
      { easing: 'ease-out' },
    )
    if (!quiet) cue(result)
    if (win) {
      const colors = ['#ffdc21', '#fffbea', '#ff432d', '#2f67ff']
      for (let i = 0; i < 32; i++) {
        const flake = document.createElement('i')
        flake.className = 'confetti'
        flake.style.background = colors[i % colors.length]
        $('arena').append(flake)
        const sign = i % 2 ? 1 : -1,
          x = sign * (50 + Math.random() * 260)
        const a = flake.animate(
          [
            { transform: 'translate(0,0)', opacity: 0 },
            {
              transform: 'translate(' + x + 'px,-110px) rotate(170deg)',
              opacity: 1,
              offset: 0.32,
            },
            {
              transform: 'translate(' + x * 1.65 + 'px,230px) rotate(520deg)',
              opacity: 0,
            },
          ],
          { duration: 800 + Math.random() * 550, easing: 'ease-out' },
        )
        a.onfinish = () => flake.remove()
      }
    }
    if (win)
      move(
        $(result),
        [
          [0, 0, 0],
          [0.24, 0, 24],
          [0.5, 0, -34, -4],
          [0.8, 0, 10],
          [1, 0, 0],
        ],
        500,
      )
  }, delay)
}
