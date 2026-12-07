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
    (count, skipped, blank) => 100 * count + skipped + blank,
    (count, skipped, blank) => count * (total + 1) + skipped + blank,
  ]
  // A column is paper when every pixel is under 2:1 from its capture's paper.
  // Rows that are ink across the full width of their capture are ignored.
  const paperColumn = (img, x) => {
    const paper = paperOf(img)
    const isInk = (px, y) => contrast(pixel(img, px, y), paper) >= 2
    return Array.from({ length: img.height }, (_, y) => y).every(
      (y) =>
        Array.from({ length: img.width }, (_, px) => px).every((px) =>
          isInk(px, y),
        ) || !isInk(x, y),
    )
  }
  const narrowPaper = Array.from({ length: narrow.width }, (_, i) =>
    paperColumn(narrow, i),
  )
  const widePaper = Array.from({ length: wide.width }, (_, j) =>
    paperColumn(wide, j),
  )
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
      return { up, down, paper: narrowPaper[i] && widePaper[j] }
    }),
  )
  const best = [null, null]
  for (const columns of subsets(wide.width, narrow.width)) {
    for (let r = differ ? 0 : h; r <= h; r += 1) {
      let count = 0
      let skipped = 0
      let blank = 0
      columns.forEach((j, i) => {
        const { up, down, paper } = columnCosts[i][j]
        const c = up[r][0] + down[r][0]
        const s = up[r][1] + down[r][1]
        count += c
        skipped += s
        if (paper && c === 0 && s === 0) blank += h
      })
      keys.forEach((key, m) => {
        if (
          best[m] === null ||
          key(count, skipped, blank) <
            key(best[m].count, best[m].skipped, best[m].blank)
        ) {
          best[m] = { count, skipped, blank }
        }
      })
    }
  }
  return best.map((value) => ({
    ...value,
    pixels: total - value.skipped - value.blank,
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

test('a small ink difference in a mostly paper wide region is enough', () => {
  // 300 columns of 20 rows: 6000 positions, so 1 % is 60 pixels. Ink fills a
  // 5 by 10 block (50 pixels) of the narrow capture and none of the wide
  // one's: 50 differ, under 1 % of 6000 but over 1 % of the 1000 positions
  // left once the 250 paper columns are out.
  const h = 20
  const narrow = image(300, h, (x, y) => (x < 5 && y < 10 ? INK : WHITE))
  const wide = image(303, h, () => WHITE)
  const [a, b] = bestAlignments(narrow, wide, 'colour')
  for (const measure of [a, b]) {
    assert.equal(measure.count, 50)
    assert.equal(measure.skipped, 0)
    assert.equal(measure.total, 6000)
    assert.equal(measure.blank, 295 * h)
    assert.equal(measure.pixels, 6000 - 295 * h)
  }
  const verdict = judgePair([a, b], 'colour', 'a and b', 'light')
  assert.deepEqual(verdict, { faults: [], unclear: [] })
})

test('a colour-only pair is still not enough', () => {
  // Same size and no paper column: both captures are one inked colour on
  // paper, only the ink colour changes, so no pixel differs by kind.
  const h = 20
  const make = (ink) => image(300, h, (x) => (x < 5 ? ink : WHITE))
  const [a, b] = bestAlignments(make(INK), make(BLACK), 'colour')
  // The 295 paper columns leave the area and the 5 inked ones stay in it:
  // the floor alone does not decide the verdict, the measure is pinned too.
  for (const measure of [a, b]) {
    assert.deepEqual(measure, {
      count: 0,
      pixels: 5 * h,
      skipped: 0,
      blank: 295 * h,
      total: 300 * h,
    })
  }
  assert.deepEqual(judgePair([a, b], 'colour', 'a and b', 'light'), {
    faults: ['regions a and b differ only in colour'],
    unclear: [],
  })
})

test('in forced mode two paper columns at 3:1 or more are not blank', () => {
  const dark = [0, 0, 0]
  const white = image(20, 10, () => WHITE)
  const black = image(20, 10, () => dark)
  // Each is all paper of its own, but they differ at 3:1 pixel by pixel.
  const [a, b] = bestAlignments(white, black, 'forced')
  for (const measure of [a, b]) {
    assert.equal(measure.blank, 0)
    assert.equal(measure.count, 200)
    assert.equal(measure.pixels, 200)
  }
  // Under 3:1 the cells hold no difference and are all blank.
  const [c] = bestAlignments(
    white,
    image(20, 10, () => [250, 250, 250]),
    'forced',
  )
  assert.equal(c.blank, 200)
  assert.equal(c.count, 0)
})

/** A column of one kind, plus a full-width ink row at row `rule` when given. */
function withRule(columnAt, rule) {
  return (x, y) => (y === rule ? INK : columnAt(x, y))
}

test('bestAlignments matches the search on images with full-width rows', () => {
  const random = prng(4242)
  for (const mode of ['colour', 'forced']) {
    for (let trial = 0; trial < 80; trial += 1) {
      const w = 2 + Math.floor(random() * 3)
      const d = Math.floor(random() * 4)
      const h = 3 + Math.floor(random() * 3)
      const dH = Math.floor(random() * 2)
      const make = (width, height) => {
        const columns = Array.from({ length: width }, () =>
          structuredColumn(random, height),
        )
        const rules = new Set()
        for (let y = 0; y < height; y += 1) if (random() < 0.4) rules.add(y)
        return image(width, height, (x, y) =>
          rules.has(y) ? (random() < 0.8 ? INK : BLACK) : columns[x](y),
        )
      }
      const small = make(w, h + (random() < 0.5 ? dH : 0))
      const large = make(w + d, h)
      const [x, y] = random() < 0.5 ? [small, large] : [large, small]
      assert.deepEqual(
        bestAlignments(x, y, mode),
        bruteForce(x, y, mode),
        `${mode} trial ${trial}`,
      )
    }
  }
})

test('a matching full-width row does not stop the columns being blank', () => {
  // As the mostly paper case, plus a 1 px ink row at the bottom of both.
  const h = 20
  const narrow = image(
    300,
    h,
    withRule((x, y) => (x < 5 && y < 10 ? INK : WHITE), h - 1),
  )
  const wide = image(
    303,
    h,
    withRule(() => WHITE, h - 1),
  )
  const [a, b] = bestAlignments(narrow, wide, 'colour')
  for (const measure of [a, b]) {
    assert.equal(measure.count, 50)
    assert.equal(measure.skipped, 0)
    assert.equal(measure.total, 6000)
    assert.equal(measure.blank, 295 * h)
    assert.equal(measure.pixels, 6000 - 295 * h)
  }
  assert.deepEqual(judgePair([a, b], 'colour', 'a and b', 'light'), {
    faults: [],
    unclear: [],
  })
})

test('a full-width row in only one capture leaves no column blank there', () => {
  const h = 20
  const plain = image(300, h, () => WHITE)
  const ruled = image(
    303,
    h,
    withRule(() => WHITE, h - 1),
  )
  const [a, b] = bestAlignments(plain, ruled, 'colour')
  for (const measure of [a, b]) {
    // Every column pair differs in its last row, so none is blank.
    assert.equal(measure.blank, 0)
    assert.equal(measure.count, 300)
    assert.equal(measure.pixels, 6000)
  }
})

test('a row that moves is not blank where the rows differ', () => {
  const h = 20
  const at = (rule) =>
    image(
      300,
      h,
      withRule(() => WHITE, rule),
    )
  const [a, b] = bestAlignments(at(h - 1), at(h - 3), 'colour')
  for (const measure of [a, b]) {
    assert.equal(measure.blank, 0)
    assert.equal(measure.count, 600)
  }
})

test('in forced mode a full-width rule differing by 3:1 is not blank', () => {
  const h = 20
  const make = (rule) => image(300, h, (x, y) => (y === h - 1 ? rule : WHITE))
  const [a, b] = bestAlignments(make(BLACK), make([200, 200, 200]), 'forced')
  for (const measure of [a, b]) {
    assert.equal(measure.blank, 0)
    assert.equal(measure.count, 300)
  }
})

test('a colour-only pair with a matching rule row is still not enough', () => {
  const h = 20
  const make = (ink) =>
    image(300, h, (x, y) => (y === h - 1 || x < 5 ? ink : WHITE))
  const [a, b] = bestAlignments(make(INK), make(BLACK), 'colour')
  // The 295 paper columns leave the area and the 5 inked ones stay in it:
  // the floor alone does not decide the verdict, the measure is pinned too.
  for (const measure of [a, b]) {
    assert.deepEqual(measure, {
      count: 0,
      pixels: 5 * h,
      skipped: 0,
      blank: 295 * h,
      total: 300 * h,
    })
  }
  assert.deepEqual(judgePair([a, b], 'colour', 'a and b', 'light'), {
    faults: ['regions a and b differ only in colour'],
    unclear: [],
  })
})
