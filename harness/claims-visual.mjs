/**
 * The checks of the six visual accessibility claim families (text contrast,
 * non-text contrast, colour not alone, focus visible, forced colours and
 * reduced motion), imported by claims.mjs. docs/testing/accessibility-claims.md
 * owns the pass rules; this module implements them.
 *
 * Computed style is read in the page wherever it gives the answer. Where it
 * cannot, rendered pixels are measured: the page is captured at a device scale
 * factor of 1, decoded here with node:zlib and compared in the WCAG 2.x
 * contrast ratio. A colour or region the checks cannot resolve is
 * indeterminate; nothing is taken on the page's word.
 */

import { Buffer } from 'node:buffer'
import { inflateSync } from 'node:zlib'

import { TEXT_ENTRY_FIELD } from '@pathableai/component-docs/claims-declaration'

/** The families this module checks. */
export const VISUAL_FAMILIES = [
  'text-contrast',
  'non-text-contrast',
  'colour-alone',
  'focus-visible',
  'forced-colours',
  'reduced-motion',
]

/** The system colours a forced-colours palette is reported by. */
export const PALETTE_COLOURS = [
  'Canvas',
  'CanvasText',
  'LinkText',
  'VisitedText',
  'ActiveText',
  'ButtonFace',
  'ButtonText',
  'ButtonBorder',
  'Field',
  'FieldText',
  'Highlight',
  'HighlightText',
  'SelectedItem',
  'SelectedItemText',
  'Mark',
  'MarkText',
  'GrayText',
  'AccentColor',
  'AccentColorText',
]

// --- Colour maths -----------------------------------------------------------

const linear = (value) => {
  const c = value / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const LINEAR = Array.from({ length: 256 }, (_, value) => linear(value))
const lin = (value) => (Number.isInteger(value) ? LINEAR[value] : linear(value))

/** WCAG 2.x relative luminance of `[r, g, b]` (0 to 255 each). */
export const luminance = ([r, g, b]) =>
  0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)

const ratioOfLuminances = (a, b) =>
  (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

/** The WCAG contrast ratio of two opaque colours; never rounded. */
export const contrast = (a, b) => ratioOfLuminances(luminance(a), luminance(b))

/** `[r, g, b, alpha 0 to 1]` over an opaque `[r, g, b]`. */
export const over = ([r, g, b, a], [br, bg, bb]) => [
  r * a + br * (1 - a),
  g * a + bg * (1 - a),
  b * a + bb * (1 - a),
]

/** The `rgb()` or `rgba()` text of a canvas reading `[r, g, b, alpha 0-255]`. */
export const rgbText = ([r, g, b, a]) =>
  a === 255
    ? `rgb(${r}, ${g}, ${b})`
    : `rgba(${r}, ${g}, ${b}, ${+(a / 255).toFixed(3)})`

const roundedText = ([r, g, b]) =>
  `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`

// --- Pixels -------------------------------------------------------------------

/** Decodes an 8-bit, non-interlaced RGB or RGBA PNG into `{ width, height, data }`. */
export function decodePng(buffer) {
  let offset = 8
  let header = null
  const parts = []
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const kind = buffer.toString('ascii', offset + 4, offset + 8)
    const body = buffer.subarray(offset + 8, offset + 8 + length)
    if (kind === 'IHDR') {
      header = {
        width: body.readUInt32BE(0),
        height: body.readUInt32BE(4),
        depth: body[8],
        type: body[9],
        interlace: body[12],
      }
    } else if (kind === 'IDAT') {
      parts.push(body)
    } else if (kind === 'IEND') {
      break
    }
    offset += length + 12
  }
  if (
    !header ||
    header.depth !== 8 ||
    (header.type !== 2 && header.type !== 6) ||
    header.interlace !== 0
  ) {
    throw new Error('the screenshot is not an 8-bit RGB or RGBA PNG')
  }
  const { width, height, type } = header
  const bpp = type === 6 ? 4 : 3
  const stride = width * bpp
  const raw = inflateSync(Buffer.concat(parts))
  const data = new Uint8Array(width * height * 4)
  let previous = new Uint8Array(stride)
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)]
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    const current = new Uint8Array(stride)
    for (let i = 0; i < stride; i += 1) {
      const left = i >= bpp ? current[i - bpp] : 0
      const up = previous[i]
      const upLeft = i >= bpp ? previous[i - bpp] : 0
      let predicted = 0
      if (filter === 1) predicted = left
      else if (filter === 2) predicted = up
      else if (filter === 3) predicted = (left + up) >> 1
      else if (filter === 4) {
        const p = left + up - upLeft
        const pa = Math.abs(p - left)
        const pb = Math.abs(p - up)
        const pc = Math.abs(p - upLeft)
        predicted = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft
      }
      current[i] = (line[i] + predicted) & 255
    }
    for (let x = 0; x < width; x += 1) {
      const to = (y * width + x) * 4
      data[to] = current[x * bpp]
      data[to + 1] = current[x * bpp + 1]
      data[to + 2] = current[x * bpp + 2]
      data[to + 3] = bpp === 4 ? current[x * bpp + 3] : 255
    }
    previous = current
  }
  return { width, height, data }
}

/** The offset of a pixel in an image's data, or -1 outside the image. */
const at = (image, x, y) =>
  x >= 0 && y >= 0 && x < image.width && y < image.height
    ? (y * image.width + x) * 4
    : -1

const lumAt = (data, i) =>
  0.2126 * LINEAR[data[i]] +
  0.7152 * LINEAR[data[i + 1]] +
  0.0722 * LINEAR[data[i + 2]]

/** Whether two pixels (image, x, y) differ by at least 3:1; false outside either. */
function differs(a, b, x, y) {
  const i = at(a, x, y)
  const j = at(b, x, y)
  if (i < 0 || j < 0) return false
  return ratioOfLuminances(lumAt(a.data, i), lumAt(b.data, j)) >= 3
}

/** A box grown by `by` px on every side, rounded outward to whole px. */
const grown = (box, by) => ({
  left: Math.floor(box.x - by),
  top: Math.floor(box.y - by),
  right: Math.ceil(box.x + box.w + by),
  bottom: Math.ceil(box.y + box.h + by),
})

/** How many pixels of `area` differ by at least 3:1 between two images. */
function countDifferent(a, b, area) {
  let count = 0
  for (let y = area.top; y < area.bottom; y += 1) {
    for (let x = area.left; x < area.right; x += 1) {
      if (differs(a, b, x, y)) count += 1
    }
  }
  return count
}

const insideImage = (image, area) =>
  area.left >= 0 &&
  area.top >= 0 &&
  area.right <= image.width &&
  area.bottom <= image.height

/** The pixels of `area` as an image of their own. */
function crop(image, area) {
  const width = area.right - area.left
  const height = area.bottom - area.top
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    const from = at(image, area.left, area.top + y)
    data.set(image.data.subarray(from, from + width * 4), y * width * 4)
  }
  return { width, height, data }
}

/** The share of the compared area that must differ for two captures to differ. */
const ENOUGH_FRACTION = 0.01

/** The enough-pixels rule: at least 4 and at least 1% of the area. */
const enough = (count, pixels) => count >= Math.max(4, ENOUGH_FRACTION * pixels)

// --- In-page code -------------------------------------------------------------

/** In page: records every transition and animation that starts, from now on. */
export function installRecorder() {
  const seen = new Set()
  window.__recorded = seen
  const record = () => {
    for (const animation of document.getAnimations()) seen.add(animation)
  }
  for (const type of ['transitionrun', 'animationstart']) {
    document.addEventListener(type, record, true)
  }
}

/** In page: installs window.__visual after the claims helpers. */
export function installVisual() {
  const visual = {}
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  const context = canvas.getContext('2d', { willReadFrequently: true })
  const read = (css, sentinel) => {
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = sentinel
    context.fillStyle = css
    context.fillRect(0, 0, 1, 1)
    return [...context.getImageData(0, 0, 1, 1).data]
  }
  // Any CSS colour syntax works; a colour the canvas rejects reads as the
  // sentinel, so two different sentinels give two different readings.
  visual.colour = (css) => {
    const first = read(css, '#010203')
    const second = read(css, '#fdfcfb')
    return first.every((value, index) => value === second[index]) ? first : null
  }
  visual.box = (rect) => ({
    x: rect.left + window.scrollX,
    y: rect.top + window.scrollY,
    w: rect.width,
    h: rect.height,
  })
  // The box a pointer aims at for an element: its own when it is on the page
  // and larger than 1 px, else the largest on-page label's, else null.
  visual.aimRect = (el) => {
    const usable = (node) => {
      const rect = node.getBoundingClientRect()
      return (
        (rect.width > 1 || rect.height > 1) && !window.__claims.offPage(node)
      )
    }
    if (usable(el)) return { node: el, rect: el.getBoundingClientRect() }
    let best = null
    for (const label of el.labels ?? []) {
      if (!usable(label)) continue
      const rect = label.getBoundingClientRect()
      if (
        !best ||
        rect.width * rect.height > best.rect.width * best.rect.height
      )
        best = { node: label, rect }
    }
    return best
  }
  // The text a form control displays, or null when it shows none. Inputs of
  // type hidden, checkbox, radio, range, image, file and color draw no text.
  // The text is trimmed; whitespace-only counts as none, and a non-empty
  // value hides the placeholder as in Chromium.
  visual.optionLabel = (option) =>
    option.getAttribute('label')?.trim() || option.text.trim()
  visual.shownText = (el) => {
    const optionLabel = visual.optionLabel
    let text
    let isPlaceholder = false
    let isListBox = false
    if (el.localName === 'select') {
      isListBox = el.multiple || el.size > 1
      text = isListBox
        ? [...el.options].map(optionLabel).join(' ')
        : el.selectedOptions[0]
          ? optionLabel(el.selectedOptions[0])
          : ''
    } else if (
      el.matches(
        'textarea, input:not([type=hidden],[type=checkbox],[type=radio],[type=range],[type=image],[type=file],[type=color])',
      )
    ) {
      if (
        el.matches('input[type=button], input[type=submit], input[type=reset]')
      ) {
        text =
          el.hasAttribute('value') || el.type === 'button'
            ? el.value
            : el.type === 'reset'
              ? 'Reset'
              : 'Submit'
      } else if (el.value !== '') {
        text = el.type === 'password' ? '•'.repeat(el.value.length) : el.value
      } else {
        text = el.placeholder
        isPlaceholder = true
      }
    } else {
      return null
    }
    text = text.trim()
    return text === '' ? null : { text, isPlaceholder, isListBox }
  }
  visual.hosts = []
  visual.list = []
  visual.owners = []
  visual.stops = []
  visual.target = null
  visual.resizes = 0
  // A full-page capture fires `resize` even when no frame saw another size, so
  // only an event at a size other than `watchCapture` noted is counted.
  window.addEventListener('resize', () => {
    if (`${window.innerWidth}x${window.innerHeight}` !== visual.viewport)
      visual.resizes += 1
  })
  window.__visual = visual
}

/** In page: the system colours, and whether forced colours are active. */
export function readPalette(names) {
  const colours = {}
  const probe = document.createElement('span')
  document.body.append(probe)
  for (const name of names) {
    probe.style.color = ''
    probe.style.color = name
    colours[name] = window.__visual.colour(getComputedStyle(probe).color)
  }
  probe.remove()
  return {
    active: matchMedia('(forced-colors: active)').matches,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    colours,
  }
}

/** In page: what is hovered or focused inside the fixture right now. */
export function interactionState() {
  const root = document.getElementById('fixture')
  return {
    hovered: [...root.querySelectorAll(':hover')].map((el) =>
      window.__claims.path(el),
    ),
    focused:
      root.contains(document.activeElement) && document.activeElement !== root
        ? window.__claims.path(document.activeElement)
        : null,
  }
}

/** In page: the animations and transitions still to finish, then two frames. */
export async function settle() {
  const pending = document
    .getAnimations()
    .filter(
      (animation) =>
        animation.effect &&
        Number.isFinite(animation.effect.getComputedTiming().endTime),
    )
    .map((animation) => animation.finished.catch(() => {}))
  await Promise.race([
    Promise.all(pending),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ])
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  )
}

/** In page: notes the focused fixture element and restarts the resize count. */
function watchCapture() {
  const root = document.getElementById('fixture')
  window.__visual.captureFocus = root.contains(document.activeElement)
    ? document.activeElement
    : null
  window.__visual.viewport = `${window.innerWidth}x${window.innerHeight}`
  window.__visual.resizes = 0
}

/** In page: whether the viewport resized, or a rendered element lost focus, since `watchCapture`. */
async function captureDisturbed() {
  // A pending resize event is dispatched before the next frame's callbacks.
  await new Promise((resolve) => requestAnimationFrame(resolve))
  const { captureFocus, resizes } = window.__visual
  return (
    resizes > 0 ||
    (captureFocus !== null &&
      document.activeElement !== captureFocus &&
      // A probe style that hides the focused element takes its focus on purpose.
      captureFocus.checkVisibility({ visibilityProperty: true }))
  )
}

/** In page: focuses the element `watchCapture` noted again. */
function refocusCaptured() {
  const { captureFocus } = window.__visual
  if (captureFocus && document.activeElement !== captureFocus)
    captureFocus.focus({ preventScroll: true })
}

/** In page: forgets the animations recorded so far. */
export function clearRecorded() {
  window.__recorded.clear()
}

/** In page: the interactive elements in the fixture, kept as the hover targets. */
export function listHoverTargets() {
  const claims = window.__claims
  window.__visual.hoverTargets = claims
    .interactive(document.getElementById('fixture'))
    .filter((el) => window.__visual.aimRect(el) !== null)
  return window.__visual.hoverTargets.length
}

/** In page: scrolls hover target `index` into view; its pointer position. */
export function aimAtTarget(index) {
  const claims = window.__claims
  const visual = window.__visual
  const el = visual.hoverTargets[index]
  visual.target = el
  const found = visual.aimRect(el)
  found.node.scrollIntoView({ block: 'center', inline: 'center' })
  const box = found.node.getBoundingClientRect()
  // Aim at the first rendered fragment, so an inline link that wraps is
  // hovered where it is drawn, not at a bounding box centre that may fall
  // between its lines.
  const fragment =
    [...found.node.getClientRects()].find(
      (part) => part.width > 0 && part.height > 0,
    ) ?? box
  return {
    path: claims.path(el),
    x: fragment.left + fragment.width / 2,
    y: fragment.top + fragment.height / 2,
    area: box.width * box.height,
  }
}

/** In page: whether the hover target or one of its labels is hovered. */
export function targetHovered() {
  const el = window.__visual.target
  return (
    el.matches(':hover') ||
    [...(el.labels ?? [])].some((label) => label.matches(':hover'))
  )
}

/** In page: records the focused element as a Tab stop of the fixture. */
export function focusStep() {
  const visual = window.__visual
  const el = document.activeElement
  if (!el || !document.getElementById('fixture').contains(el))
    return { step: 'outside' }
  if (visual.stops.includes(el)) return { step: 'repeat' }
  visual.stops.push(el)
  visual.target = el
  return {
    step: 'recorded',
    path: window.__claims.path(el),
    visible: el.matches(':focus-visible'),
  }
}

/** In page: whether the recorded target is inside the scope of a case. */
export function targetInScope(selector) {
  return window.__claims.scope(selector).contains(window.__visual.target)
}

/** In page: the text of the scope to measure, with its colours and boxes. */
export function collectText(selector) {
  const claims = window.__claims
  const visual = window.__visual
  const scope = claims.scope(selector)
  visual.hosts = []
  visual.sources = []
  visual.scrollersOf = (start) => {
    const found = []
    for (let el = start; el; el = el.parentElement) {
      const style = getComputedStyle(el)
      // A `display: contents` element has no box and cannot scroll.
      if (style.display === 'contents') continue
      if (
        /^(auto|scroll)$/u.test(style.overflowX) ||
        /^(auto|scroll)$/u.test(style.overflowY)
      )
        found.push(el)
    }
    return found
  }
  visual.visibleBox = (el) => {
    const box = el.getBoundingClientRect()
    const left = box.left + el.clientLeft
    const top = box.top + el.clientTop
    return {
      left,
      top,
      right: left + el.clientWidth,
      bottom: top + el.clientHeight,
    }
  }
  const describe = (node) =>
    node === document.documentElement
      ? 'html'
      : node === document.body
        ? 'body'
        : claims.path(node)
  const exempt = (el) =>
    Boolean(
      el.closest(':disabled, [aria-disabled="true"], fieldset:disabled'),
    ) || Boolean(el.closest('label')?.control?.matches(':disabled'))
  // Whether an ancestor of `owner` is 1 by 1 px or smaller and clips its
  // contents; a `display: contents` ancestor has no box and never clips.
  const clippedAbove = (owner) => {
    for (
      let el = owner.parentElement;
      el && el.id !== 'fixture';
      el = el.parentElement
    ) {
      const style = getComputedStyle(el)
      if (
        claims.tiny(el) &&
        style.display !== 'contents' &&
        (style.overflowX !== 'visible' || style.overflowY !== 'visible')
      )
        return true
    }
    return false
  }
  const skipped = (owner) => {
    if (!claims.rendered(owner) || claims.offPage(owner)) return true
    if (claims.tiny(owner)) return true
    return clippedAbove(owner)
  }
  // Text directly in a `display: contents` element has no box of its own: it
  // is painted as `claims.textPainted` decides, and its size and position are
  // those of the nearest ancestor that has a box.
  const textSkipped = (owner) => {
    if (!claims.textPainted(owner)) return true
    const box = claims.boxOf(owner)
    if (!box || claims.offPage(box) || claims.tiny(box)) return true
    return clippedAbove(owner)
  }
  // Generated text of a `display: contents` host: painted as its text would
  // be, and not in `canvas` fallback content. The pseudo-element's own
  // box decides the tiny and off-page tests later, in textMeasure.
  const contentsHostSkipped = (host) => {
    if (!claims.textPainted(host)) return true
    if (host.closest('canvas')) return true
    return clippedAbove(host)
  }
  const entryOf = (
    owner,
    textStyle,
    rects,
    sample,
    pseudo = null,
    isPlaceholder = false,
  ) => {
    const reasons = []
    const ownStyle = pseudo ? textStyle : getComputedStyle(owner)
    if (isPlaceholder && parseFloat(textStyle.opacity) < 1) {
      reasons.push(
        `${claims.path(owner)} has a ::placeholder with an opacity below 1`,
      )
    }
    const fill = textStyle.webkitTextFillColor
    const fg = visual.colour(
      fill && fill !== 'currentcolor' ? fill : textStyle.color,
    )
    if (!fg) reasons.push('the text colour cannot be resolved')
    if (ownStyle.textShadow !== 'none')
      reasons.push(`${claims.path(owner)} has a text-shadow`)
    if (parseFloat(ownStyle.webkitTextStrokeWidth) > 0)
      reasons.push(`${claims.path(owner)} has a text stroke`)
    const layers = []
    const chain = pseudo
      ? [{ style: textStyle, name: `${claims.path(owner)}${pseudo}` }]
      : []
    for (let node = owner; node; node = node.parentElement) {
      chain.push({ style: getComputedStyle(node), name: describe(node) })
    }
    for (const { style, name } of chain) {
      // An element with `display: contents` paints no box, so its background
      // is neither composited nor a reason for the text to be indeterminate.
      if (style.display === 'contents') continue
      const problem = style.backgroundImage !== 'none' && 'a background-image'
      if (problem) {
        reasons.push(`${name} behind the text has ${problem}`)
        break
      }
      const background = visual.colour(style.backgroundColor)
      if (!background) {
        reasons.push(`the background colour of ${name} cannot be resolved`)
        break
      }
      layers.unshift(background)
      if (background[3] === 255) break
    }
    // Effects compose with everything beneath, so they count on any ancestor
    // up to the root, not only down to the first opaque background.
    for (const { style, name } of chain) {
      const effect =
        (parseFloat(style.opacity) < 1 && 'an opacity below 1') ||
        (style.filter !== 'none' && 'a filter') ||
        (style.backdropFilter !== 'none' && 'a backdrop-filter') ||
        (style.mixBlendMode !== 'normal' && 'a mix-blend-mode')
      if (effect) {
        reasons.push(`${name} has ${effect}`)
        break
      }
    }
    const size = parseFloat(textStyle.fontSize)
    const weight = parseInt(textStyle.fontWeight, 10) || 400
    return {
      path: `${claims.path(owner)}${pseudo ?? ''}`,
      sample,
      fg,
      layers,
      large: size >= 24 || (size >= 18.66 && weight >= 700),
      rects,
      reasons,
    }
  }
  const entries = []
  let exemptCount = 0
  const exemptGenerated = []
  for (const node of claims.textNodes(scope)) {
    const owner = node.parentElement
    if (
      owner.closest(
        'textarea, select, option, script, style, noscript, template',
      )
    )
      continue
    if (textSkipped(owner)) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    const read = () =>
      [...range.getClientRects()]
        .filter((rect) => rect.width > 0 && rect.height > 0)
        .map((rect) => visual.box(rect))
    const rects = read()
    // Text with no layout at all, such as `canvas` fallback content of a
    // `display: contents` owner, has no rectangle.
    if (getComputedStyle(owner).display === 'contents' && rects.length === 0)
      continue
    if (exempt(owner)) {
      exemptCount += 1
      continue
    }
    const made = entryOf(
      owner,
      getComputedStyle(owner),
      rects,
      node.textContent.trim().slice(0, 24),
    )
    made.source = visual.sources.length
    visual.sources.push({ start: owner, read })
    entries.push(made)
  }
  // Generated text: a rendered ::before or ::after whose content shows text.
  const generated = (content) => {
    if (content === 'none' || content === 'normal') return null
    if (/\b(counters?|attr)\(/u.test(content)) return 'generated text'
    let text = ''
    for (const found of content.matchAll(/"((?:[^"\\]|\\.)*)"/gu))
      text += found[1]
    return text.trim() === '' ? null : text.trim().slice(0, 24)
  }
  for (const el of claims.all(scope)) {
    for (const pseudo of ['::before', '::after']) {
      const style = getComputedStyle(el, pseudo)
      const sample = generated(style.content)
      if (!sample || style.display === 'none' || style.visibility !== 'visible')
        continue
      if (
        getComputedStyle(el).display === 'contents'
          ? contentsHostSkipped(el)
          : skipped(el) ||
            // Laid out but not painted: the host's own box skips its contents.
            getComputedStyle(el).contentVisibility === 'hidden'
      )
        continue
      visual.hosts.push(el)
      if (exempt(el)) {
        // Counted by textMeasure once its own box shows it is not hidden.
        exemptGenerated.push({
          hostIndex: visual.hosts.length - 1,
          pseudo: pseudo.slice(2),
        })
        continue
      }
      const made = entryOf(el, style, [], sample, pseudo)
      made.hostIndex = visual.hosts.length - 1
      made.pseudo = pseudo.slice(2)
      entries.push(made)
    }
  }
  // visual.shownText decides which controls show text, and what it is.
  for (const el of claims.all(scope)) {
    const shown = visual.shownText(el)
    if (!shown || skipped(el)) continue
    const { isListBox, isPlaceholder } = shown
    if (exempt(el)) {
      exemptCount += 1
      continue
    }
    const style = getComputedStyle(el)
    const rect = el.getBoundingClientRect()
    const inset = (side) =>
      parseFloat(style[`border${side}Width`]) +
      parseFloat(style[`padding${side}`])
    const content = {
      left: rect.left + inset('Left'),
      top: rect.top + inset('Top'),
      width: rect.width - inset('Left') - inset('Right'),
      height: rect.height - inset('Top') - inset('Bottom'),
    }
    const made = entryOf(
      el,
      isPlaceholder ? getComputedStyle(el, '::placeholder') : style,
      content.width > 0 && content.height > 0 ? [visual.box(content)] : [],
      shown.text.slice(0, 24),
      null,
      isPlaceholder,
    )
    if (isListBox) {
      made.reasons.push('the options of a list box are not measured')
    }
    made.source = visual.sources.length
    visual.sources.push({
      start: el.parentElement,
      read: () => {
        const now = el.getBoundingClientRect()
        return [
          visual.box({
            left: now.left + inset('Left'),
            top: now.top + inset('Top'),
            width: content.width,
            height: content.height,
          }),
        ]
      },
    })
    entries.push(made)
  }
  return { entries, exempt: exemptCount, exemptGenerated }
}

/**
 * In page: where the text of entry `index` is now. `rects` are its page boxes
 * and `inside` says whether every rect's centre is within the visible padding
 * box of each ancestor that scrolls (computed overflow-x or overflow-y of auto
 * or scroll), innermost first. `scrollers` counts those ancestors.
 */
export function textView(index) {
  const visual = window.__visual
  const { start, read } = visual.sources[index]
  const scrollers = visual.scrollersOf(start)
  const rects = read()
  const inside = rects.every((rect) => {
    const x = rect.x - window.scrollX + rect.w / 2
    const y = rect.y - window.scrollY + rect.h / 2
    return scrollers.every((el) => {
      const view = visual.visibleBox(el)
      return (
        x >= view.left && x < view.right && y >= view.top && y < view.bottom
      )
    })
  })
  return { rects, inside, scrollers: scrollers.length }
}

/**
 * In page: scrolls the ancestors of entry `index`, innermost first, so its
 * rects' centres are inside each one's visible box where they fit, remembering the
 * original positions for restoreScroll.
 */
export function bringIntoView(index) {
  const visual = window.__visual
  visual.scrolled ??= new Map()
  const { start, read } = visual.sources[index]
  for (const el of visual.scrollersOf(start)) {
    if (!visual.scrolled.has(el))
      visual.scrolled.set(el, [el.scrollLeft, el.scrollTop])
    const rects = read()
    if (rects.length === 0) break
    const centres = rects.map((rect) => ({
      x: rect.x - window.scrollX + rect.w / 2,
      y: rect.y - window.scrollY + rect.h / 2,
    }))
    const union = {
      x0: Math.min(...centres.map((c) => c.x)),
      y0: Math.min(...centres.map((c) => c.y)),
      x1: Math.max(...centres.map((c) => c.x)),
      y1: Math.max(...centres.map((c) => c.y)),
    }
    const { left, top } = visual.visibleBox(el)
    const outside = rects.some((rect) => {
      const x = rect.x - window.scrollX + rect.w / 2
      const y = rect.y - window.scrollY + rect.h / 2
      return (
        x < left ||
        x >= left + el.clientWidth ||
        y < top ||
        y >= top + el.clientHeight
      )
    })
    if (!outside) continue
    // Centre the span of the rects' centres in the box, clear of an outline drawn at
    // its edge; when it does not fit, align its start with the box's start.
    const shift = (from, to, start, size) =>
      to - from <= size
        ? Math.round((from + to) / 2 - start - size / 2)
        : Math.round(from - start)
    el.scrollLeft += shift(union.x0, union.x1, left, el.clientWidth)
    el.scrollTop += shift(union.y0, union.y1, top, el.clientHeight)
  }
}

/** In page: puts every container bringIntoView scrolled back where it was. */
export function restoreScroll() {
  const { scrolled } = window.__visual
  if (!scrolled) return
  for (const [el, [left, top]] of scrolled) {
    el.scrollLeft = left
    el.scrollTop = top
  }
  scrolled.clear()
}

/**
 * In page: the fields of the scope with the border box of what draws their
 * boundary: the field itself or, when `boundary` matches an ancestor inside the
 * fixture root, the nearest such ancestor. The element hidden for the second
 * capture is kept as list[index].
 */
export function collectFields({ selector, fieldSelector, boundary }) {
  const claims = window.__claims
  const visual = window.__visual
  const root = document.getElementById('fixture')
  const fields = claims
    .all(claims.scope(selector))
    .filter(
      (el) =>
        el.matches(fieldSelector) && claims.rendered(el) && !claims.offPage(el),
    )
  const borderless = (el) => {
    const style = getComputedStyle(el)
    return ['Top', 'Right', 'Bottom', 'Left'].every(
      (side) =>
        parseFloat(style[`border${side}Width`]) === 0 ||
        ['none', 'hidden'].includes(style[`border${side}Style`]),
    )
  }
  const drawn = fields.map((el) => {
    const around =
      boundary && borderless(el) ? el.parentElement?.closest(boundary) : null
    return around && around !== root && root.contains(around) ? around : null
  })
  visual.list = fields.map((el, i) => drawn[i] ?? el)
  return fields.map((el, i) => ({
    path: claims.path(el),
    boundaryPath: drawn[i] ? claims.path(drawn[i]) : null,
    box: visual.box((drawn[i] ?? el).getBoundingClientRect()),
  }))
}

/** In page: finds a region's element; its border box and kept as list[0]. */
export function locateRegion({ selector, scope, pseudo }) {
  const claims = window.__claims
  const visual = window.__visual
  const el = claims.scope(selector)
  if (!el) return { reason: `the selector "${selector}" matches nothing` }
  const root = claims.scope(scope)
  if (root && !root.contains(el)) return { outside: true }
  visual.list = [el]
  if (pseudo) {
    const content = getComputedStyle(el, `::${pseudo}`).content
    const quoted = /^(["'])(.*)\1$/su.exec(content)
    return {
      path: claims.path(el),
      text: quoted ? quoted[2].replace(/\s+/gu, ' ').trim() : '',
      box: visual.box(el.getBoundingClientRect()),
    }
  }
  return {
    path: claims.path(el),
    text: [
      el.textContent,
      ...[el, ...el.querySelectorAll('input, select, textarea')]
        .filter((node) => node.matches('input, select, textarea'))
        .map((node) =>
          node.localName === 'select'
            ? [...node.selectedOptions].map(visual.optionLabel).join(' ')
            : (visual.shownText(node)?.text ?? ''),
        ),
    ]
      .join(' ')
      .replace(/\s+/gu, ' ')
      .trim(),
    box: visual.box(el.getBoundingClientRect()),
  }
}

/**
 * The boxes a source's outline is drawn around: one per client rect of an
 * element wrapped onto several lines, else its single box.
 */
function fragmentsOf(source) {
  return source.rects && source.rects.length >= 2 ? source.rects : [source.box]
}

/** In page: the focused element, its labels and the outlines they draw. */
export function ringInfo() {
  const claims = window.__claims
  const visual = window.__visual
  const el = document.activeElement
  const labels = [...(el.labels ?? [])]
  visual.owners = [el, ...labels]
  const usable = (rect) => rect.width > 1 && rect.height > 1
  let standIn = null
  const own = el.getBoundingClientRect()
  if (usable(own)) {
    standIn = own
  } else {
    for (const label of labels) {
      const rect = label.getBoundingClientRect()
      if (
        usable(rect) &&
        (!standIn || rect.width * rect.height > standIn.width * standIn.height)
      )
        standIn = rect
    }
  }
  // The background-color layers behind an owner's outline, outermost first,
  // from its parent upward as `collectText` composes them; null when a
  // background-image or an unresolvable colour leaves no surface to measure.
  const surfaceOf = (owner) => {
    const layers = []
    let opaque = false
    for (let node = owner.parentElement; node; node = node.parentElement) {
      const style = getComputedStyle(node)
      if (style.backgroundImage !== 'none') return null
      const background = visual.colour(style.backgroundColor)
      if (!background) return null
      layers.unshift(background)
      if (background[3] === 255) {
        opaque = true
        break
      }
    }
    // Under no opaque layer lies the canvas, which forced colours repaint.
    if (!opaque) {
      const canvas = visual.colour('Canvas')
      if (!canvas) return null
      layers.unshift(canvas)
    }
    return layers
  }
  const sources = []
  visual.owners.forEach((owner, index) => {
    for (const pseudo of [null, '::before', '::after']) {
      const style = getComputedStyle(owner, pseudo)
      if (pseudo && (style.content === 'none' || style.content === 'normal'))
        continue
      if (
        style.outlineStyle === 'none' ||
        !(parseFloat(style.outlineWidth) >= 1)
      )
        continue
      const reference = Math.min(
        parseFloat(style.width) || Infinity,
        parseFloat(style.height) || Infinity,
      )
      const radius = Math.max(
        0,
        ...['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight'].map(
          (corner) => {
            const value = style[`border${corner}Radius`]
            const amount = parseFloat(value) || 0
            if (!value.includes('%')) return amount
            return Number.isFinite(reference) ? (amount / 100) * reference : 0
          },
        ),
      )
      sources.push({
        owner: index,
        pseudo: pseudo && pseudo.slice(2),
        name: `${claims.path(owner)}${pseudo ?? ''}`,
        offset: parseFloat(style.outlineOffset) || 0,
        width: parseFloat(style.outlineWidth),
        radius,
        auto: style.outlineStyle === 'auto',
        colour: visual.colour(style.outlineColor),
        surface: surfaceOf(owner),
        box: pseudo ? null : visual.box(owner.getBoundingClientRect()),
        rects: pseudo
          ? null
          : [...owner.getClientRects()]
              .filter((rect) => rect.width > 0 && rect.height > 0)
              .map((rect) => visual.box(rect)),
      })
    }
  })
  return {
    path: claims.path(el),
    standIn: standIn && visual.box(standIn),
    sources,
  }
}

/** In page: the animations and transitions running in the scope that last over 1 ms. */
export function collectAnimations(selector) {
  const claims = window.__claims
  const scope = claims.scope(selector)
  const found = []
  const all = new Set([...document.getAnimations(), ...window.__recorded])
  for (const animation of all) {
    const target = animation.effect?.target
    if (!target || !scope.contains(target)) continue
    const duration = animation.effect.getComputedTiming().activeDuration
    if (!(duration > 1)) continue
    const kind =
      animation instanceof CSSTransition
        ? `CSS transition of ${animation.transitionProperty}`
        : animation instanceof CSSAnimation
          ? `CSS animation ${animation.animationName}`
          : 'animation'
    found.push(
      `${claims.path(target)}${animation.effect.pseudoElement ?? ''} runs a ${kind} lasting ${duration === Infinity ? 'for ever' : `${Math.round(duration)} ms`}`,
    )
  }
  return found
}

// --- Capturing ---------------------------------------------------------------

/** How many captures in a row may be disturbed before the measurement gives up. */
const CAPTURE_ATTEMPTS = 3

class DisturbedCapture extends Error {}

/**
 * One decoded capture of the whole page. For a page taller than the viewport,
 * Chromium emulates a 1 by 1 px viewport on the way (crbug.com/40727379), and a
 * frame drawn then applies the narrow media queries, which can stop rendering
 * the focused element and so blur it. A capture during which the viewport
 * resized or a rendered element lost focus is therefore taken again, with focus
 * and pointer put back.
 *
 * @throws {Error} when every attempt was disturbed.
 * @internal
 */
export async function capture(kit) {
  const { page } = kit
  for (let attempt = 0; attempt < CAPTURE_ATTEMPTS; attempt += 1) {
    await page.evaluate(watchCapture)
    const shot = await page.screenshot({ fullPage: true })
    if (!(await page.evaluate(captureDisturbed))) return decodePng(shot)
    await page.evaluate(refocusCaptured)
    if (kit.pointer) await page.mouse.move(kit.pointer.x, kit.pointer.y)
    if (!kit.condition.motion) await page.evaluate(settle)
  }
  throw new DisturbedCapture(
    `Chromium resized or blurred the page during each of ${CAPTURE_ATTEMPTS} captures`,
  )
}

const FREEZE = '*, *::before, *::after { transition: none !important }'

/**
 * Takes `take()` while an injected style is in force (and, with an `index`, the
 * element of window.__visual.list at that index is marked `data-claims-hide`);
 * the style and the mark are removed afterwards. A hidden element loses focus
 * and hover, so both are put back, and the page settles, before it returns.
 */
async function withStyle(kit, index, css, take) {
  const { page } = kit
  await page.evaluate(
    ({ at: marked, css: text }) => {
      const root = document.getElementById('fixture')
      window.__visual.refocus = root.contains(document.activeElement)
        ? document.activeElement
        : null
      if (marked !== null)
        window.__visual.list[marked].setAttribute('data-claims-hide', '')
      const style = document.createElement('style')
      style.id = 'claims-probe-style'
      style.textContent = text
      document.head.append(style)
    },
    { at: index, css: `${FREEZE} ${css}` },
  )
  try {
    return await take()
  } finally {
    await page.evaluate(() => {
      document.getElementById('claims-probe-style')?.remove()
      document
        .querySelector('[data-claims-hide]')
        ?.removeAttribute('data-claims-hide')
      const { refocus } = window.__visual
      if (refocus && document.activeElement !== refocus)
        refocus.focus({ preventScroll: true })
    })
    if (kit.pointer) await page.mouse.move(kit.pointer.x, kit.pointer.y)
    if (!kit.condition.motion) await page.evaluate(settle)
  }
}

/** Whether a page-px box is 1 by 1 px or smaller, as `claims.tiny` decides. */
function hiddenBox(box) {
  return box.w <= 1 && box.h <= 1
}

/**
 * Whether a page-px box has a size and lies entirely at a negative page x or
 * y, where no scrolling can bring it into view, as `claims.onPage` decides.
 */
function offPageBox(box) {
  if (box.w === 0 && box.h === 0) return false
  return box.x + box.w <= 0 || box.y + box.h <= 0
}

/** The border box of an element's pseudo-element in page px, by CDP, or null. */
async function pseudoBox(kit, expression, pseudo) {
  const { cdp, page } = kit
  try {
    await cdp.send('DOM.enable')
    const { root } = await cdp.send('DOM.getDocument', { depth: -1 })
    const { result } = await cdp.send('Runtime.evaluate', { expression })
    const { nodeId } = await cdp.send('DOM.requestNode', {
      objectId: result.objectId,
    })
    const { node } = await cdp.send('DOM.describeNode', { nodeId, depth: 1 })
    const found = (node.pseudoElements ?? []).find(
      (candidate) => candidate.pseudoType === pseudo,
    )
    if (!found || root === undefined) return null
    const { model } = await cdp.send('DOM.getBoxModel', {
      backendNodeId: found.backendNodeId,
    })
    const xs = model.border.filter((_, index) => index % 2 === 0)
    const ys = model.border.filter((_, index) => index % 2 === 1)
    const scroll = await page.evaluate(() => [window.scrollX, window.scrollY])
    return {
      x: Math.min(...xs) + scroll[0],
      y: Math.min(...ys) + scroll[1],
      w: Math.max(...xs) - Math.min(...xs),
      h: Math.max(...ys) - Math.min(...ys),
    }
  } catch {
    return null
  }
}

/** The region's measured box in whole px, or `{ undecided }` saying why not. */
async function regionBox(kit, decl, located, image) {
  let box = located.box
  if (decl.pseudo) {
    box = await pseudoBox(kit, 'window.__visual.list[0]', decl.pseudo)
    if (!box) {
      return {
        undecided: `region ${decl.id}: the ${decl.pseudo} pseudo-element of ${located.path} does not exist or has no box`,
      }
    }
  }
  const inset = decl.inset ?? 0
  const shrunk = {
    x: box.x + inset,
    y: box.y + inset,
    w: box.w - 2 * inset,
    h: box.h - 2 * inset,
  }
  if (!(shrunk.w > 0 && shrunk.h > 0)) {
    return { undecided: `region ${decl.id} has no area to measure` }
  }
  const area = grown(shrunk, 0)
  if (!insideImage(image, area)) {
    return {
      undecided: `region ${decl.id} cannot be brought inside the page to be measured`,
    }
  }
  return { area }
}

/** The CSS that hides a region's graphic. */
function hideCss(decl) {
  const target = `[data-claims-hide]${decl.pseudo ? `::${decl.pseudo}` : ''}`
  if (decl.hide === 'outline') {
    return `${target} { outline-style: none !important }`
  }
  return decl.hide === 'image'
    ? `${target} { background-image: none !important; mask-image: none !important; -webkit-mask-image: none !important }`
    : `${target} { visibility: hidden !important }`
}

// --- Measurements -------------------------------------------------------------

/**
 * A measurement returns `{ faults, undecided, checked, exempt }`: the faults
 * found and the reasons it could not decide, as texts without the interaction,
 * and the counts it covered.
 */
const newOutcome = () => ({ faults: [], undecided: [], checked: 0, exempt: 0 })

const FIELD_NAMES = ['top', 'bottom', 'left', 'right']

/** text-contrast/text */
async function textMeasure(kit, item) {
  const out = newOutcome()
  const { entries, exempt, exemptGenerated } = await kit.page.evaluate(
    collectText,
    item.kase.selector,
  )
  // Generated text whose own box is 1 by 1 px or smaller, or off the page, is
  // skipped like a text node in such an element: it is not shown, so it is
  // neither measured nor counted as exempt.
  const generatedBox = (hostIndex, pseudo) =>
    pseudoBox(kit, `window.__visual.hosts[${hostIndex}]`, pseudo)
  const hidden = (box) => box && (hiddenBox(box) || offPageBox(box))
  out.exempt = exempt
  for (const { hostIndex, pseudo } of exemptGenerated) {
    if (!hidden(await generatedBox(hostIndex, pseudo))) out.exempt += 1
  }
  out.checked = entries.length
  const decided = []
  for (const entry of entries) {
    if (entry.hostIndex !== undefined) {
      const box = await generatedBox(entry.hostIndex, entry.pseudo)
      if (hidden(box)) {
        out.checked -= 1
        continue
      }
      if (box) entry.rects = [box]
      else entry.reasons.push('the box of the generated text cannot be read')
    }
    if (entry.reasons.length > 0) {
      out.undecided.push(`${entry.path}: ${entry.reasons.join('; ')}`)
    } else if (entry.rects.length === 0) {
      out.undecided.push(`${entry.path}: the text has no box to sample`)
    } else {
      decided.push(entry)
    }
  }
  if (decided.length === 0) return out
  // The focused element's outline is painted over what lies around it, so a
  // sample point inside its outline band does not show the text's background.
  // Read again for each capture, since scrolling moves the boxes.
  const readBands = async () =>
    (await kit.page.evaluate(ringInfo)).sources.filter((source) => source.box)
  const inBand = (source, x, y) =>
    fragmentsOf(source).some((box) => {
      const within = (by) =>
        x >= box.x - by &&
        x < box.x + box.w + by &&
        y >= box.y - by &&
        y < box.y + box.h + by
      return within(source.offset + source.width) && !within(source.offset)
    })
  // Hiding the text leaves a selection highlight painted (Tab into a text
  // input selects its value), so the selection is made transparent too.
  const transparent = () =>
    withStyle(
      kit,
      null,
      '*, *::before, *::after, *::placeholder { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; -webkit-text-stroke: 0 !important; text-decoration: none !important } *::selection { color: transparent !important; -webkit-text-fill-color: transparent !important; background-color: transparent !important }',
      () => capture(kit),
    )
  // Text clipped by a scroll container is measured where it is painted: it
  // waits (`pending`) for a capture with its containers scrolled to it.
  let pending = []
  for (const entry of decided) {
    if (entry.source === undefined) continue
    const view = await kit.page.evaluate(textView, entry.source)
    if (view.scrollers > 0 && !view.inside) pending.push(entry)
  }
  const judged = (image, entry, rects, bands, unreachable = false) => {
    if (unreachable) {
      out.undecided.push(
        `${entry.path}: the text cannot be scrolled wholly into view of its scroll container`,
      )
      return
    }
    let background = [255, 255, 255]
    for (const layer of entry.layers) {
      background = over(
        [layer[0], layer[1], layer[2], layer[3] / 255],
        background,
      )
    }
    const text = over(
      [entry.fg[0], entry.fg[1], entry.fg[2], entry.fg[3] / 255],
      background,
    )
    const mismatch = rects.find((rect) => {
      const x = Math.floor(rect.x + rect.w / 2)
      const y = Math.floor(rect.y + rect.h / 2)
      if (bands.some((band) => inBand(band, x, y))) return false
      const i = at(image, x, y)
      if (i < 0) return true
      const sample = [image.data[i], image.data[i + 1], image.data[i + 2]]
      return contrast(sample, background) > 1.05
    })
    if (mismatch) {
      out.undecided.push(
        `${entry.path}: the rendered background differs from computed style (${roundedText(background)} expected)`,
      )
      return
    }
    const ratio = contrast(text, background)
    const required = entry.large ? 3 : 4.5
    if (ratio < required) {
      out.faults.push(
        `${entry.path} ("${entry.sample}") has contrast ${ratio.toFixed(2)}:1, needs ${required}:1 (${roundedText(text)} on ${roundedText(background)})`,
      )
    }
  }
  const first = await transparent()
  const firstBands = await readBands()
  for (const entry of decided) {
    if (!pending.includes(entry)) judged(first, entry, entry.rects, firstBands)
  }
  try {
    // Each round settles the entry it scrolls to, so the loop ends.
    while (pending.length > 0) {
      const [pick] = pending
      await kit.page.evaluate(bringIntoView, pick.source)
      const views = await Promise.all(
        pending.map((entry) => kit.page.evaluate(textView, entry.source)),
      )
      const image = await transparent()
      const bands = await readBands()
      const waiting = []
      for (const [i, entry] of pending.entries()) {
        if (views[i].inside) judged(image, entry, views[i].rects, bands)
        else if (entry === pick) judged(image, entry, [], bands, true)
        else waiting.push(entry)
      }
      pending = waiting
    }
  } finally {
    await kit.page.evaluate(restoreScroll)
  }
  return out
}

/** The four sides of a field that lack a boundary: `[side, share]` pairs. */
function failingSides(shown, hidden, box) {
  const x0 = Math.floor(box.x)
  const y0 = Math.floor(box.y)
  const x1 = Math.ceil(box.x + box.w)
  const y1 = Math.ceil(box.y + box.h)
  const drawn = (x, y) => differs(shown, hidden, x, y)
  const share = (length, test) => {
    let covered = 0
    for (let i = 0; i < length; i += 1) if (test(i)) covered += 1
    return covered / length
  }
  const band = (from, test) => {
    for (let k = from - 3; k < from + 3; k += 1) if (test(k)) return true
    return false
  }
  const shares = {
    top: share(x1 - x0, (i) => band(y0, (y) => drawn(x0 + i, y))),
    bottom: share(x1 - x0, (i) => band(y1, (y) => drawn(x0 + i, y))),
    left: share(y1 - y0, (i) => band(x0, (x) => drawn(x, y0 + i))),
    right: share(y1 - y0, (i) => band(x1, (x) => drawn(x, y0 + i))),
  }
  return FIELD_NAMES.filter((side) => shares[side] < 0.5).map((side) => [
    side,
    shares[side],
  ])
}

const by = (field) =>
  field.boundaryPath ? ` (boundary drawn by ${field.boundaryPath})` : ''

/** non-text-contrast/fields and forced-colours/fields */
async function fieldsMeasure(kit, item) {
  const out = newOutcome()
  const fields = await kit.page.evaluate(collectFields, {
    selector: item.kase.selector,
    fieldSelector: TEXT_ENTRY_FIELD,
    boundary: item.page.data.accessibility['field-boundary'] ?? null,
  })
  out.checked = fields.length
  if (fields.length === 0) return out
  const shown = await kit.shown()
  for (const [index, field] of fields.entries()) {
    const area = grown(field.box, 0)
    if (!insideImage(shown, area)) {
      out.undecided.push(
        `${field.path} cannot be brought inside the page to be measured${by(field)}`,
      )
      continue
    }
    const hidden = await withStyle(
      kit,
      index,
      '[data-claims-hide] { visibility: hidden !important }',
      () => capture(kit),
    )
    const failing = failingSides(shown, hidden, field.box)
    if (failing.length > 0) {
      out.faults.push(
        `${field.path} has no boundary that reaches 3:1 against what is behind it on its ${failing.map(([side, share]) => `${side} side (${Math.round(share * 100)}% covered)`).join(', ')}${by(field)}`,
      )
    }
  }
  return out
}

/** non-text-contrast/regions and forced-colours/regions */
async function regionsMeasure(kit, item) {
  const out = newOutcome()
  for (const decl of item.regions) {
    const located = await kit.page.evaluate(locateRegion, {
      selector: decl.selector,
      scope: item.kase.selector,
    })
    if (located.outside) continue
    out.checked += 1
    if (located.reason) {
      out.undecided.push(`region ${decl.id}: ${located.reason}`)
      continue
    }
    const shown = await kit.shown()
    const { area, undecided } = await regionBox(kit, decl, located, shown)
    if (undecided) {
      out.undecided.push(undecided)
      continue
    }
    const hidden = await withStyle(kit, 0, hideCss(decl), () => capture(kit))
    const pixels = (area.right - area.left) * (area.bottom - area.top)
    if (!enough(countDifferent(shown, hidden, area), pixels)) {
      out.faults.push(
        `nothing drawn in region ${decl.id} reaches 3:1 against what is behind it`,
      )
    }
  }
  return out
}

/** The points of one side of a ring's centreline, as `[x, y]` pixels. */
function sidePoints(rect, zone) {
  const sides = {
    top: [rect.left + zone, rect.right - zone, 'x', rect.top],
    bottom: [rect.left + zone, rect.right - zone, 'x', rect.bottom],
    left: [rect.top + zone, rect.bottom - zone, 'y', rect.left],
    right: [rect.top + zone, rect.bottom - zone, 'y', rect.right],
  }
  const result = {}
  for (const [side, [from, to, axis, fixed]] of Object.entries(sides)) {
    const along = []
    for (let value = from; value <= to; value += 1) along.push(value)
    if (along.length === 0) {
      // A side shorter than its corner zones: its midpoint stands for it.
      const mid =
        axis === 'x'
          ? (rect.left + rect.right) / 2
          : (rect.top + rect.bottom) / 2
      along.push(mid)
    }
    result[side] = along.map((value) =>
      axis === 'x'
        ? [Math.floor(value), Math.floor(fixed)]
        : [Math.floor(fixed), Math.floor(value)],
    )
  }
  return result
}

const NO_OUTLINES =
  '*, *::before, *::after { outline: none !important; outline-style: none !important }'

/** focus-visible/ring and forced-colours/focus-ring */
async function ringMeasure(kit) {
  const out = newOutcome()
  out.checked = 1
  const info = await kit.page.evaluate(ringInfo)
  if (!info.standIn) {
    out.undecided.push(
      `${info.path} has no box of more than 1 px to measure a focus ring on`,
    )
    return out
  }
  for (const source of info.sources) {
    if (source.pseudo) {
      source.box = await pseudoBox(
        kit,
        `window.__visual.owners[${source.owner}]`,
        source.pseudo,
      )
    }
  }
  const margin = Math.max(
    8,
    ...info.sources.map((source) => source.offset + source.width + 4),
  )
  const focused = await kit.shown()
  const area = grown(info.standIn, margin)
  if (info.sources.length === 0) {
    const rest = kit.restImage
    if (!rest) {
      out.undecided.push(
        `${info.path}: the page at rest could not be captured to compare against`,
      )
      return out
    }
    const changed = (x, y) => differs(rest, focused, x, y)
    let any = false
    for (let y = area.top; y < area.bottom && !any; y += 1) {
      for (let x = area.left; x < area.right; x += 1) {
        if (changed(x, y)) {
          any = true
          break
        }
      }
    }
    if (any) {
      out.undecided.push(
        `${info.path}: an indicator is drawn but computed style gives no outline, so clipping cannot be decided`,
      )
    } else {
      out.faults.push(`${info.path} has no focus indicator`)
    }
    return out
  }
  // What the ring is judged against: the focused page with every outline
  // suppressed, so focus and what focus moves stay as they are (a link
  // revealed on focus, a sibling pushed a line down) and only outlines go.
  const bare = await withStyle(kit, null, NO_OUTLINES, () => capture(kit))
  const changed = (x, y) => differs(bare, focused, x, y)
  const failures = []
  const unknown = []
  let passed = false
  for (const source of info.sources) {
    if (source.auto) {
      unknown.push(
        `the outline of ${source.name} has the style auto, which the browser draws with a geometry that cannot be sampled`,
      )
      continue
    }
    if (!source.box) {
      unknown.push(`${source.name} has no box to take the outline from`)
      continue
    }
    const reach = source.offset + source.width / 2
    const outer = source.offset + source.width
    const fragments = source.pseudo ? [source.box] : fragmentsOf(source)
    const grow = (box, by) => ({
      left: box.x - by,
      top: box.y - by,
      right: box.x + box.w + by,
      bottom: box.y + box.h + by,
    })
    // The browser joins boxes whose outlines overlap into one outline, so a
    // sample whose outer edge (half the width further out) lies inside another
    // box's outer rectangle, grown by the radius where the browser rounds the
    // inside corners of the joined outline, lies where none is drawn.
    const half = source.width / 2
    // The browser draws no corner wider than half the box it rounds.
    const bend = Math.min(
      source.radius,
      ...fragments.map((box) => Math.min(box.w, box.h) / 2),
    )
    const push = {
      top: [0, -half],
      bottom: [0, half],
      left: [-half, 0],
      right: [half, 0],
    }
    const covered = (px, py, own, side) =>
      fragments.some((box, other) => {
        if (other === own) return false
        const x = px + push[side][0]
        const y = py + push[side][1]
        const area = grow(box, outer + bend)
        return (
          x >= area.left && x < area.right && y >= area.top && y < area.bottom
        )
      })
    const zone = Math.max(0, source.offset + source.width + source.radius)
    // A sample also counts when it shows the outline's own colour composited
    // over what the ring covers (what that pixel showed without the outline) and that
    // colour, composited over the surface behind the element, reaches 3:1
    // against that surface:
    // the ring painted over a glyph that was nearly that colour without it. Only
    // a ring outside its owner's box lies on the parent's surface.
    let surface = null
    let paint = null
    if (
      !source.pseudo &&
      source.offset >= 0 &&
      source.colour &&
      source.surface
    ) {
      paint = [
        source.colour[0],
        source.colour[1],
        source.colour[2],
        source.colour[3] / 255,
      ]
      surface = [255, 255, 255]
      for (const layer of source.surface) {
        surface = over([layer[0], layer[1], layer[2], layer[3] / 255], surface)
      }
      if (contrast(over(paint, surface), surface) < 3) surface = null
    }
    const shown = (x, y) => {
      if (changed(x, y)) return true
      const i = at(focused, x, y)
      const j = at(bare, x, y)
      if (!surface || i < 0 || j < 0) return false
      const pixel = [focused.data[i], focused.data[i + 1], focused.data[i + 2]]
      const barePixel = [bare.data[j], bare.data[j + 1], bare.data[j + 2]]
      return contrast(pixel, over(paint, barePixel)) <= 1.05
    }
    const weak = []
    const unchanged = []
    let judged = 0
    fragments.forEach((box, index) => {
      const label = fragments.length > 1 ? `line ${index + 1} ` : ''
      const rect = grow(box, reach)
      for (const [side, all] of Object.entries(sidePoints(rect, zone))) {
        const points = all.filter(([x, y]) => !covered(x, y, index, side))
        if (points.length === 0) continue
        judged += 1
        const share =
          points.filter(([x, y]) => shown(x, y)).length / points.length
        const moved =
          points.filter(([x, y]) => changed(x, y)).length / points.length
        if (share < 0.95)
          weak.push(`${label}${side} side ${Math.round(share * 100)}%`)
        if (share >= 0.95 && moved < 0.5)
          unchanged.push(
            `${label}${side} side changed on focus ${Math.round(moved * 100)}% against the focused page without outlines`,
          )
      }
    })
    if (judged === 0) {
      unknown.push(
        `the outline of ${source.name} leaves no side to sample once the places where its boxes join are skipped`,
      )
      continue
    }
    if (weak.length === 0 && unchanged.length === 0) passed = true
    else {
      if (weak.length > 0)
        failures.push(
          `the outline of ${source.name} is visible on only its ${weak.join(', ')}, 95% is needed (absent, under 3:1, clipped or covered)`,
        )
      if (unchanged.length > 0)
        failures.push(
          `the outline of ${source.name}: ${unchanged.join(', ')}, 50% is needed (hidden by content of its own colour)`,
        )
    }
  }
  if (!passed) {
    if (failures.length > 0)
      out.faults.push(
        ...failures.map((text) => `${info.path} focus ring: ${text}`),
      )
    else out.undecided.push(...unknown)
  }
  return out
}

/** reduced-motion/animations */
async function animationsMeasure(kit, item) {
  const out = newOutcome()
  const found = await kit.page.evaluate(collectAnimations, item.kase.selector)
  out.checked = 1
  out.faults.push(...found)
  return out
}

/** The checks by checker id, with the interactions each is measured at. */
export const VISUAL_CHECKS = {
  'text-contrast/text': {
    kinds: ['rest', 'hover', 'focus'],
    measure: textMeasure,
  },
  'non-text-contrast/fields': {
    kinds: ['rest', 'hover', 'focus'],
    measure: fieldsMeasure,
  },
  'non-text-contrast/regions': {
    kinds: ['rest', 'hover', 'focus'],
    measure: regionsMeasure,
  },
  'colour-alone/distinct': { kinds: ['rest'], distinct: 'colour' },
  'focus-visible/ring': { kinds: ['focus'], measure: ringMeasure },
  'forced-colours/fields': {
    kinds: ['rest', 'hover', 'focus'],
    measure: fieldsMeasure,
  },
  'forced-colours/regions': {
    kinds: ['rest', 'hover', 'focus'],
    measure: regionsMeasure,
  },
  'forced-colours/focus-ring': { kinds: ['focus'], measure: ringMeasure },
  'forced-colours/distinct': { kinds: ['rest'], distinct: 'forced' },
  'reduced-motion/animations': {
    kinds: ['rest', 'hover', 'focus'],
    measure: animationsMeasure,
  },
}

/** Whether a checker compares regions of a group instead of measuring a case. */
export const isDistinctChecker = (checker) =>
  VISUAL_CHECKS[checker]?.distinct !== undefined

/** The text naming a forced-colours palette and its main system colours. */
export const paletteText = (name, colours) =>
  `${name} palette (Canvas ${rgbText(colours.Canvas)}, CanvasText ${rgbText(colours.CanvasText)}, GrayText ${rgbText(colours.GrayText)})`

// --- Interactions ---------------------------------------------------------------

const where = {
  rest: () => 'at rest',
  hover: (path) => `while hovering ${path}`,
  focus: (path) => `while ${path} focused`,
}

/** The detail of a result: counts of the measurements that ran, then what was found. */
function describeOutcome(entry, palette) {
  const { counts, spec } = entry
  const parts = [
    spec.kinds.includes('rest') && 'rest',
    spec.kinds.includes('hover') && `${counts.hover} hovered`,
    spec.kinds.includes('focus') && `${counts.focus} focused`,
  ].filter(Boolean)
  const total = counts.rest + counts.hover + counts.focus
  const ran = `${total} measurement(s) ran (${parts.join(', ')})`
  const prefix = palette ? `${palette}: ` : ''
  if (entry.faults.length > 0) {
    return {
      result: 'violation',
      detail: `${prefix}${entry.faults.join('; ')} [${ran}]`,
    }
  }
  if (entry.undecided.length > 0) {
    return {
      result: 'indeterminate',
      detail: `${prefix}${entry.undecided.join('; ')} [${ran}]`,
    }
  }
  const exempt = entry.exempt > 0 ? `, ${entry.exempt} exempt as inactive` : ''
  return {
    result: 'pass',
    detail: `${prefix}${entry.checked} checked${exempt} [${ran}]`,
  }
}

/** Why a page is not at rest (something hovered or focused), or null. */
async function restFailure(page) {
  const state = await page.evaluate(interactionState)
  if (state.hovered.length > 0) {
    return `the page is not at rest: ${state.hovered[0]} is hovered`
  }
  if (state.focused)
    return `the page is not at rest: ${state.focused} is focused`
  return null
}

/** Presses Tab through the page, calling `visit` on each new stop of the fixture. */
async function walkTabStops(page, visit) {
  await page.evaluate(() => {
    document.activeElement?.blur()
    window.__visual.stops = []
  })
  const total = await page.evaluate(
    () => window.__claims.interactive(document.body).length,
  )
  let entered = false
  for (let press = 0; press < total + 5; press += 1) {
    await page.evaluate(clearRecorded)
    await page.keyboard.press('Tab')
    const stop = await page.evaluate(focusStep)
    if (stop.step === 'repeat' || (stop.step === 'outside' && entered)) break
    if (stop.step === 'recorded') {
      entered = true
      await visit(stop)
    }
  }
}

/**
 * Measures the visual items of one loaded fixture at rest, at each focus stop
 * and while each interactive element is hovered, and returns one outcome per
 * item and checker: `{ item, checker, result, detail }`. `palette` is the
 * `{ name, colours }` of a forced-colours condition, else null.
 */
export async function measureItems({ page, cdp, condition, items, palette }) {
  const entries = []
  for (const item of items) {
    for (const checker of item.checks) {
      entries.push({
        item,
        checker,
        spec: VISUAL_CHECKS[checker],
        counts: { rest: 0, hover: 0, focus: 0 },
        faults: [],
        undecided: [],
        checked: 0,
        exempt: 0,
      })
    }
  }
  const kit = {
    page,
    cdp,
    condition,
    palette,
    cache: null,
    restImage: null,
    pointer: null,
  }
  kit.shown = () => (kit.cache ??= capture(kit))
  const named = palette && paletteText(palette.name, palette.colours)
  const note = (entry, kind, label, outcome) => {
    entry.counts[kind] += 1
    entry.checked += outcome.checked ?? 0
    entry.exempt += outcome.exempt ?? 0
    for (const text of outcome.faults ?? []) {
      const full = `${text} (${label})`
      if (!entry.faults.some((known) => known.startsWith(`${text} (`)))
        entry.faults.push(full)
    }
    for (const text of outcome.undecided ?? []) {
      const full = `${text} (${label})`
      if (!entry.undecided.some((known) => known.startsWith(`${text} (`)))
        entry.undecided.push(full)
    }
  }
  const point = async (kind, label, scoped) => {
    kit.cache = null
    if (kind !== 'rest' && !condition.motion) await page.evaluate(settle)
    for (const entry of entries) {
      if (!entry.spec.kinds.includes(kind)) continue
      if (
        scoped &&
        !(await page.evaluate(targetInScope, entry.item.kase.selector))
      )
        continue
      let outcome
      try {
        outcome = await entry.spec.measure(kit, entry.item)
      } catch (error) {
        outcome = { undecided: [`the measurement failed: ${error.message}`] }
      }
      note(entry, kind, label, outcome)
    }
  }
  const undecidedFor = async (kind, label, reason, scoped) => {
    for (const entry of entries) {
      if (!entry.spec.kinds.includes(kind)) continue
      if (
        scoped &&
        !(await page.evaluate(targetInScope, entry.item.kase.selector))
      )
        continue
      note(entry, kind, label, { undecided: [reason] })
    }
  }
  const uses = (kind) =>
    entries.some((entry) => entry.spec.kinds.includes(kind))

  const resting = await restFailure(page)
  if (resting) await undecidedFor('rest', where.rest(), resting, false)
  else await point('rest', where.rest(), false)

  if (uses('focus')) {
    if (
      !resting &&
      entries.some(
        (entry) =>
          entry.checker.endsWith('/ring') ||
          entry.checker.endsWith('/focus-ring'),
      )
    ) {
      // Left null, a stop with no computed outline source is reported as having
      // no page at rest to compare against.
      kit.restImage = await capture(kit).catch((error) => {
        if (error instanceof DisturbedCapture) return null
        throw error
      })
    }
    await walkTabStops(page, async (stop) => {
      const label = where.focus(stop.path)
      if (!stop.visible) {
        await undecidedFor(
          'focus',
          label,
          `${stop.path} took focus but does not match :focus-visible`,
          true,
        )
        return
      }
      await point('focus', label, true)
    })
  }

  if (uses('hover')) {
    await page.evaluate(() => document.activeElement?.blur())
    const count = await page.evaluate(listHoverTargets)
    for (let index = 0; index < count; index += 1) {
      await page.evaluate(clearRecorded)
      const aim = await page.evaluate(aimAtTarget, index)
      const label = where.hover(aim.path)
      await page.mouse.move(aim.x, aim.y)
      kit.pointer = { x: aim.x, y: aim.y }
      if (await page.evaluate(targetHovered)) await point('hover', label, true)
      else
        await undecidedFor(
          'hover',
          label,
          `the pointer at the centre of the first fragment of ${aim.path} did not hover it`,
          true,
        )
    }
    kit.pointer = null
    await page.mouse.move(-1, -1)
  }

  return entries.map((entry) => ({
    item: entry.item,
    checker: entry.checker,
    ...describeOutcome(entry, named),
  }))
}

// --- Distinct states ------------------------------------------------------------

/** The most common colour of an image, as a pixel key. */
function paperOf(image) {
  const counts = new Map()
  for (let i = 0; i < image.data.length; i += 4) {
    const key =
      (image.data[i] << 16) | (image.data[i + 1] << 8) | image.data[i + 2]
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  let best = 0
  let paper = 0
  for (const [key, count] of counts) {
    if (count > best) {
      best = count
      paper = key
    }
  }
  return [(paper >> 16) & 255, (paper >> 8) & 255, paper & 255]
}

/**
 * A function giving, for a pixel of each capture, 0 when they match, 1 when
 * they differ and 2 when the position is left out. In `colour` mode a pixel is
 * ink at 3:1 or more from its region's paper, paper under 2:1 and ambiguous
 * between; a position ambiguous in either region is left out. In `forced` mode
 * pixels differ at 3:1 as rendered.
 */
function pixelComparer(a, b, mode) {
  const paperA = luminance(paperOf(a))
  const paperB = luminance(paperOf(b))
  const kind = (ratio) => (ratio >= 3 ? 'ink' : ratio < 2 ? 'paper' : 'unsure')
  return (i, j) => {
    if (mode === 'forced') {
      return ratioOfLuminances(lumAt(a.data, i), lumAt(b.data, j)) >= 3 ? 1 : 0
    }
    const inkA = kind(ratioOfLuminances(lumAt(a.data, i), paperA))
    const inkB = kind(ratioOfLuminances(lumAt(b.data, j), paperB))
    if (inkA === 'unsure' || inkB === 'unsure') return 2
    return inkA !== inkB ? 1 : 0
  }
}

/**
 * For each column of a capture, 1 when every pixel of it, over the capture's
 * full height, is under 2:1 from the capture's paper, else 0. A rule row, a
 * row of the capture that is ink (2:1 or more from paper) across its full
 * width, is ignored: it stops no column from counting as paper.
 */
function paperColumns(image) {
  const paper = luminance(paperOf(image))
  const columns = new Uint8Array(image.width).fill(1)
  for (let y = 0; y < image.height; y += 1) {
    const inked = new Uint8Array(image.width)
    let rule = true
    for (let x = 0; x < image.width; x += 1) {
      inked[x] =
        ratioOfLuminances(
          lumAt(image.data, (y * image.width + x) * 4),
          paper,
        ) >= 2
          ? 1
          : 0
      if (inked[x] === 0) rule = false
    }
    if (rule) continue
    for (let x = 0; x < image.width; x += 1) {
      if (inked[x] === 1) columns[x] = 0
    }
  }
  return columns
}

/**
 * The most-alike alignment of two captures, as `{ count, pixels, skipped,
 * blank, total }` for each of two measures: the alignment with the least
 * `count / ENOUGH_FRACTION + skipped + blank`, and the one with the least
 * `count` (then the fewest `skipped + blank`). A blank column pair is an
 * aligned pair that is all paper in both captures (every pixel under 2:1 from
 * that capture's paper, over its full height, dropped rows included, ignoring
 * that capture's rule rows, those that are ink across its full width) and holds
 * no differing or left-out pixel under the cell's row alignment. It holds no
 * difference by definition, so its `h` positions leave `pixels`, the area the
 * `enough` threshold is a share of, as left-out positions do; `total` still
 * holds the whole compared area, which the cap in `judgePair` is measured
 * against. The narrower capture's columns map in order onto the wider one's
 * (column i to column j with i <= j <= i + d, j rising), dropping exactly the
 * d extra columns. When the heights differ by 1 px, the taller capture also
 * drops one row r, with the rows above r aligned and those below shifted by
 * one. The compared area is the narrower width by the smaller height. The
 * columns are swept once, holding the best cost so far for every dropped row
 * and column offset, so memory is O(h * d) and time O(w * d * h).
 */
export function bestAlignments(a, b, mode) {
  const [narrow, wide] = a.width <= b.width ? [a, b] : [b, a]
  const w = narrow.width
  const d = wide.width - w
  const h = Math.min(a.height, b.height)
  const shifts = narrow.height !== wide.height
  const narrowTall = narrow.height > wide.height
  const compare = pixelComparer(narrow, wide, mode)
  const narrowPaper = paperColumns(narrow)
  const widePaper = paperColumns(wide)
  const total = w * h
  const keys = [
    // Each left-out or blank position lowers the threshold by ENOUGH_FRACTION
    // of a pixel, so one differing pixel is worth 1 / ENOUGH_FRACTION of
    // them. A pass then means no in-order alignment would be a violation.
    (count, skipped, blank) => count * (1 / ENOUGH_FRACTION) + skipped + blank,
    (count, skipped, blank) => count * (total + 1) + skipped + blank,
  ]
  // Dropped rows: every r from 0 to h when the heights differ, else only h.
  const drops = shifts ? h + 1 : 1
  const cells = drops * (d + 1)
  const states = keys.map(() => ({
    count: new Float64Array(cells),
    skipped: new Float64Array(cells),
    blank: new Float64Array(cells),
  }))
  const top = new Int32Array(h + 1)
  const topSkipped = new Int32Array(h + 1)
  const shifted = new Int32Array(h + 1)
  const shiftedSkipped = new Int32Array(h + 1)
  const costCount = new Int32Array(cells)
  const costSkipped = new Int32Array(cells)
  const costBlank = new Int32Array(cells)
  for (let i = 0; i < w; i += 1) {
    for (let k = 0; k <= d; k += 1) {
      for (let y = 0; y < h; y += 1) {
        const v = compare((y * w + i) * 4, (y * wide.width + i + k) * 4)
        top[y + 1] = top[y] + (v === 1 ? 1 : 0)
        topSkipped[y + 1] = topSkipped[y] + (v === 2 ? 1 : 0)
      }
      if (shifts) {
        shifted[h] = 0
        shiftedSkipped[h] = 0
        for (let y = h - 1; y >= 0; y -= 1) {
          const yn = narrowTall ? y + 1 : y
          const yw = narrowTall ? y : y + 1
          const v = compare((yn * w + i) * 4, (yw * wide.width + i + k) * 4)
          shifted[y] = shifted[y + 1] + (v === 1 ? 1 : 0)
          shiftedSkipped[y] = shiftedSkipped[y + 1] + (v === 2 ? 1 : 0)
        }
        for (let r = 0; r <= h; r += 1) {
          costCount[r * (d + 1) + k] = top[r] + shifted[r]
          costSkipped[r * (d + 1) + k] = topSkipped[r] + shiftedSkipped[r]
        }
      } else {
        costCount[k] = top[h]
        costSkipped[k] = topSkipped[h]
      }
      const paper = narrowPaper[i] === 1 && widePaper[i + k] === 1
      for (let r = 0; r < drops; r += 1) {
        const n = r * (d + 1) + k
        costBlank[n] =
          paper && costCount[n] === 0 && costSkipped[n] === 0 ? h : 0
      }
    }
    states.forEach((state, m) => {
      const key = keys[m]
      for (let r = 0; r < drops; r += 1) {
        const base = r * (d + 1)
        let fc = Infinity
        let fs = Infinity
        let fb = Infinity
        if (i === 0) {
          fc = 0
          fs = 0
          fb = 0
        }
        for (let k = 0; k <= d; k += 1) {
          if (
            i > 0 &&
            key(
              state.count[base + k],
              state.skipped[base + k],
              state.blank[base + k],
            ) < key(fc, fs, fb)
          ) {
            fc = state.count[base + k]
            fs = state.skipped[base + k]
            fb = state.blank[base + k]
          }
          state.count[base + k] = fc + costCount[base + k]
          state.skipped[base + k] = fs + costSkipped[base + k]
          state.blank[base + k] = fb + costBlank[base + k]
        }
      }
    })
  }
  return states.map((state, m) => {
    let count = Infinity
    let skipped = Infinity
    let blank = Infinity
    for (let n = 0; n < cells; n += 1) {
      if (
        keys[m](state.count[n], state.skipped[n], state.blank[n]) <
        keys[m](count, skipped, blank)
      ) {
        count = state.count[n]
        skipped = state.skipped[n]
        blank = state.blank[n]
      }
    }
    return { count, pixels: total - skipped - blank, skipped, blank, total }
  })
}

/**
 * Judges one pair from its two measures (see `bestAlignments`). A measure with
 * more than 10 % of the area left out is indeterminate; otherwise one that
 * fails `enough` is a violation. The pair is a violation if either measure is,
 * else indeterminate if either is, else a pass. Returns the distinct
 * violation messages and, when there are none, the indeterminate ones.
 */
export function judgePair(measures, mode, names, paletteName) {
  const faulty = new Set()
  const unclear = new Set()
  for (const { count, pixels, skipped, total } of measures) {
    if (skipped > 0.1 * total) {
      unclear.add(
        `regions ${names}: too many pixels lie between ink and paper (${skipped} of ${total}), so they cannot be compared`,
      )
    } else if (!enough(count, pixels)) {
      faulty.add(
        mode === 'forced'
          ? `regions ${names} look the same in the ${paletteName} palette`
          : `regions ${names} differ only in colour`,
      )
    }
  }
  return {
    faults: [...faulty],
    unclear: faulty.size > 0 ? [] : [...unclear],
  }
}

/**
 * Compares the regions of each group at rest, for the items of one condition.
 * `load(slug, fixture)` loads a fixture under the condition and returns why the
 * condition did not take effect, or null. Returns one outcome per item.
 */
export async function measureDistinct({
  page,
  cdp,
  condition,
  items,
  palette: getPalette,
  load,
}) {
  const kit = { page, cdp, condition, pointer: null }
  const captured = new Map()
  const needed = new Map()
  for (const item of items) {
    for (const decl of item.group) {
      needed.set(`${item.page.slug}/${decl.fixture}`, [
        item.page.slug,
        decl.fixture,
      ])
    }
  }
  for (const [slug, fixture] of needed.values()) {
    const failure = (await load(slug, fixture)) ?? (await restFailure(page))
    for (const item of items) {
      if (item.page.slug !== slug) continue
      for (const decl of item.group) {
        if (decl.fixture !== fixture) continue
        const id = `${slug}/${decl.id}`
        if (failure) {
          captured.set(id, { undecided: failure })
          continue
        }
        const located = await page.evaluate(locateRegion, {
          selector: decl.selector,
          scope: null,
          pseudo: decl.pseudo,
        })
        if (located.reason) {
          captured.set(id, {
            undecided: `region ${decl.id}: ${located.reason}`,
          })
          continue
        }
        let image
        try {
          image = await capture(kit)
        } catch (error) {
          if (!(error instanceof DisturbedCapture)) throw error
          captured.set(id, {
            undecided: `the measurement failed: ${error.message}`,
          })
          continue
        }
        const { area, undecided } = await regionBox(kit, decl, located, image)
        captured.set(
          id,
          undecided
            ? { undecided }
            : { image: crop(image, area), text: located.text },
        )
      }
    }
  }
  const palette = getPalette()
  const named = palette && paletteText(palette.name, palette.colours)
  return items.map((item) => {
    const mode = VISUAL_CHECKS[item.checks[0]].distinct
    const faults = []
    const undecided = []
    let pairs = 0
    const regions = item.group.map((decl) => ({
      decl,
      ...captured.get(`${item.page.slug}/${decl.id}`),
    }))
    for (const region of regions) {
      if (region.undecided) undecided.push(region.undecided)
    }
    for (let i = 0; i < regions.length; i += 1) {
      for (let j = i + 1; j < regions.length; j += 1) {
        const a = regions[i]
        const b = regions[j]
        if (a.undecided || b.undecided) continue
        const names = `${a.decl.id} and ${b.decl.id}`
        if (Math.abs(a.image.height - b.image.height) > 1) {
          undecided.push(
            `regions ${names} differ in height (${a.image.width} × ${a.image.height} px and ${b.image.width} × ${b.image.height} px), so they cannot be compared`,
          )
          continue
        }
        if (a.text !== b.text) {
          undecided.push(
            `regions ${names} differ in text ("${a.text}" and "${b.text}"), so they cannot be compared`,
          )
          continue
        }
        pairs += 1
        const verdict = judgePair(
          bestAlignments(a.image, b.image, mode),
          mode,
          names,
          palette?.name,
        )
        if (verdict.faults.length > 0) faults.push(...verdict.faults)
        else undecided.push(...verdict.unclear)
      }
    }
    const prefix = named ? `${named}: ` : ''
    const ids = item.group.map((decl) => decl.id).join(', ')
    if (faults.length > 0) {
      return {
        item,
        checker: item.checks[0],
        result: 'violation',
        detail: `${prefix}${faults.join('; ')}`,
      }
    }
    if (undecided.length > 0) {
      return {
        item,
        checker: item.checks[0],
        result: 'indeterminate',
        detail: `${prefix}${undecided.join('; ')}`,
      }
    }
    return {
      item,
      checker: item.checks[0],
      result: 'pass',
      detail: `${prefix}${pairs} pair(s) of regions differ (${ids})`,
    }
  })
}
