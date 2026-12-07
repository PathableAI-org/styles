import assert from 'node:assert/strict'
import test from 'node:test'

import { bestAlignments, contrast, judgePair } from './claims-visual.mjs'

const WHITE = [255, 255, 255]
const BLACK = [0, 0, 0]
const GREY = [170, 170, 170]
const MID = [119, 119, 119]
const INK = [27, 27, 27]

/** A small deterministic generator (mulberry32). */
function prng(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

/** An RGBA image whose pixel (x, y) is `colourAt(x, y)`. */
function image(width, height, colourAt) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = colourAt(x, y)
      data.set([r, g, b, 255], (y * width + x) * 4)
    }
  }
  return { width, height, data }
}

const pixel = (img, x, y) => {
  const i = (y * img.width + x) * 4
  return [img.data[i], img.data[i + 1], img.data[i + 2]]
}

/** The most common colour, the first reached in raster order on a tie. */
function paperOf(img) {
  const counts = new Map()
  for (let y = 0; y < img.height; y += 1) {
    for (let x = 0; x < img.width; x += 1) {
      const key = pixel(img, x, y).join(',')
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  }
  let best = 0
  let paper = null
  for (const [key, count] of counts) {
    if (count > best) {
      best = count
      paper = key
    }
  }
  return paper.split(',').map(Number)
}

/** 0 same, 1 different, 2 left out: the rule of the runner, written afresh. */
function compareAt(a, b, mode) {
  const paperA = paperOf(a)
  const paperB = paperOf(b)
  const kind = (ratio) => (ratio >= 3 ? 'ink' : ratio < 2 ? 'paper' : 'unsure')
  return (ax, ay, bx, by) => {
    const pa = pixel(a, ax, ay)
    const pb = pixel(b, bx, by)
    if (mode === 'forced') return contrast(pa, pb) >= 3 ? 1 : 0
    const ka = kind(contrast(pa, paperA))
    const kb = kind(contrast(pb, paperB))
    if (ka === 'unsure' || kb === 'unsure') return 2
    return ka !== kb ? 1 : 0
  }
}

/** Every way to pick `n` of `m` columns, in order. */
function subsets(m, n, from = 0) {
  if (n === 0) return [[]]
  const out = []
  for (let j = from; j <= m - n; j += 1) {
    for (const rest of subsets(m, n - 1, j + 1)) out.push([j, ...rest])
  }
  return out
}

/** The least of each measure over every column subset and dropped row. */
function bruteForce(a, b, mode) {
  const [narrow, wide] = a.width <= b.width ? [a, b] : [b, a]
  const h = Math.min(a.height, b.height)
  const narrowTall = narrow.height > wide.height
  const differ = narrow.height !== wide.height
  const compare = compareAt(narrow, wide, mode)
  const total = narrow.width * h
  const keys = [
    (count, skipped) => 100 * count + skipped,
    (count, skipped) => count * (total + 1) + skipped,
  ]
  // For a narrow column i and a wide column j: the rows of each outcome above
  // each row r (unshifted) and from r down (shifted by one row).
  const columnCosts = Array.from({ length: narrow.width }, (_, i) =>
    Array.from({ length: wide.width }, (_, j) => {
      const up = [[0, 0]]
      const down = Array(h + 1).fill(null)
      down[h] = [0, 0]
      const tally = (v, [c, s]) => [
        c + (v === 1 ? 1 : 0),
        s + (v === 2 ? 1 : 0),
      ]
      for (let y = 0; y < h; y += 1) {
        up.push(tally(compare(i, y, j, y), up[y]))
      }
      for (let y = h - 1; y >= 0; y -= 1) {
        const v = narrowTall ? compare(i, y + 1, j, y) : compare(i, y, j, y + 1)
        down[y] = differ ? tally(v, down[y + 1]) : [0, 0]
      }
      return { up, down }
    }),
  )
  const best = [null, null]
  for (const columns of subsets(wide.width, narrow.width)) {
    for (let r = differ ? 0 : h; r <= h; r += 1) {
      let count = 0
      let skipped = 0
      columns.forEach((j, i) => {
        const { up, down } = columnCosts[i][j]
        count += up[r][0] + down[r][0]
        skipped += up[r][1] + down[r][1]
      })
      keys.forEach((key, m) => {
        if (
          best[m] === null ||
          key(count, skipped) < key(best[m].count, best[m].skipped)
        ) {
          best[m] = { count, skipped }
        }
      })
    }
  }
  return best.map((value) => ({
    ...value,
    pixels: total - value.skipped,
    total,
  }))
}

test('bestAlignments finds the same optima as a search of every alignment', () => {
  const random = prng(20240607)
  const palette = [WHITE, WHITE, WHITE, BLACK, GREY, MID]
  const draw = () => palette[Math.floor(random() * palette.length)]
  for (const mode of ['colour', 'forced']) {
    for (let trial = 0; trial < 150; trial += 1) {
      const wA = 2 + Math.floor(random() * 3)
      const dW = Math.floor(random() * 4)
      const hA = 2 + Math.floor(random() * 3)
      const dH = Math.floor(random() * 2)
      const small = image(wA, hA, draw)
      const large = image(wA + dW, hA + dH, draw)
      // Either region first, and either one the taller.
      const flip = random() < 0.5
      const swapHeight = random() < 0.5 && dH === 1
      const first = swapHeight ? image(wA, hA + dH, draw) : small
      const second = swapHeight ? image(wA + dW, hA, draw) : large
      const [x, y] = flip ? [second, first] : [first, second]
      const got = bestAlignments(x, y, mode)
      const want = bruteForce(x, y, mode)
      assert.equal(got.length, 2)
      got.forEach((value, m) => {
        assert.deepEqual(
          value,
          want[m],
          `${mode} trial ${trial} measure ${m === 0 ? 'A' : 'B'}`,
        )
      })
    }
  }
})

// A white region against a wider one with a grey (ambiguous) column and
// columns of one ink pixel each. Dropping the grey column leaves every ink
// pixel but no ambiguous position; dropping an ink column removes one ink
// pixel but leaves the grey column's 200 ambiguous positions.
test('the two measures can choose different alignments', () => {
  const w = 10
  const h = 200
  const narrow = image(w, h, () => WHITE)
  const wide = image(w + 1, h, (x, y) =>
    x === 4 ? GREY : y === 0 ? INK : WHITE,
  )
  const [byWeighted, byCount] = bestAlignments(narrow, wide, 'colour')
  assert.deepEqual(
    { count: byWeighted.count, skipped: byWeighted.skipped },
    { count: 10, skipped: 0 },
  )
  assert.deepEqual(
    { count: byCount.count, skipped: byCount.skipped },
    { count: 9, skipped: 200 },
  )
  assert.equal(byWeighted.total, w * h)
  assert.equal(byCount.pixels, w * h - 200)
})

/** A column of one kind: all grey, all paper, or paper with a few ink pixels. */
function structuredColumn(random, height) {
  const kind = Math.floor(random() * 3)
  if (kind === 0) return () => GREY
  if (kind === 1) return () => WHITE
  const rows = new Set()
  const n = 1 + Math.floor(random() * 3)
  for (let i = 0; i < n; i += 1) rows.add(Math.floor(random() * height))
  return (y) => (rows.has(y) ? INK : WHITE)
}

test('bestAlignments matches the search on tall column-structured images', () => {
  const random = prng(99)
  for (const mode of ['colour', 'forced']) {
    for (let trial = 0; trial < 60; trial += 1) {
      const w = 2 + Math.floor(random() * 3)
      const d = Math.floor(random() * 4)
      const h = 101 + Math.floor(random() * 120)
      const dH = Math.floor(random() * 2)
      const make = (width, height) => {
        const columns = Array.from({ length: width }, () =>
          structuredColumn(random, height),
        )
        return image(width, height, (x, y) => columns[x](y))
      }
      const small = make(w, h + (random() < 0.5 ? dH : 0))
      const large = make(w + d, h)
      const [x, y] = random() < 0.5 ? [small, large] : [large, small]
      const got = bestAlignments(x, y, mode)
      assert.deepEqual(got, bruteForce(x, y, mode), `${mode} trial ${trial}`)
    }
  }
})

// A white region against a wider one with one grey column of `grey` rows and
// ten columns of two ink pixels each. Dropping the grey column removes `grey`
// left-out positions; dropping an ink column removes 2 differing pixels,
// worth 200 left-out positions at the weight of 100.
const weighed = (grey) => {
  const h = 201
  const narrow = image(10, h, () => WHITE)
  const wide = image(11, h, (x, y) =>
    x === 4 ? (y < grey ? GREY : WHITE) : y < 2 ? INK : WHITE,
  )
  return bestAlignments(narrow, wide, 'colour')[0]
}

test('measure A weighs a differing pixel as 100 left-out positions', () => {
  // 201 left out outweighs 2 pixels (200): the grey column goes.
  const above = weighed(201)
  assert.deepEqual(
    { count: above.count, skipped: above.skipped },
    { count: 20, skipped: 0 },
  )
  // 199 left out does not: an ink column goes and the grey one stays.
  const below = weighed(199)
  assert.deepEqual(
    { count: below.count, skipped: below.skipped },
    { count: 18, skipped: 199 },
  )
})

test('judgePair combines the two measures', () => {
  const total = 1000
  const pass = { count: 50, pixels: 1000, skipped: 0, total }
  const same = { count: 3, pixels: 1000, skipped: 0, total }
  const unsure = { count: 50, pixels: 800, skipped: 200, total }
  const names = 'a and b'
  const colour = `regions ${names} differ only in colour`
  const tooMany = `regions ${names}: too many pixels lie between ink and paper (200 of 1000), so they cannot be compared`
  const judge = (x, y, mode = 'colour') =>
    judgePair([x, y], mode, names, 'light')
  assert.deepEqual(judge(same, unsure), { faults: [colour], unclear: [] })
  assert.deepEqual(judge(unsure, pass), { faults: [], unclear: [tooMany] })
  assert.deepEqual(judge(pass, same), { faults: [colour], unclear: [] })
  assert.deepEqual(judge(pass, pass), { faults: [], unclear: [] })
  assert.deepEqual(judge(same, same), { faults: [colour], unclear: [] })
  assert.deepEqual(judge(same, unsure, 'forced'), {
    faults: [`regions ${names} look the same in the light palette`],
    unclear: [],
  })
})
