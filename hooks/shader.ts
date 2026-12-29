// Wanted Level Live. PRIVATE: an unofficial fan theme after the mood of the GTA games, so it is
// never part of the public themes repo. Nothing from the games is in it: no logo, no lettering,
// no character, no map. Every shape here is drawn from scratch.
// A hot sunset over a bay city. Left of the chat a big low sun sits on the far skyline behind
// tall palms and a roadside neon sign; right of it an art-deco hotel stands with its neon on. A
// causeway crosses the water, traffic runs along it, and a coral convertible cruises the road at
// the foot of the window. Five stars hang at the top right. A press is a crime: one more star
// lights. With one star, police lights race along the causeway; with two a cruiser comes up
// behind the convertible; with three a helicopter arrives and sweeps the water with its
// searchlight; with five the skyline pulses red and blue. Left alone for twenty seconds the stars
// go out one at a time. Now and then the city finds trouble of its own, never past three stars.
// "city" draws what holds still, once; "palms" the palm trees, once, so the picture can sway
// them; "heat" keeps the stars; the picture adds what moves.
import { abs, atan, buffer, clamp, cos, dt, exp, first, floor, fract, max, min, mix, mod, picture, pointers, shader, sin, size, smoothstep, sqrt, table, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Heights, as parts of the window from its foot: the far shore, where the water meets the sea
// wall, the kerb, and the causeway's deck.
const HORIZON = 0.36
const SEA = 0.128
const KERB = 0.105
const DECK = 0.283
// The sun: how far right of the sidebar's edge (in window heights), how high, and how big.
const SUN_X = 0.15
const SUN_Y = 0.455
const SUN_R = 0.08
// The stars: the first one's place from the right edge, the row's height, the step, the size.
const STAR_X = 0.236
const STAR_Y = 0.936
const STAR_STEP = 0.05
const STAR_R = 0.019
// Seconds a star lasts with no new crime, seconds between stars going out after that, and how
// often the city's own trouble comes round.
const COOL = 20
const DROP = 6
const STORY = 160
// The cars keep below this height, and the helicopter keeps to a band of sky: its foot, and
// how tall it is. The picture only does their work there.
const STRIP = 0.11
const SKY_LOW = 0.665
const SKY_TALL = 0.15

const hash = (x: number, y: number) => fract(sin(x * 12.9898 + y * 78.233) * 43758.5453)
// 1 inside a box, 0 outside, soft over `e` at the edge.
const box = (x: number, y: number, x0: number, x1: number, y0: number, y1: number, e: number) =>
  smoothstep(x0 - e, x0 + e, x) * smoothstep(x1 + e, x1 - e, x) * smoothstep(y0 - e, y0 + e, y) * smoothstep(y1 + e, y1 - e, y)
// How far a spot is from the line from a to b.
const dseg = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const px = x - ax
  const py = y - ay
  const dx = bx - ax
  const dy = by - ay
  const h = clamp((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
  const qx = px - dx * h
  const qy = py - dy * h
  return sqrt(qx * qx + qy * qy)
}
const disc = (x: number, y: number, cx: number, cy: number, r: number, e: number) =>
  smoothstep(r + e, r - e, sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)))
// How far outside a box with round corners a spot is (below 0 inside it).
const pill = (x: number, y: number, halfX: number, halfY: number, round: number) => {
  const ox = abs(x) - halfX + round
  const oy = abs(y) - halfY + round
  const mx = max(ox, 0)
  const my = max(oy, 0)
  return sqrt(mx * mx + my * my) + min(max(ox, oy), 0) - round
}
// How far a spot is from the strokes of a letter drawn in a box 2w wide and 2h tall.
const letO = (x: number, y: number, w: number, h: number) => abs(pill(x, y, w, h, w * 0.75))
const letC = (x: number, y: number, w: number, h: number) => (x > 0.3 * w && abs(y) < 0.5 * h ? 9 : letO(x, y, w, h))
const letM = (x: number, y: number, w: number, h: number) => min(min(dseg(x, y, -w, -h, -w, h), dseg(x, y, w, -h, w, h)), min(dseg(x, y, -w, h, 0, -0.15 * h), dseg(x, y, 0, -0.15 * h, w, h)))
const letT = (x: number, y: number, w: number, h: number) => min(dseg(x, y, -w, h, w, h), dseg(x, y, 0, h, 0, -h))
const letE = (x: number, y: number, w: number, h: number) => min(min(dseg(x, y, -w, -h, -w, h), dseg(x, y, -w, h, w, h)), min(dseg(x, y, -w, 0, 0.6 * w, 0), dseg(x, y, -w, -h, w, -h)))
const letL = (x: number, y: number, w: number, h: number) => min(dseg(x, y, -w, h, -w, -h), dseg(x, y, -w, -h, w, -h))
const letA = (x: number, y: number, w: number, h: number) => min(min(dseg(x, y, -w, -h, 0, h), dseg(x, y, 0, h, w, -h)), dseg(x, y, -0.55 * w, -0.3 * h, 0.55 * w, -0.3 * h))
const letN = (x: number, y: number, w: number, h: number) => min(min(dseg(x, y, -w, -h, -w, h), dseg(x, y, w, -h, w, h)), dseg(x, y, -w, h, w, -h))
// How far inside a five-point star of radius 1 a spot is (above 0 inside), a tip pointing up.
const star = (x: number, y: number) => {
  const fold = abs(mod(atan(x, y) + 0.6283, 1.2566) - 0.6283)
  const far = sqrt(x * x + y * y)
  return (1 - far * cos(fold)) * 0.309 - far * sin(fold) * 0.951
}
// Two lights laid over each other the way light adds up on a screen.
const lit = (under: number, light: number) => 1 - (1 - under) * (1 - clamp(light, 0, 1))

// Everything that holds still. x, y, z: its color. w: above 0, how much it shines by its own
// light; below 0, open water.
const city = buffer({ scale: 1, once: true, float: 16, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const u = p.uv.x
  const v = p.uv.y
  const e = 0.7 / size.y
  // Across the whole window, from the sidebar's edge, and from the right edge.
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide

  // The sky: gold at the shore, then orange, hot pink, violet, and indigo overhead.
  const s1 = smoothstep(0.36, 0.45, v)
  const s2 = smoothstep(0.42, 0.57, v)
  const s3 = smoothstep(0.53, 0.74, v)
  const s4 = smoothstep(0.7, 1.02, v)
  let r = mix(mix(mix(mix(1, 1, s1), 0.97, s2), 0.55, s3), 0.12, s4)
  let g = mix(mix(mix(mix(0.8, 0.57, s1), 0.3, s2), 0.14, s3), 0.055, s4)
  let b = mix(mix(mix(mix(0.47, 0.32, s1), 0.47, s2), 0.5, s3), 0.3, s4)
  let shine = 0
  // Paint: a new color laid over what is there, where `m` is 1.
  const put = (m: number, cr: number, cg: number, cb: number, cs: number) => {
    r = mix(r, cr, m)
    g = mix(g, cg, m)
    b = mix(b, cb, m)
    shine = mix(shine, cs, m)
  }

  // The sun and the glow round it.
  const sx = xl - SUN_X
  const sy = v - SUN_Y
  const fromSun = sqrt(sx * sx + sy * sy)
  const glow = exp(-(fromSun * fromSun) / 0.055)
  r = lit(r, 0.25 * glow)
  g = lit(g, 0.3 * glow)
  b = lit(b, 0.12 * glow)
  put(smoothstep(SUN_R + e, SUN_R - e, fromSun), 1, 0.95 - 0.17 * clamp(-sy / SUN_R, 0, 1), 0.74 - 0.3 * clamp(-sy / SUN_R, 0, 1), 0)

  // Long streaks of cloud, lit from below.
  const band = sin(xa * 2.1 + sin(v * 8) * 1.3 + 1.7) * sin(v * 17 + xa * 0.8)
  const cloud = smoothstep(0.3, 0.95, band) * smoothstep(0.47, 0.6, v) * smoothstep(1.03, 0.82, v)
  put(0.6 * cloud, mix(1, 0.62, s3), mix(0.6, 0.22, s3), mix(0.48, 0.52, s3), 0)
  const wisp = smoothstep(0.55, 1, sin(xa * 5.3 + v * 3) * sin(v * 61 + xa * 1.7)) * smoothstep(0.4, 0.5, v) * smoothstep(0.75, 0.6, v)
  put(0.4 * wisp, 1, 0.74, 0.55, 0)
  // Two bars of cloud across the sun.
  put(0.6 * box(xl, v, SUN_X - 0.13, SUN_X + 0.05, SUN_Y - 0.021, SUN_Y - 0.012, 0.004) + 0.6 * box(xl, v, SUN_X - 0.04, SUN_X + 0.15, SUN_Y + 0.026, SUN_Y + 0.033, 0.004), 1, 0.56, 0.42, 0)

  // The far city, in two rows: hazy towers, then nearer and darker ones with lit windows. It
  // stays low behind the sun, and rises to a downtown behind the chat.
  const low = mix(0.42, 1, smoothstep(0.24, 0.5, xl))
  const town = exp(-((xa - 1.02) * (xa - 1.02)) / 0.07)
  const lotA = floor(xa / 0.043 + 3)
  const fxA = fract(xa / 0.043 + 3)
  const roofA = HORIZON + (0.02 + 0.07 * hash(lotA, 1.3) + 0.11 * town * hash(lotA, 2.9)) * low
  put(smoothstep(roofA + e, roofA - e, v) * (fxA > 0.05 && fxA < 0.95 ? 1 : 0) * (v > HORIZON - 0.004 ? 1 : 0), 0.7, 0.3, 0.47, 0)
  const lotB = floor(xa / 0.066 + 11.5)
  const fxB = fract(xa / 0.066 + 11.5)
  const tallB = hash(lotB, 5.1)
  const stepB = fxB > 0.28 && fxB < 0.72 ? 0.022 * hash(lotB, 3.3) : 0
  const roofB = HORIZON + (0.012 + 0.085 * tallB * tallB + 0.17 * town * hash(lotB, 8.2) + stepB) * low
  const nearRow = smoothstep(roofB + e, roofB - e, v) * (fxB > 0.04 && fxB < 0.96 ? 1 : 0) * (v > HORIZON - 0.004 ? 1 : 0)
  put(nearRow, 0.34, 0.12, 0.35, 0)
  const wx = fxB * 6
  const wy = (v - HORIZON) / 0.011
  const lamp = hash(lotB * 7 + floor(wx), floor(wy))
  put(nearRow * box(fract(wx), fract(wy), 0.25, 0.75, 0.25, 0.75, 0.1) * (lamp > 0.7 ? 1 : 0) * (v < roofB - 0.008 ? 1 : 0), lamp > 0.9 ? 0.6 : 1, lamp > 0.9 ? 0.92 : 0.8, lamp > 0.9 ? 1 : 0.5, 0.7)
  put(box(xa, v, -1, 9, HORIZON - 0.008, HORIZON + 0.003, e), 0.27, 0.1, 0.31, 0)

  // The bay: open water, lighter toward the shore.
  const deep = clamp((HORIZON - v) / (HORIZON - SEA), 0, 1)
  put(v < HORIZON - 0.006 ? 1 : 0, mix(0.72, 0.2, deep), mix(0.34, 0.08, deep), mix(0.44, 0.3, deep), -1)

  // The causeway: a deck on arches, a rail, and a lamp on each pier.
  const span = fract(xa / 0.085) - 0.5
  const arch = DECK - 0.004 - 0.026 * 4 * span * span
  put((v > arch && v < DECK + 0.006 ? 1 : 0) * smoothstep(DECK + 0.006 + e, DECK + 0.006 - e, v), 0.2, 0.07, 0.25, 0)
  put((abs(span) > 0.455 ? 1 : 0) * box(xa, v, -1, 9, DECK - 0.04, DECK, e), 0.2, 0.07, 0.25, 0)
  put(box(xa, v, -1, 9, DECK + 0.006, DECK + 0.0085, e), 0.5, 0.2, 0.4, 0)
  put((abs(span) > 0.488 ? 1 : 0) * box(xa, v, -1, 9, DECK + 0.006, DECK + 0.024, e), 0.16, 0.06, 0.22, 0)
  const post = (fract(xa / 0.085 + 0.5) - 0.5) * 0.085
  put(disc(post, v, 0, DECK + 0.026, 0.0026, e), 1, 0.88, 0.62, 1)

  // The promenade: pavement, a sea wall with a row of balusters, and its pale cap.
  put(v < SEA ? 1 : 0, 0.5, 0.23, 0.38, 0)
  put(box(xa, v, -1, 9, 0.113, SEA, e), fract(xa / 0.0115) < 0.42 && v > 0.1155 && v < 0.1235 ? 0.3 : 0.66, fract(xa / 0.0115) < 0.42 && v > 0.1155 && v < 0.1235 ? 0.13 : 0.36, fract(xa / 0.0115) < 0.42 && v > 0.1155 && v < 0.1235 ? 0.3 : 0.46, 0)
  put(box(xa, v, -1, 9, SEA - 0.0045, SEA + 0.001, e), 0.93, 0.6, 0.6, 0)

  // The road: tarmac warmed by the sky, a pale kerb, and a dashed line.
  const tar = clamp(v / KERB, 0, 1)
  put(v < KERB ? 1 : 0, mix(0.1, 0.24, tar), mix(0.05, 0.1, tar), mix(0.16, 0.26, tar), 0)
  put(box(xa, v, -1, 9, KERB - 0.006, KERB, e), 0.72, 0.42, 0.5, 0)
  put(box(fract(xa / 0.12), v, 0.08, 0.5, 0.051, 0.056, 0.004), 0.95, 0.72, 0.42, 0)

  // The hotel: seven floors of ribbon windows under pale eyebrows, each with a line of cyan
  // neon, a lit lobby under a canopy of bulbs, and a pink line round the roof.
  const hotel = box(xr, v, -0.4, 0.2, KERB, 0.66, e)
  put(hotel, 0.44 + 0.1 * v, 0.19 + 0.04 * v, 0.4 + 0.05 * v, 0)
  const fy = (v - 0.176) / 0.0692
  const floorAt = fract(fy)
  const isFloor = hotel * (v > 0.176 ? 1 : 0)
  const room = hash(floor(xr / 0.03) + 60, floor(fy))
  put(isFloor * (floorAt > 0.2 && floorAt < 0.7 ? 1 : 0), 0.15, 0.085, 0.27, 0)
  put(isFloor * box(fract(xr / 0.03), floorAt, 0.08, 0.92, 0.2, 0.7, 0.03) * (room > 0.52 ? 1 : 0), room > 0.88 ? 0.5 : 1, room > 0.88 ? 0.9 : 0.78, room > 0.88 ? 1 : 0.5, 0.6)
  put(isFloor * (floorAt > 0.86 ? 1 : 0), 0.86, 0.55, 0.64, 0)
  put(isFloor * box(xr, floorAt, -0.4, 0.2, 0.775, 0.845, 0.02), 0.35, 1, 0.95, 1)
  put(box(xr, v, 0.168, 0.2, 0.176, 0.66, e) * (floorAt < 0.775 ? 1 : 0), 0.56, 0.26, 0.47, 0)
  put(box(xr, v, -0.4, 0.2, 0.66, 0.672, e), 0.88, 0.58, 0.66, 0)
  put(box(xr, v, -0.4, 0.202, 0.675, 0.6795, e), 1, 0.42, 0.72, 1)
  const lobby = box(xr, v, -0.4, 0.168, KERB, 0.162, e)
  put(lobby, 1, 0.74, 0.46, 0.7)
  put(lobby * (fract(xr / 0.034) < 0.09 || v > 0.153 ? 1 : 0), 0.3, 0.13, 0.3, 0)
  put(box(xr, v, 0.062, 0.096, KERB, 0.15, e), 1, 0.86, 0.6, 0.85)
  put(box(xr, v, 0.0775, 0.0805, KERB, 0.15, e), 0.3, 0.13, 0.3, 0)
  put(box(xr, v, -0.4, 0.19, 0.164, 0.176, e), 0.92, 0.6, 0.68, 0)
  put(disc((fract(xr / 0.014) - 0.5) * 0.014, v, 0, 0.1615, 0.0024, e) * (xr < 0.185 ? 1 : 0), 1, 0.93, 0.66, 1)

  // Its tower at the corner: stepped at the top, with a spire, pink neon down both edges, and
  // the word OCEAN down a dark panel.
  put(box(xr, v, 0.2, 0.264, KERB, 0.745, e), 0.58, 0.25, 0.47, 0)
  put(box(xr, v, 0.212, 0.252, 0.745, 0.772, e), 0.52, 0.22, 0.44, 0)
  put(box(xr, v, 0.222, 0.242, 0.772, 0.792, e), 0.46, 0.19, 0.41, 0)
  put(box(xr, v, 0.2302, 0.2338, 0.792, 0.852, e), 0.36, 0.14, 0.35, 0)
  put(box(xr, v, 0.2, 0.264, 0.7385, 0.745, e), 0.9, 0.6, 0.68, 0)
  put(box(xr, v, 0.2135, 0.2505, 0.386, 0.618, e), 0.13, 0.055, 0.2, 0)
  put(max(box(xr, v, 0.204, 0.2085, 0.14, 0.734, e), box(xr, v, 0.2555, 0.26, 0.14, 0.734, e)), 1, 0.42, 0.72, 1)
  const ox = 0.232 - xr
  const word = min(min(letO(ox, v - 0.585, 0.0105, 0.0135), letC(ox, v - 0.543, 0.0105, 0.0135)), min(letE(ox, v - 0.501, 0.0095, 0.0135), min(letA(ox, v - 0.459, 0.0105, 0.0135), letN(ox, v - 0.417, 0.0095, 0.0135))))
  put(0.55 * exp(-(word * word) / 0.00004), 0.2, 0.95, 1, 0.6)
  put(smoothstep(0.0027 + e, 0.0027 - e, word), 0.8, 1, 1, 1)

  // The roadside sign: a pole, a dark board edged in cyan with MOTEL in pink, and an arrow of
  // bulbs under it.
  put(box(xl, v, 0.0625, 0.0695, KERB, 0.6, e), 0.11, 0.045, 0.16, 0)
  put(box(xl, v, 0.004, 0.128, 0.598, 0.662, e), 0.12, 0.05, 0.2, 0)
  const edge = abs(pill(xl - 0.066, v - 0.63, 0.0585, 0.0285, 0.006))
  put(0.4 * exp(-(edge * edge) / 0.00002), 0.2, 0.95, 1, 0.5)
  put(smoothstep(0.0015 + e, 0.0015 - e, edge), 0.6, 1, 1, 1)
  const my = v - 0.63
  const motel = min(min(letM(xl - 0.022, my, 0.0072, 0.0135), letO(xl - 0.044, my, 0.0072, 0.0135)), min(letT(xl - 0.066, my, 0.0072, 0.0135), min(letE(xl - 0.088, my, 0.0066, 0.0135), letL(xl - 0.1105, my, 0.0064, 0.0135))))
  put(0.6 * exp(-(motel * motel) / 0.000025), 1, 0.3, 0.62, 0.6)
  put(smoothstep(0.0022 + e, 0.0022 - e, motel), 1, 0.82, 0.92, 1)
  put(box(xl, v, 0.012, 0.12, 0.556, 0.588, e), 0.12, 0.05, 0.2, 0)
  const tip = (v - 0.572) * 1.4
  put(box(xl, v, 0.104, 0.127, 0.545, 0.599, e) * (xl - 0.104 < 0.023 - abs(tip) * 1 ? 1 : 0) * (abs(v - 0.572) < 0.024 ? 1 : 0), 0.12, 0.05, 0.2, 0)
  put(disc((fract(xl / 0.0125) - 0.5) * 0.0125, v, 0, 0.572, 0.0031, e) * (xl > 0.014 && xl < 0.118 ? 1 : 0), 1, 0.86, 0.45, 1)
  return vec4(r, g, b, shine)
})

// A palm's eight fronds: the way each sets out (x across, y up), how long it is beside the
// others, and how far it droops.
const FRONDS = table([
  [0.95, 0.31, 1, 0.78],
  [0.7, 0.72, 0.92, 0.9],
  [0.34, 0.94, 0.86, 1],
  [-0.35, 0.94, 0.9, 0.98],
  [-0.71, 0.7, 0.97, 0.86],
  [-0.95, 0.31, 1.04, 0.76],
  [0.96, -0.28, 0.84, 0.6],
  [-0.96, -0.27, 0.88, 0.62],
])

// The palm trees, alone, so the picture can sway them: 1 where a palm is.
const palms = buffer({ scale: 1, once: true, filter: 'linear' }, p => {
  const wide = size.x / size.y
  const x = p.uv.x * wide
  const v = p.uv.y
  const e = 0.7 / size.y
  let cover = 0
  // One palm: where its foot is, how far its head leans, how tall it is, how long its fronds
  // are, and which way round it stands (1, or -1 for its mirror image).
  const palm = (x0: number, lean: number, tall: number, long: number, side: number, seed: number) => {
    const t = clamp((v - KERB) / tall, 0, 1)
    const thick = 0.0085 - 0.0036 * t
    const trunk = smoothstep(thick + e, thick - e, abs(x - x0 - lean * t * t)) * (v > KERB - 0.006 && v < KERB + tall ? 1 : 0)
    const topX = x0 + lean
    const topY = KERB + tall
    let fronds = disc(x, v, topX, topY - 0.004, 0.011, e)
    for (let k = 0; k < 8; k++) {
      const frond = FRONDS.at(k)
      const reach = long * frond.z
      const s = ((x - topX) * side) / (reach * frond.x)
      const under = topY + reach * (s * frond.y - frond.w * s * s) - v
      const leaf = reach * 1.4 * clamp(s, 0, 1) * (1 - clamp(s, 0, 1)) + 0.003
      const comb = fract(s * 19 + under * 60 + seed) < 0.64 ? 1 : 0
      const rib = smoothstep(0.0026 + e, 0.0026 - e, abs(under))
      const blade = smoothstep(-e, e, under) * smoothstep(leaf + e, leaf - 3 * e, under) * comb
      fronds = max(fronds, (s > 0 && s < 1 ? 1 : 0) * max(rib, blade))
    }
    cover = max(cover, max(trunk, fronds))
  }
  const left = 0.165 * wide
  palm(left - 0.11, 0.03, 0.6, 0.115, 1, 0.17)
  palm(left + 0.222, -0.03, 0.69, 0.125, -1, 0.42)
  palm(left + 0.262, 0.05, 0.5, 0.1, 1, 0.79)
  palm(0.56 * wide, -0.02, 0.3, 0.08, -1, 0.33)
  palm(wide - 0.345, 0.035, 0.655, 0.12, 1, 0.91)
  palm(wide - 0.07, -0.02, 0.27, 0.075, -1, 0.56)
  return vec4(cover, 0, 0, 1)
})

// The stars. First texel: how many are lit (x), when the last crime was (y), when the count
// last changed (z), and what the change was (w: 1 nothing yet, 2 a star lit, 3 one went out).
// Second texel, things that follow the count slowly: the count itself (x), the cruiser's chase
// (y), the helicopter's coming (z), and the alarm of five stars (w), each 0 to 1 but the first.
const heat: Buffer = buffer({ size: [2, 1], float: 32, filter: 'nearest' }, (p): vec4 => {
  const was = heat.at(vec2(0, 0))
  const eased = heat.at(vec2(1, 0))
  const isNew = first || was.w < 0.5
  let pressed = 0
  for (const finger of pointers) {
    pressed = max(pressed, finger.down > 0.5 && finger.age < 0.1 ? 1 : 0)
  }
  // The city's own trouble: three crimes, six seconds apart, once every STORY seconds.
  const beat = mod(time, STORY)
  const isStory = was.x < 2.5 && time - was.y > 1 && ((beat >= 15 && beat - dt < 15) || (beat >= 21 && beat - dt < 21) || (beat >= 27 && beat - dt < 27))
  const isCrime = (pressed > 0.5 && time - was.y > 0.3) || isStory
  const isDue = was.x > 0.5 && time - was.y > COOL && time - was.z > DROP
  const stars = isNew ? 0 : isCrime ? min(was.x + 1, 5) : isDue ? was.x - 1 : was.x
  const crimeAt = isNew ? -99 : isCrime ? time : was.y
  const changeAt = isNew ? -99 : isCrime || isDue ? time : was.z
  const kind = isNew ? 1 : isCrime ? 2 : isDue ? 3 : was.w
  const level = isNew ? 0 : eased.x + (was.x - eased.x) * (1 - exp(-dt * 4))
  const chase = isNew ? 0 : clamp(eased.y + (was.x > 1.5 ? dt / 3 : -dt / 4), 0, 1)
  const chopper = isNew ? 0 : clamp(eased.z + (was.x > 2.5 ? dt / 5 : -dt / 5), 0, 1)
  const alarm = isNew ? 0 : clamp(eased.w + (was.x > 4.5 ? dt : -dt), 0, 1)
  const isCount = p.cell.x < 0.5
  return vec4(isCount ? stars : level, isCount ? crimeAt : chase, isCount ? changeAt : chopper, isCount ? kind : alarm)
})

// The newest press, the same all over: where it landed (x and y, as parts of the window) and
// how long ago (z).
const press = buffer({ scale: 0.02, float: 16, filter: 'nearest' }, p => {
  let atX = 0.5
  let atY = 0.5
  let age = 9
  for (const finger of pointers) {
    const isNewer = finger.down > 0.5 && finger.age < age
    atX = isNewer ? finger.at.x / size.x : atX
    atY = isNewer ? finger.at.y / size.y : atY
    age = isNewer ? finger.age : age
  }
  return vec4(atX + 0 * p.uv.x, atY, age, 1)
})

// Where the helicopter is. It swings across the bay and back, and flies in from the right, and
// out again, as it is called and sent home.
const copterX = (come: number, wide: number) => (0.58 + 0.36 * sin(time * 0.21 + 1.987) + 1.3 * (1 - come) * (1 - come)) * wide
const copterY = () => 0.735 + 0.035 * sin(time * 0.37)

const dusk = picture(p => {
  const wide = size.x / size.y
  const u = p.point.x / size.x
  const v = p.point.y / size.y
  const e = 0.45 / size.y
  const xa = u * wide
  const xl = (u - 0.165) * wide
  const xr = (1 - u) * wide
  const count = heat.at(vec2(0, 0))
  const eased = heat.at(vec2(1, 0))
  const hit = press.sample(vec2(0.5, 0.5))

  const here = city.sample(vec2(u, v))
  const own = clamp(here.w, 0, 1)
  const sea = clamp(-here.w, 0, 1)
  let r = here.x
  let g = here.y
  let b = here.z
  // Paint: a new color over what is there, where `m` is 1. Shine: light added to it.
  const paint = (m: number, cr: number, cg: number, cb: number) => {
    r = mix(r, cr, m)
    g = mix(g, cg, m)
    b = mix(b, cb, m)
  }
  const shine = (m: number, cr: number, cg: number, cb: number) => {
    r = lit(r, cr * m)
    g = lit(g, cg * m)
    b = lit(b, cb * m)
  }

  // The neon breathes, the hotel's word buzzes now and then, and the arrow's bulbs run.
  const buzz = (0.86 + 0.14 * sin(time * 2.3 + sin(time * 0.9) * 2)) * (hash(floor(time * 3), 5.1) > 0.94 && xr < 0.27 && v > 0.38 && v < 0.62 ? 0.6 : 1)
  const run = xl > 0.01 && xl < 0.125 && v > 0.56 && v < 0.585 ? 0.55 + 0.45 * smoothstep(0.35, 0.65, fract(xl / 0.05 - time * 0.8)) : 1
  const glowing = mix(1, buzz * run, smoothstep(0.8, 1, own))
  r = r * glowing
  g = g * glowing
  b = b * glowing

  // The bay shows the sky and the city upside down, in ripples that widen toward the viewer,
  // with the sun's light broken into glints down the middle of it.
  const depth = max(HORIZON - v, 0)
  const ripple = sin(v * 310 + time * 1.5 + xa * 5) * 0.0011 + sin(v * 118 - time * 1.1 + xa * 12) * 0.0019
  const up = city.sample(vec2(u + (ripple * (1 + depth * 16)) / wide, HORIZON + 0.004 + depth * 0.94))
  const chop = 0.5 + 0.5 * sin(v * 520 / (1 + depth * 5) + sin(xa * 23 + time * 0.9) * 2.4 + time * 1.3)
  const beyond = sea * smoothstep(0.2, 0.15, depth) * smoothstep(0.268, 0.29, xr)
  const mirror = beyond * (0.5 + 0.16 * chop)
  const upOwn = clamp(up.w, 0, 1)
  r = mix(r, up.x * 0.84 + 0.04, mirror) + beyond * upOwn * up.x * 0.35
  g = mix(g, up.y * 0.8 + 0.01, mirror) + beyond * upOwn * up.y * 0.35
  b = mix(b, up.z * 0.84 + 0.05, mirror) + beyond * upOwn * up.z * 0.35
  const path = exp(-((xl - SUN_X) * (xl - SUN_X)) / (0.0009 + depth * depth * 0.5))
  const glint = sea * path * smoothstep(0.25, 0.95, sin(v * 760 / (1 + depth * 7) + sin(xa * 41 + time * 1.2) * 2.6 + time * 1.6))
  r = lit(r, 0.85 * glint)
  g = lit(g, 0.66 * glint)
  b = lit(b, 0.36 * glint)

  // The lights on the causeway: headlamps one way and tail lamps the other, and the police. One
  // police car with a star, two with two, three with four; each shows a red lamp and a blue
  // one, taking turns once a second, and throws a little haze. The hotel hides them all.
  if (v > DECK - 0.03 && v < DECK + 0.06 && xr > 0.268) {
    const laneA = v - (DECK + 0.0115)
    const laneB = v - (DECK + 0.0135)
    const goA = (xa + time * 0.045) / 0.07
    const goB = (xa - time * 0.038) / 0.09
    const lampA = (fract(goA) - 0.5) * 0.07
    const lampB = (fract(goB) - 0.5) * 0.09
    const carA = (hash(floor(goA), 3.7) > 0.4 ? 1 : 0) * exp(-(lampA * lampA + laneA * laneA) / 0.0000042)
    const carB = (hash(floor(goB), 8.3) > 0.45 ? 1 : 0) * exp(-(lampB * lampB + laneB * laneB) / 0.0000042)
    shine(carA, 1, 0.92, 0.7)
    shine(carB, 1, 0.2, 0.2)
    for (let i = 0; i < 3; i++) {
      const on = clamp(eased.x - (i < 0.5 ? 0 : i < 1.5 ? 1 : 3), 0, 1)
      const at = fract(time * (0.047 + 0.012 * i) + i * 0.41) * (wide + 0.3) - 0.15
      const dx = xa - at
      const dy = v - (DECK + 0.013)
      const turn = sin(time * 6.2832 + i * 2.1)
      const red = on * smoothstep(-0.25, 0.65, turn)
      const blue = on * smoothstep(0.25, -0.65, turn)
      const lampR = exp(-((dx + 0.006) * (dx + 0.006) + dy * dy) / 0.00003)
      const lampL = exp(-((dx - 0.006) * (dx - 0.006) + dy * dy) / 0.00003)
      const haze = exp(-(dx * dx + dy * dy) / 0.0014) * 0.55
      shine(red * (lampR * 1.4 + haze), 1, 0.18, 0.1)
      shine(blue * (lampL * 1.5 + haze), 0.1, 0.3, 1)
    }
  }

  // Five stars: the skyline flushes red on one side and blue on the other, and they change over.
  const alarm = eased.w
  const flip = sin(time * 3.927) * sin(xa * 2.2 + 0.4)
  const over = alarm * exp(-((v - 0.43) * (v - 0.43)) / 0.016) * (1 - 0.6 * sea)
  r = lit(r, 0.6 * over * smoothstep(-0.2, 0.8, flip))
  b = lit(b, 0.66 * over * smoothstep(0.2, -0.8, flip))

  // The palms, swaying a little at the top.
  const sway = 0.0038 * sin(time * 0.8 + xa * 2.6) * smoothstep(0.4, 0.85, v)
  const palm = palms.sample(vec2(u + sway / wide, v)).x
  r = mix(r, 0.075, palm)
  g = mix(g, 0.028, palm)
  b = mix(b, 0.12, palm)

  // The road's cars.
  if (v < STRIP) {
    // A wheel: a dark tire, a pale ring or none, and a hubcap.
    const wheel = (x: number, y: number, big: number, ringed: number) => {
      const far = sqrt(x * x + y * y)
      paint(smoothstep(big + e, big - e, far), 0.05, 0.03, 0.08)
      paint(ringed * smoothstep(0.0022 + e, 0.0022 - e, abs(far - 0.0105)), 0.95, 0.9, 0.9)
      paint(smoothstep(0.0062 + e, 0.0062 - e, far), 0.78, 0.76, 0.84)
    }
    // The convertible: long and low, coral, with a tail fin, a raked windscreen, whitewall
    // tires, and someone at the wheel. It leans ahead when the stars are up.
    const lap = wide + 0.7
    const carX = mod(time * 0.125 + 0.115, lap) - 0.35 + 0.05 * clamp(eased.x, 0, 2)
    const cx = xa - carX
    const cy = v - 0.026
    paint(0.55 * exp(-(cx * cx) / 0.012 - ((cy + 0.004) * (cy + 0.004)) / 0.00008), 0, 0, 0)
    const lamps = cx > 0.1 ? exp(-(cx - 0.1) * 9) * exp(-((cy + 0.004) * (cy + 0.004)) / (0.00006 + (cx - 0.1) * 0.004)) : 0
    shine(lamps, 0.5, 0.42, 0.26)
    const body = pill(cx, cy - 0.027, 0.103, 0.0135, 0.008)
    const nose = cy - 0.0405 + 0.05 * max(cx - 0.035, 0)
    const fin = cy - 0.0405 - 0.36 * max(-0.064 - cx, 0)
    const shell = smoothstep(e, -e, body) * (cx > 0 ? smoothstep(e, -e, nose) : 1)
    const tail = (cx < -0.064 && cx > -0.103 && cy > 0.035 ? 1 : 0) * smoothstep(e, -e, fin)
    const top = clamp((cy - 0.014) / 0.027, 0, 1)
    paint(max(shell, tail), mix(0.7, 1, top), mix(0.14, 0.42, top), mix(0.26, 0.45, top))
    paint(box(cx, cy, -0.1, 0.1, 0.0255, 0.0275, e) * max(shell, tail), 1, 0.9, 0.86)
    paint(smoothstep(0.0019 + e, 0.0019 - e, dseg(cx, cy, 0.037, 0.04, 0.021, 0.064)), 0.8, 0.95, 1)
    const seats = max(box(cx, cy, -0.05, -0.036, 0.04, 0.05, e), box(cx, cy, -0.014, -0.001, 0.04, 0.053, e))
    const driver = max(disc(cx, cy, 0.003, 0.0585, 0.0078, e), box(cx, cy, -0.006, 0.012, 0.04, 0.05, e))
    paint(max(seats, driver), 0.09, 0.035, 0.13)
    wheel(cx + 0.064, cy - 0.012, 0.0165, 1)
    wheel(cx - 0.062, cy - 0.012, 0.0165, 1)
    paint(disc(cx, cy, 0.1, 0.03, 0.0045, e), 1, 0.95, 0.75)
    paint(box(cx, cy, -0.104, -0.099, 0.028, 0.04, e), 1, 0.15, 0.2)

    // The cruiser: black and white, a bar of lights on its roof, coming up from behind as the
    // chase builds and falling back when it is called off.
    const px = cx + 0.27 + 3.2 * (1 - eased.y) * (1 - eased.y)
    const spin = sin(time * 6.2832)
    const redOn = smoothstep(-0.25, 0.65, spin)
    const blueOn = smoothstep(0.25, -0.65, spin)
    const wash = exp(-(px * px) / 0.02 - ((cy - 0.03) * (cy - 0.03)) / 0.003) * 0.3
    shine(wash * redOn, 1, 0, 0)
    shine(wash * blueOn, 0, 0, 1)
    paint(0.55 * exp(-(px * px) / 0.011 - ((cy + 0.004) * (cy + 0.004)) / 0.00008), 0, 0, 0)
    const hull = smoothstep(e, -e, pill(px, cy - 0.026, 0.098, 0.0135, 0.007))
    const roof = smoothstep(e, -e, pill(px + 0.008, cy - 0.05, 0.043, 0.0125, 0.008))
    paint(max(hull, roof), 0.07, 0.06, 0.12)
    paint(box(px, cy, -0.045, 0.03, 0.016, 0.0385, e), 0.93, 0.9, 0.95)
    paint(max(box(px, cy, -0.042, -0.012, 0.042, 0.058, e), box(px, cy, -0.008, 0.028, 0.042, 0.058, e)), 0.35, 0.3, 0.55)
    wheel(px + 0.06, cy - 0.012, 0.0158, 0)
    wheel(px - 0.06, cy - 0.012, 0.0158, 0)
    paint(box(px, cy, -0.02, -0.004, 0.0625, 0.0695, e), 0.3 + 0.7 * redOn, 0.08, 0.12)
    paint(box(px, cy, -0.004, 0.012, 0.0625, 0.0695, e), 0.1, 0.2 + 0.3 * blueOn, 0.35 + 0.65 * blueOn)
    shine(redOn * exp(-((px + 0.012) * (px + 0.012) + (cy - 0.066) * (cy - 0.066)) / 0.00012), 1, 0, 0)
    shine(blueOn * exp(-((px - 0.004) * (px - 0.004) + (cy - 0.066) * (cy - 0.066)) / 0.00012), 0, 0.3, 1)
    paint(disc(px, cy, 0.096, 0.03, 0.004, e), 1, 0.96, 0.85)
  }

  // The helicopter's searchlight, sweeping the water, and the helicopter in its band of sky.
  const come = eased.z
  const hx = copterX(come, wide)
  const hy = copterY()
  if (v > 0.15 && v < SKY_LOW + SKY_TALL) {
    const aimX = hx + 0.17 * sin(time * 0.53)
    const aimY = 0.215 + 0.035 * sin(time * 0.31)
    const bx = aimX - hx
    const by = aimY - (hy - 0.013)
    const long = sqrt(bx * bx + by * by)
    const along = ((xa - hx) * bx + (v - hy + 0.013) * by) / long
    const aside = abs(((xa - hx) * by - (v - hy + 0.013) * bx) / long)
    const width = 0.004 + 0.075 * clamp(along / long, 0, 1)
    const beam = smoothstep(0, 0.02, along) * smoothstep(long * 1.02, long * 0.92, along) * smoothstep(width, width * 0.25, aside) * (0.2 + 0.14 * (1 - along / long))
    const sx = (xa - aimX) / 0.085
    const sy = (v - aimY) / 0.02
    const spot = exp(-(sx * sx + sy * sy) * 1.4) * (0.35 + 0.3 * sea)
    shine(come * (beam + spot), 0.85, 0.93, 1)
  }
  if (v > SKY_LOW && v < SKY_LOW + SKY_TALL) {
    // It faces the way it flies: left on the way in, right on the way out, and the way it swings.
    const turned = mix(count.x > 2.5 ? -1 : 1, clamp(cos(time * 0.21 + 1.987) * 6, -1, 1), smoothstep(0.9, 1, come))
    const facing = abs(turned) < 0.25 ? (turned < 0 ? -0.25 : 0.25) : turned
    const lx = (xa - hx) / facing
    const ly = v - hy
    const pod = smoothstep(e, -e, pill(lx - 0.004, ly, 0.021, 0.0115, 0.011))
    const boom = smoothstep(0.0026 + e, 0.0026 - e, dseg(lx, ly, -0.012, 0.003, -0.058, 0.007))
    const rudder = smoothstep(0.0022 + e, 0.0022 - e, dseg(lx, ly, -0.056, 0.004, -0.063, 0.02))
    const mast = box(lx, ly, 0.001, 0.005, 0.011, 0.019, e)
    const skid = max(smoothstep(0.0013 + e, 0.0013 - e, dseg(lx, ly, -0.016, -0.017, 0.022, -0.017)), max(box(lx, ly, -0.009, -0.007, -0.017, -0.01, e), box(lx, ly, 0.012, 0.014, -0.017, -0.01, e)))
    const blades = 0.5 * smoothstep(1, 0.6, abs(lx - 0.003) / 0.056) * smoothstep(0.0016 + e, 0.0016 - e, abs(ly - 0.0195))
    const rotor = 0.5 * smoothstep(0.0075 + e, 0.0075 - e, sqrt((lx + 0.0635) * (lx + 0.0635) + (ly - 0.02) * (ly - 0.02)))
    paint(max(blades, rotor), 0.1, 0.04, 0.14)
    paint(max(max(pod, boom), max(max(rudder, mast), skid)), 0.07, 0.03, 0.12)
    paint(box(lx, ly, 0.008, 0.022, -0.002, 0.008, e) * pod, 0.95, 0.6, 0.5)
    shine((fract(time * 0.8) < 0.3 ? 1 : 0) * exp(-((lx + 0.004) * (lx + 0.004) + (ly + 0.012) * (ly + 0.012)) / 0.000012), 1, 0.15, 0.15)
  }

  // A press sends one ring out from where it landed.
  const ringX = (u - hit.x) * wide
  const ringY = v - hit.y
  const reach = sqrt(ringX * ringX + ringY * ringY) - hit.z * 0.42
  const ring = (hit.z < 0.9 ? 1 : 0) * (1 - hit.z / 0.9) * exp(-(reach * reach) / 0.00012)
  r = lit(r, ring)
  g = lit(g, 0.55 * ring)
  b = lit(b, 0.8 * ring)

  // The stars: outlines until they are lit, white and gold with a glow when they are. The
  // newest one jumps as it lights, and the last one blinks slowly before it goes out.
  const row = (STAR_X + STAR_STEP * 0.5 - xr) / STAR_STEP
  if (row > -0.5 && row < 5.5 && abs(v - STAR_Y) < STAR_STEP) {
    const nth = clamp(floor(row), 0, 4)
    const since = time - count.z
    const isNewest = nth > count.x - 1.5 && nth < count.x - 0.5 ? 1 : 0
    const jump = count.w > 1.5 && count.w < 2.5 ? isNewest * exp(-since * 5) : 0
    const left = max(count.y + COOL, count.z + DROP) - time
    const fade = left < 4.5 ? isNewest * (0.5 - 0.5 * cos(left * 6.2832 * 1.1)) * 0.75 : 0
    const big = STAR_R * (1 + 0.45 * jump)
    const starX = (row - nth - 0.5) * STAR_STEP
    const starY = v - STAR_Y - 0.001
    const inside = star(starX / big, starY / big) * big
    const isLit = (nth < count.x - 0.5 ? 1 : 0) * (1 - fade)
    const halo = isLit * exp(-(starX * starX + starY * starY) / (big * big * 0.9)) * 0.5
    r = lit(r, halo)
    g = lit(g, 0.72 * halo)
    b = lit(b, 0.35 * halo)
    const fill = smoothstep(-e, e, inside)
    const line = smoothstep(0.0016 + e, 0.0016 - e, abs(inside - 0.0012))
    r = mix(mix(r, 0.1, 0.5 * fill * (1 - isLit)), 1, max(fill * isLit, line * 0.85))
    g = mix(mix(g, 0.04, 0.5 * fill * (1 - isLit)), mix(0.97, 0.9, isLit), max(fill * isLit, line * 0.85))
    b = mix(mix(b, 0.16, 0.5 * fill * (1 - isLit)), mix(1, 0.62, isLit), max(fill * isLit, line * 0.85))
  }

  // Calm behind the chat and under the sidebar, and a little dark in the corners.
  const quiet = smoothstep(0.26, 0.41, u) * smoothstep(0.875, 0.8, u)
  const calm = (1 - 0.74 * quiet) * (1 - 0.5 * smoothstep(0.2, 0.14, u))
  const ex = u - 0.5
  const ey = v - 0.5
  const frame = calm * (1 - 0.3 * (ex * ex + ey * ey))
  return vec4(clamp(r * frame, 0, 1), clamp(g * frame, 0, 1), clamp((b + 0.03 * quiet) * frame, 0, 1), 1)
})

export default shader({ fps: 30, passes: [city, palms, heat, press, dusk] })
