import { stadium, dizzy, hug } from './stadium.js'
// All joints use the same local coordinates. The blue corner is mirrored as a unit.
function glove(id) {
  return `<g stroke-width="7">
 <path fill="url(#${id})" d="M-54 49L-55 4C-83-64-31-97 28-81C78-69 87-31 64 14L41 60Z"/>
 <path fill="url(#${id})" d="M-29 41C-4 26-15 9 8-5C46-31 78-6 57 26L37 55"/>
 <path fill="#fff" stroke="none" opacity=".64" d="M-49-27Q-42-82 11-68Q-27-61-49-27"/>
 <path fill="#fffaf0" d="M-58 43Q-11 53 42 45L38 87Q-10 96-60 81Z"/>
 <path fill="none" stroke-width="4" d="M-52 65l17 4m51-2l20-2"/>
 <path fill="#171521" stroke="none" d="M-13 54l5 8 10 1-7 7 2 10-10-5-9 4 2-10-7-7 10-1Z"/>
 </g>`
}
function head(cat) {
  return `<g class="head">
 ${
   cat
     ? `<path fill="#ff942a" d="M-136-27L-152-159Q-152-181-130-169L-48-119Q1-135 62-116L121-156Q140-171 136-150L125-41L149-9L131-8L150 24Q110 98 3 106Q-104 107-156 40L-138 32L-169 4Z"/>
 <path class="catEar" fill="#ff8475" stroke-width="5" d="M-122-64L-133-142L-69-103ZM83-102L118-132L111-68Z"/>
 <path stroke="none" fill="#d8591f" d="M-53-112L-25-121L-21-82ZM-7-120L26-119L9-72ZM45-114L66-107L38-83ZM-151 3L-135-18L-85 6ZM-140 28L-115 16L-82 33Z"/>
 <path fill="#fff4d8" stroke="none" d="M-125 49Q-76 76-28 28Q-3 4 24-19Q40-37 58-17Q80 12 110 17L139 22Q93 97 5 99Q-69 98-125 49Z"/>
 `
     : `<path fill="#faf0d9" d="M-139-1Q-158-124-34-137Q95-153 123-61Q169 12 123 68Q84 119-14 106Q-143 92-139-1Z"/>
 <path fill="#98512e" d="M57-127Q103-161 142-119L177-34Q178 3 129-16L103-64Z"/>
 <path stroke="none" fill="#be713a" d="M-133-19Q-142-116-28-132L12-132Q58-76 20-4Q-19 62-94 50Z"/>
 <g class="dogEar"><path fill="#864022" d="M-65-114Q-110-148-152-104L-191-18Q-200 23-149 33Q-112 37-96-17L-70-80"/>
 <path stroke="none" fill="#bc6933" d="M-151-95Q-122-128-87-110Q-120-97-134-68L-179 1Q-185-12-151-95Z"/></g>`
 }
 <g class="band"><path fill="url(#${cat ? 'red' : 'blue'})" d="M-138-90Q-13-124 128-85L136-52Q15-83-139-56Z"/>
 <path fill="none" stroke="white" stroke-width="4" opacity=".75" d="M-124-83Q-6-110 109-82"/></g>
 <path class="happy" fill="none" stroke-width="11" d="M-57-23Q-29-52 2-19M73-19Q97-48 115-24"/><g class="happy" stroke="#ff7974" stroke-width="6"><path d="M-74 1l-5 9M-61 1l-5 9M-48 1l-5 9M112 8l-4 5M123 8l-4 6"/></g><path class="crosses" stroke-width="12" d="M-48-43L-8-3M-48-3L-8-43M74-42L111-7M74-7L111-42"/><g class="eyes"><path fill="white" d="M-72-48L17-16Q13 17-28 12Q-67 7-72-48ZM66-14L122-49Q127 1 98 9Q74 14 66-14Z"/>
 <path fill="none" stroke-width="12" d="M-82-53L17-16M63-13L124-54"/>
 <g fill="#171521" stroke="none"><ellipse cx="-7" cy="-9" rx="14" ry="18"/><ellipse cx="104" cy="-15" rx="12" ry="18"/></g>
 <g stroke="none" fill="white"><circle cx="-3" cy="-12" r="4"/><circle cx="108" cy="-18" r="4"/></g></g>
 ${
   cat
     ? `<path fill="#171521" d="M25 21Q42 14 57 21L42 34Z"/>
 <path fill="none" stroke-width="6" d="M42 33Q22 57-2 39M41 33Q53 52 74 37M-46 29L-172 14M-49 46L-154 64M98 30L169 8M97 45L171 51"/>
 <path fill="white" stroke-width="4" d="M7 45L18 62L23 46Z"/>`
     : `
 <path fill="#522022" d="M-5 42Q17 97 90 76L119 36Z"/>
 <path fill="#ff807b" stroke-width="4" d="M30 74Q58 48 84 75Q57 88 30 74Z"/>
 <path fill="#fff7de" d="M-22 41Q-19 3 48 4Q111-5 134 29C159 76 95 77 62 49C36 77-16 79-22 41Z"/>
 <path fill="#211e27" d="M25 13Q58 1 95 13Q112 30 64 46Q16 36 25 13Z"/>
 <path stroke="#776c63" stroke-width="6" d="M42 18L67 16"/>
 <path fill="none" stroke-width="5" d="M6 33h1m13 12h1m88-12h1m-6 13h1"/>`
 }
 </g>`
}
function fighter(cat) {
  const color = cat ? 'red' : 'blue',
    fur = cat ? '#ff962e' : '#faf0d9'
  return `<g transform="translate(${cat ? 282 : 918} 205) scale(${cat ? 1 : -1} 1)">
 <g id="${cat ? 'cat' : 'dog'}" class="fighter"><g class="bob">
 <g class="ribbon" fill="url(#${color})"><path d="M-116-68Q-185-136-249-91L-216-85L-232-63Q-177-93-120-53Z"/><path d="M-116-69Q-218-69-257-7L-222-17L-221 6Q-194-41-115-54Z"/></g>
 <path fill="${fur}" d="M-159 240Q-129 36-8 49Q105 32 161 236Z"/>
 <path fill="#fff6df" stroke="none" d="M-59 223L-37 98H64L104 225Z"/>
 <path fill="url(#${color})" d="M-108 83Q-15 121 92 81L110 116Q2 178-122 118Z"/>
 ${head(cat)}
 <g class="arm"><path stroke="#171521" stroke-width="83" d="M72 192L132 145"/><path stroke="${fur}" stroke-width="69" d="M72 192L132 145"/></g><g class="lead">
 <g transform="translate(151 85) rotate(19) scale(.94)">${glove(color)}</g></g>
 <g class="guard"><g transform="translate(-82 125) rotate(-14) scale(1.16)">${glove(color)}</g></g>
 </g></g></g>`
}
const burst = (r, n, ratio = 0.7) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (i * Math.PI) / n,
      k = r * (i % 2 ? ratio : 1)
    return [Math.cos(a) * k, Math.sin(a) * k].join(',')
  }).join(' ')
export function artwork() {
  const rays = Array.from(
    { length: 66 },
    (_, i) =>
      `<path transform="rotate(${(i * 360) / 66})" d="M${95 + (i % 9) * 32} 0L720 -${(i % 3) * 17 + 2}V${(i % 4) * 9 + 1}Z" opacity="${i % 3 ? 0.23 : 0.58}"/>`,
  ).join('')
  return `<svg class="ring" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 410" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs>
 ${[
   ['red', '#ff4237', '#c41129'],
   ['blue', '#417aff', '#1641bd'],
 ]
   .map(
     ([id, a, b]) =>
       `<linearGradient id="${id}" x1="0" y1="0" x2=".45" y2="1"><stop offset=".62" stop-color="${a}"/><stop offset=".63" stop-color="${b}"/></linearGradient>`,
   )
   .join('')}
 <pattern id="dots" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="5" cy="5" r="2.6" fill="#191320" opacity=".23"/></pattern>
 </defs>
 <path fill="#ffb72f" d="M0 0H1200V410H0Z"/><path fill="#58c8fc" d="M647 0H1200V410H552Z"/>
 <g transform="translate(600 207)" fill="#fff7cf">${rays}</g>
 <path fill="url(#dots)" d="M0 0H326L0 214ZM1200 0H880L1200 214ZM0 410V177L515 410ZM1200 410V183L684 410Z"/>
 ${stadium()}<path class="split" d="M662-28L562 170L598 172L509 460L645 216L611 213Z" fill="#171521"/>
 <g stroke="#171521" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
 <path d="M-10 282Q600 350 1210 282M-10 356Q600 407 1210 356" stroke-width="23"/>
 <path d="M-10 282Q600 350 1210 282M-10 356Q600 407 1210 356" stroke-width="11" stroke="#fff7e2"/>
 ${fighter(true)}${fighter(false)}${hug(glove)}<g transform="translate(254 102)" class="catStars">${dizzy()}</g><g transform="translate(946 102)" class="dogStars">${dizzy()}</g>
 <g transform="translate(600 201) rotate(-9)"><g id="versus"><polygon fill="#171521" points="${burst(117, 13, 0.65)}" stroke-width="4"/>
 <text fill="#fffbe6" stroke="none" text-anchor="middle" y="33" style="font:italic 1000 92px 'Anybody Variable';letter-spacing:-8px;font-stretch:78%">VS</text></g></g>
 <g id="impact" opacity="0"><polygon fill="#ffef3a" points="${burst(165, 14, 0.47)}"/><polygon fill="white" stroke="none" points="${burst(114, 11, 0.43)}"/><text id="pow" fill="#171521" stroke="none" text-anchor="middle" y="20" style="font:italic 1000 53px Anybody Variable"></text></g>
 </g></svg>`
}
