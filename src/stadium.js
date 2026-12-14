// A two-tier grandstand behind the ropes. Keep all lighting inside the ring.
export function stadium() {
  const row = (level, count) =>
    Array.from({ length: count }, (_, i) => {
      const x = (i * 1240) / count - 14,
        y = level + 34 * Math.sin((x * Math.PI) / 1200) + 7 * Math.cos(i * 11)
      return `<g transform="translate(${x} ${y}) scale(${0.72 + 0.12 * (i % 4)})">
    <circle cy="-12" r="11"/><path d="M-16 29L-13 4Q0-9 13 4L17 33Z"/>
    <path d="${i % 3 ? 'M-9 7L-21-9L-19-23M9 8L20-12' : 'M-9 5L-17 15M9 6L25-9L26-26'}" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
    ${i % 7 === 0 ? '<path class="flash" fill="white" d="M0-48L3-31L19-27L3-24L0-5L-3-24L-19-27L-3-31Z"/>' : ''}</g>`
    }).join('')
  const lights = [0, 1]
    .map(
      (i) => `<g transform="translate(${i * 1200} 0) scale(${1 - i * 2} 1)">
 <path class="beam" fill="url(#spot)" d="M28 6H128L620 350L190 380Z"/>
 <g transform="translate(0 -7) rotate(16)" fill="#171521">
 <rect x="-12" y="-17" width="174" height="53" rx="9"/>
 ${Array.from({ length: 6 }, (_, j) => `<circle cx="${12 + j * 26}" cy="17" r="11" fill="#ffcb70"/><circle cx="${12 + j * 26}" cy="17" r="8" fill="#fffef5"/>`).join('')}
 </g></g>`,
    )
    .join('')
  return `<defs>
 <linearGradient id="spot" x2=".35" y2="1"><stop stop-color="#fffce6" stop-opacity=".95"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#442547" stop-opacity=".32"/><stop offset=".52" stop-color="#fff5ce" stop-opacity="0"/><stop offset="1" stop-color="#3b1d70" stop-opacity=".7"/></linearGradient>
 </defs>
 <rect width="1200" height="410" fill="url(#sky)"/>
 <path d="M0 214Q600 291 1200 214V410H0" fill="#32254a" opacity=".55"/>
 <path d="M0 221Q600 298 1200 221" stroke="#fff2a3" fill="none" stroke-width="6" stroke-dasharray="10 5"/>
 <g color="#352641" fill="currentColor" opacity=".85">${row(202, 37)}</g>
 <g color="#1b172e" fill="currentColor">${row(264, 33)}</g>
 <path fill="#242038" d="M0 277Q600 347 1200 277V410H0Z"/>
 ${lights}`
}
export function dizzy() {
  return `<g class="dizzy" stroke-width="4"><ellipse rx="92" ry="18" stroke="#fff8bf" fill="none"/>
 ${[0, 1, 2].map((i) => `<path class="star" style="--i:${i}" fill="#ffdf20" d="M0-21L6-7L22-6L10 5L13 21L0 13L-15 21L-11 5L-23-6L-7-8Z"/>`).join('')}</g>`
}
export function hug(glove) {
  return `<g id="embrace">
 <g class="squeeze">
 <path d="M382 350Q470 404 704 341" stroke-width="83" fill="none"/>
 <path d="M382 350Q470 404 704 341" stroke="#ff962e" stroke-width="67" fill="none"/>
 <g transform="translate(731 324) rotate(62) scale(.78)">${glove('red')}</g>
 <path d="M810 362Q738 432 506 341" stroke-width="81" fill="none"/>
 <path d="M810 362Q738 432 506 341" stroke="#fff0d5" stroke-width="65" fill="none"/>
 <g transform="translate(464 322) rotate(-61) scale(.79)">${glove('blue')}</g>
 </g>
 ${[
   [600, 94, 1.25],
   [307, 150, 0.66],
   [887, 105, 0.78],
   [938, 183, 0.37],
   [255, 218, 0.36],
 ]
   .map(
     ([x, y, k], i) =>
       `<g transform="translate(${x} ${y}) scale(${k})"><g class="heart" style="animation-delay:-${i * 0.31}s"><path fill="#ff4168" stroke-width="5" d="M0 21C-84-28-25-67 0-37C27-69 83-27 0 21Z"/><path d="M-29-25Q-28-36-18-36" stroke="white" fill="none" stroke-width="5"/></g></g>`,
   )
   .join('')}
 </g>`
}
