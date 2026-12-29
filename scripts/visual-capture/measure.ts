/**
 * Screenshot comparison and contrast measurement for the visual capture.
 *
 * `diffRgba` and `collectContrast` run inside the browser page, so each is
 * self-contained: it uses only its arguments and browser globals, and is
 * injected with its source text. The other functions run in Node and are what
 * the tests exercise; `collectContrast` repeats their maths because it cannot
 * import them.
 */

/**
 * The comparison threshold: a pixel differs when its YIQ colour distance
 * exceeds this fraction of the largest possible distance.
 */
export const DIFF_THRESHOLD = 0.01

/**
 * Compare two RGBA buffers of the same size. Writes a difference image into
 * `out` (differing pixels red, others a faded grey copy of `a`) and returns
 * the number of differing pixels. Each pixel is blended over white, then
 * compared by its squared YIQ distance (Kotsarenko and Ramos), against
 * `threshold` squared times the largest distance, 35215.
 */
export function diffRgba(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
  out: Uint8ClampedArray,
  width: number,
  height: number,
  threshold: number,
): number {
  const limit = 35215 * threshold * threshold
  let count = 0
  for (let i = 0; i < width * height * 4; i += 4) {
    const aa = a[i + 3]! / 255
    const ba = b[i + 3]! / 255
    const r1 = 255 + (a[i]! - 255) * aa
    const g1 = 255 + (a[i + 1]! - 255) * aa
    const b1 = 255 + (a[i + 2]! - 255) * aa
    const r2 = 255 + (b[i]! - 255) * ba
    const g2 = 255 + (b[i + 1]! - 255) * ba
    const b2 = 255 + (b[i + 2]! - 255) * ba
    const y =
      (r1 - r2) * 0.29889531 + (g1 - g2) * 0.58662247 + (b1 - b2) * 0.11448223
    const iq =
      (r1 - r2) * 0.59597799 - (g1 - g2) * 0.2741761 - (b1 - b2) * 0.32180189
    const q =
      (r1 - r2) * 0.21147017 - (g1 - g2) * 0.52261711 + (b1 - b2) * 0.31114694
    const delta = 0.5053 * y * y + 0.299 * iq * iq + 0.1957 * q * q
    if (delta > limit) {
      count++
      out[i] = 255
      out[i + 1] = 0
      out[i + 2] = 0
      out[i + 3] = 255
    } else {
      const grey = 255 - (255 - (r1 * 0.299 + g1 * 0.587 + b1 * 0.114)) * 0.1
      out[i] = grey
      out[i + 1] = grey
      out[i + 2] = grey
      out[i + 3] = 255
    }
  }
  return count
}

/** A colour as `[r, g, b, a]`. */
export type Rgba = [number, number, number, number]

/** An opaque colour; alpha, when present, is ignored. */
type Rgb = ReadonlyArray<number>

/** Parse a computed `rgb()` or `rgba()` colour into `[r, g, b, a]`, or `null`. */
export function parseCssColor(value: string): Rgba | null {
  const match = /^rgba?\(([^)]+)\)$/.exec(value.trim())
  if (!match) return null
  const parts = match[1]!
    .split(/[\s,/]+/)
    .filter(Boolean)
    .map(Number)
  if (parts.length < 3 || parts.some(Number.isNaN)) return null
  return [parts[0]!, parts[1]!, parts[2]!, parts.length > 3 ? parts[3]! : 1]
}

/** Blend colour `top` (with alpha) over opaque `bottom`. */
export function composite(top: Rgba, bottom: Rgb): Array<number> {
  const alpha = top[3]
  return [0, 1, 2]
    .map((i) => top[i]! * alpha + bottom[i]! * (1 - alpha))
    .concat(1)
}

/** WCAG relative luminance of an opaque `[r, g, b]`. */
export function relativeLuminance(colour: Rgb): number {
  const [r, g, b] = colour as [number, number, number]
  const channel = (value: number) => {
    const c = value / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** WCAG contrast ratio of two opaque colours, rounded to two decimals. */
export function contrastRatio(foreground: Rgb, background: Rgb): number {
  const [light, dark] = [
    relativeLuminance(foreground),
    relativeLuminance(background),
  ].sort((x, y) => y - x) as [number, number]
  return Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100
}

/** WCAG large text: at least 18 pt (24 px), or 14 pt (18.66 px) and bold. */
export function isLargeText(fontSizePx: number, fontWeight: number): boolean {
  return fontSizePx >= 24 || (fontSizePx >= 18.66 && fontWeight >= 700)
}

/** The AA minimum for text of that size. */
export function minimumRatio(large: boolean): number {
  return large ? 3 : 4.5
}

// The page globals `collectContrast` reads. The tooling program has no DOM
// library, so they are declared here.
interface PageNode {
  readonly nodeType: number
  readonly textContent: string
}

interface PageElement {
  readonly id: string
  readonly tagName: string
  readonly classList: Iterable<string>
  readonly childNodes: Iterable<PageNode>
  readonly parentElement: PageElement | null
  readonly selectedOptions: ArrayLike<PageNode | undefined>
  readonly type: string
  readonly value: string
  readonly placeholder: string
  getBoundingClientRect: () => { width: number; height: number }
  querySelectorAll: (selector: string) => Iterable<PageElement>
}

interface PageStyle {
  readonly backgroundColor: string
  readonly backgroundImage: string
  readonly boxShadow: string
  readonly color: string
  readonly display: string
  readonly fontSize: string
  readonly fontWeight: string
  readonly opacity: string
  readonly outlineColor: string
  readonly outlineStyle: string
  readonly outlineWidth: string
  readonly visibility: string
}

interface PageGlobals {
  readonly document: {
    readonly body: PageElement
    readonly activeElement: PageElement | null
  }
  getComputedStyle: (element: PageElement, pseudo?: string) => PageStyle
}

/** One measured pair of text colours, or one focus indicator. */
export interface ContrastRow {
  kind: string
  foreground?: string
  background: string
  indicator?: string
  element?: string
  ratio: number | null
  large?: boolean
  minimum: number
  needsSample: boolean
  count?: number
  example?: { element: string; text: string }
}

/**
 * Collect text and focus-indicator contrast in the current page, including
 * form-control values and placeholders. Groups text by colour pair and size
 * class, so a page of identical labels is one row. Marks a row `needsSample`
 * when its background is an image or gradient, a colour is not in `rgb()`
 * form, or the element or an ancestor has opacity below 1, because computed
 * styles cannot give the rendered colours then.
 */
export function collectContrast(): Array<ContrastRow> {
  const page = globalThis as unknown as PageGlobals
  const doc = page.document
  const getStyle = (element: PageElement) => page.getComputedStyle(element)
  const parse = (value: string): Rgba | null => {
    const match = /^rgba?\(([^)]+)\)$/.exec(String(value).trim())
    if (!match) return null
    const parts = match[1]!
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map(Number)
    if (parts.length < 3 || parts.some(Number.isNaN)) return null
    return [parts[0]!, parts[1]!, parts[2]!, parts.length > 3 ? parts[3]! : 1]
  }
  const blend = (top: Rgba, bottom: Rgb) =>
    [0, 1, 2]
      .map((i) => top[i]! * top[3] + bottom[i]! * (1 - top[3]))
      .concat(1) as Rgba
  const luminance = (colour: Rgb) => {
    const [r, g, b] = colour as [number, number, number]
    const channel = (value: number) => {
      const c = value / 255
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
  }
  const ratio = (fg: Rgb, bg: Rgb) => {
    const [light, dark] = [luminance(fg), luminance(bg)].sort(
      (x, y) => y - x,
    ) as [number, number]
    return Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100
  }
  const hex = (rgb: Rgb) =>
    `#${rgb
      .slice(0, 3)
      .map((v) => Math.round(v).toString(16).padStart(2, '0'))
      .join('')}`
  const describe = (element: PageElement) => {
    const id = element.id ? `#${element.id}` : ''
    const classes = [...element.classList].slice(0, 2).map((c) => `.${c}`)
    return `${element.tagName.toLowerCase()}${id}${classes.join('')}`
  }
  const backgroundBehind = (element: PageElement) => {
    const layers: Array<Rgba> = []
    let needsSample = false
    for (
      let node: PageElement | null = element;
      node;
      node = node.parentElement
    ) {
      const style = getStyle(node)
      if (style.backgroundImage && style.backgroundImage !== 'none') {
        needsSample = true
      }
      const colour = parse(style.backgroundColor)
      if (!colour) {
        needsSample = true
        continue
      }
      if (colour[3] > 0) layers.push(colour)
      if (colour[3] >= 1) break
    }
    let result: Rgba = [255, 255, 255, 1]
    for (const layer of layers.reverse()) result = blend(layer, result)
    return { colour: result, needsSample }
  }
  // The product of the element's and its ancestors' opacity. Group opacity
  // fades text and background together, which computed colours do not show.
  const opacity = (element: PageElement) => {
    let product = 1
    for (
      let node: PageElement | null = element;
      node;
      node = node.parentElement
    ) {
      product *= Number(getStyle(node).opacity)
    }
    return product
  }
  const visible = (element: PageElement) => {
    const style = getStyle(element)
    const box = element.getBoundingClientRect()
    return (
      box.width > 0 &&
      box.height > 0 &&
      style.visibility !== 'hidden' &&
      style.display !== 'none' &&
      opacity(element) > 0
    )
  }
  // Text a form control renders that is not a text node: its value, the
  // selected option, or its placeholder when it is empty.
  const TEXT_INPUTS =
    /^(text|search|email|url|tel|password|number|date|time|datetime-local|month|week)$/
  const controlText = (element: PageElement) => {
    const tag = element.tagName
    if (tag === 'SELECT') {
      const text = element.selectedOptions[0]?.textContent.trim()
      return text ? { text, pseudo: null } : null
    }
    const textLike =
      tag === 'TEXTAREA' || (tag === 'INPUT' && TEXT_INPUTS.test(element.type))
    if (!textLike) return null
    if (element.value) return { text: element.value, pseudo: null }
    if (element.placeholder) {
      return { text: element.placeholder, pseudo: '::placeholder' }
    }
    return null
  }

  const rows = new Map<string, ContrastRow>()
  const measure = (
    element: PageElement,
    text: string,
    colourValue: string,
    kind: string,
  ) => {
    const style = getStyle(element)
    const background = backgroundBehind(element)
    const translucent = opacity(element) < 1
    const parsed = parse(colourValue)
    const foreground = parsed ? blend(parsed, background.colour) : null
    const size = parseFloat(style.fontSize)
    const weight = Number(style.fontWeight) || 400
    const large = size >= 24 || (size >= 18.66 && weight >= 700)
    const key = foreground
      ? `${kind}|${hex(foreground)}|${hex(background.colour)}|${large}|${translucent}`
      : `${kind}|unparsed|${colourValue}|${large}`
    const row: ContrastRow = rows.get(key) ?? {
      kind,
      foreground: foreground ? hex(foreground) : colourValue,
      background: hex(background.colour),
      ratio: foreground ? ratio(foreground, background.colour) : null,
      large,
      minimum: large ? 3 : 4.5,
      needsSample: background.needsSample || !foreground || translucent,
      count: 0,
      example: { element: describe(element), text: text.slice(0, 40) },
    }
    row.count!++
    row.needsSample ||= background.needsSample
    rows.set(key, row)
  }

  for (const element of doc.body.querySelectorAll('*')) {
    if (!visible(element)) continue
    const control = controlText(element)
    if (control) {
      const colour = control.pseudo
        ? page.getComputedStyle(element, control.pseudo).color
        : getStyle(element).color
      measure(
        element,
        control.text,
        colour,
        control.pseudo ? 'placeholder' : 'text',
      )
      continue
    }
    const ownText = [...element.childNodes]
      .filter((node) => node.nodeType === 3)
      .map((node) => node.textContent.trim())
      .join(' ')
      .trim()
    if (ownText) measure(element, ownText, getStyle(element).color, 'text')
  }

  const focused = doc.activeElement
  const focus: Array<ContrastRow> = []
  if (focused && focused !== doc.body) {
    const style = getStyle(focused)
    const outline = parse(style.outlineColor)
    const width = parseFloat(style.outlineWidth) || 0
    const background = backgroundBehind(focused.parentElement ?? focused)
    if (style.outlineStyle !== 'none' && width > 0 && outline) {
      const colour = blend(outline, background.colour)
      focus.push({
        kind: 'focus',
        element: describe(focused),
        indicator: `outline ${width}px ${hex(colour)}`,
        background: hex(background.colour),
        ratio: ratio(colour, background.colour),
        minimum: 3,
        needsSample: background.needsSample || opacity(focused) < 1,
      })
    } else {
      focus.push({
        kind: 'focus',
        element: describe(focused),
        indicator:
          style.boxShadow && style.boxShadow !== 'none'
            ? `box-shadow ${style.boxShadow}`
            : 'none found in computed styles',
        background: hex(background.colour),
        ratio: null,
        minimum: 3,
        needsSample: true,
      })
    }
  }

  return [...rows.values(), ...focus]
}
