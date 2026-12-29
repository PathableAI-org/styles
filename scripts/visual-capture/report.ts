/**
 * Render a visual capture manifest as one static, self-contained HTML page.
 * Pure: the caller writes the string beside the manifest. Image paths are the
 * manifest's own, relative to the output directory.
 */

/** One captured pair, as far as the report reads it. */
export interface ReportPair {
  readonly fixture: string
  readonly viewport?: string | null
  readonly condition?: string | null
  readonly status: string
  readonly base?: string | null
  readonly head?: string | null
  readonly diff?: string | null
  readonly differingPixels?: number | null
  readonly sizeMismatch?: boolean | null
  readonly error?: string
}

/** One failed step. */
export interface ReportError {
  readonly step: string
  readonly detail?: string
  readonly log?: string
  readonly tail?: string
}

/** The automatic and captured fixture files. */
export interface ReportSelection {
  readonly automatic?: ReadonlyArray<{
    readonly fixture: string
    readonly new?: boolean
    readonly reasons?: ReadonlyArray<string>
  }>
  readonly captured?: ReadonlyArray<string>
  readonly viewports?: ReadonlyArray<string>
  readonly requested?: {
    readonly fixtures?: ReadonlyArray<string> | null
    readonly viewports?: ReadonlyArray<string> | null
  }
}

/** The capture manifest, typed as far as the report takes it. */
export interface ReportManifest {
  readonly schemaVersion?: number
  readonly outputs?: unknown
  readonly diffConditions?: ReadonlyArray<string>
  readonly verdict?: string
  readonly baseSha?: string
  readonly headSha?: string
  readonly createdAt?: string
  readonly threshold?: number
  readonly revisions?: {
    readonly source?: string
    readonly base?: string
    readonly head?: string
  }
  readonly gate?: { readonly required?: boolean; readonly reason?: string }
  readonly precheck?: { readonly status?: string; readonly reason?: string }
  readonly selection?: ReportSelection
  readonly removedFixtures?: ReadonlyArray<string>
  readonly pairs?: ReadonlyArray<ReportPair>
  readonly errors?: ReadonlyArray<ReportError>
}

const VIEWPORT_ORDER = ['mobile', 'tablet', 'desktop']

const VERDICT_TEXT: Readonly<Record<string, string>> = {
  'not-required':
    'No changed path can lead to a capture, so nothing was built or captured.',
  'no-render-change':
    'The compiled styles outputs are identical and no fixture file changed, so nothing was captured.',
  'no-difference': 'Every capture matched: no pair differs and none is new.',
  review: 'A pair differs or is new, or a build or a capture failed.',
}

const STYLE = `
:root{color-scheme:light dark;--bg:#fff;--fg:#1b1b1b;--muted:#4a4a4a;--line:#c9c9c9;--card:#f4f4f4;--link:#0b4f9c;--bad:#8b0a03;--ok:#1a4480}
@media (prefers-color-scheme:dark){:root{--bg:#121212;--fg:#f0f0f0;--muted:#c4c4c4;--line:#555;--card:#1e1e1e;--link:#8ec1ff;--bad:#ff9d94;--ok:#9ec4ff}}
body{margin:0 auto;max-width:80rem;padding:1rem;background:var(--bg);color:var(--fg);font:1rem/1.5 system-ui,sans-serif}
a{color:var(--link)}
h1,h2,h3{line-height:1.25}
.verdict{display:inline-block;padding:.25rem .75rem;border:2px solid var(--fg);border-radius:.25rem;font-weight:700}
.muted{color:var(--muted)}
.bad{color:var(--bad)}
code,pre{font-family:ui-monospace,monospace;overflow-wrap:anywhere}
pre{white-space:pre-wrap;background:var(--card);padding:.5rem}
table{border-collapse:collapse;width:100%}
th,td{border:1px solid var(--line);padding:.25rem .5rem;text-align:left;vertical-align:top}
.group{border:1px solid var(--line);border-radius:.25rem;padding:0 1rem 1rem;margin:1rem 0}
.pair{margin:1rem 0}
.images{display:flex;flex-wrap:wrap;gap:1rem}
figure{flex:1 1 14rem;min-width:0;margin:0}
figcaption{font-weight:600}
img{max-width:100%;height:auto;border:1px solid var(--line)}
.absent{padding:1rem;border:1px dashed var(--line);color:var(--muted)}
`

/** Escape a value for HTML text and attributes. */
function esc(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** True for a plain relative path: not absolute, no URL scheme. */
function isRelative(path: string | null | undefined): path is string {
  return (
    typeof path === 'string' &&
    path !== '' &&
    !path.startsWith('/') &&
    !path.startsWith('\\') &&
    !path.startsWith('//') &&
    !/^[a-z][a-z0-9+.-]*:/i.test(path) &&
    !/^[a-z]:/i.test(path)
  )
}

function image(path: string | null | undefined, label: string, alt: string) {
  if (!isRelative(path)) {
    return `<figure><figcaption>${esc(label)}</figcaption><div class="absent">${esc(label)}: not available</div></figure>`
  }
  const href = esc(path)
  return `<figure><figcaption>${esc(label)}</figcaption><a href="${href}"><img src="${href}" alt="${esc(alt)}" loading="lazy"></a></figure>`
}

function absent(label: string) {
  return `<figure><figcaption>${esc(label)}</figcaption><div class="absent">${esc(label)}: none (new fixture file)</div></figure>`
}

const viewportRank = (name: string | null | undefined) => {
  const index = VIEWPORT_ORDER.indexOf(name ?? '')
  return index === -1 ? VIEWPORT_ORDER.length : index
}

function comparePairs(a: ReportPair, b: ReportPair) {
  return (
    viewportRank(a.viewport) - viewportRank(b.viewport) ||
    String(a.viewport ?? '').localeCompare(String(b.viewport ?? '')) ||
    String(a.condition ?? '').localeCompare(String(b.condition ?? ''))
  )
}

const where = (pair: ReportPair) =>
  [pair.viewport, pair.condition].filter((part) => part != null).join(' / ')

function pairHtml(pair: ReportPair) {
  const name = `${pair.fixture} ${where(pair)}`
  const facts = [
    `viewport ${pair.viewport ?? 'n/a'}`,
    `condition ${pair.condition ?? 'n/a'}`,
    `status ${pair.status}`,
  ]
  if (pair.differingPixels != null) {
    facts.push(`differing pixels ${pair.differingPixels}`)
  }
  if (pair.sizeMismatch != null) {
    facts.push(`size mismatch ${pair.sizeMismatch ? 'yes' : 'no'}`)
  }
  const caption = `<p><strong>${esc(facts.join(', '))}</strong></p>`
  if (pair.status === 'error') {
    return `<div class="pair">${caption}<pre class="bad">${esc(pair.error)}</pre></div>`
  }
  const base = pair.base
    ? image(pair.base, 'Base', `Base: ${name}`)
    : absent('Base')
  const head = image(pair.head, 'Head', `Head: ${name}`)
  const diff = pair.diff
    ? image(pair.diff, 'Difference', `Difference: ${name}`)
    : absent('Difference')
  return `<div class="pair">${caption}<div class="images">${base}${head}${diff}</div></div>`
}

function band(pairs: ReadonlyArray<ReportPair>) {
  if (
    pairs.some((pair) => pair.status === 'different' || pair.status === 'new')
  ) {
    return 0
  }
  return pairs.some((pair) => pair.status === 'error') ? 1 : 2
}

function groupHtml(fixture: string, pairs: ReadonlyArray<ReportPair>) {
  const shown = pairs
    .filter((pair) => pair.status !== 'same')
    .sort(
      (a, b) =>
        Number(a.status === 'error') - Number(b.status === 'error') ||
        comparePairs(a, b),
    )
  const same = pairs.filter((pair) => pair.status === 'same').sort(comparePairs)
  const sameLine = same.length
    ? `<p class="muted">${same.length} same: ${esc(same.map(where).join('; '))}</p>`
    : ''
  return `<section class="group"><h3><code>${esc(fixture)}</code></h3>${shown.map(pairHtml).join('')}${sameLine}</section>`
}

function list(items: ReadonlyArray<string>) {
  return `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`
}

function codeList(items: ReadonlyArray<string>) {
  return items.length
    ? list(items.map((item) => `<code>${esc(item)}</code>`))
    : '<p>none</p>'
}

function errorsHtml(errors: ReadonlyArray<ReportError>) {
  if (!errors.length) return ''
  const items = errors.map((error) => {
    const text = error.detail ?? error.log ?? ''
    const tail = error.tail ? `<pre>${esc(error.tail)}</pre>` : ''
    return `<li><strong>${esc(error.step)}</strong>: ${esc(text)}${tail}</li>`
  })
  return `<section><h2>Errors</h2><ul class="bad">${items.join('')}</ul></section>`
}

function selectionHtml(
  selection: ReportSelection,
  removed: ReadonlyArray<string>,
) {
  const automatic = selection.automatic ?? []
  const captured = selection.captured ?? []
  const requested = selection.requested ?? {}
  const autoIds = automatic.map((entry) => entry.fixture)
  const differs =
    autoIds.length !== captured.length ||
    autoIds.some((id) => !captured.includes(id))
  const rows = automatic.map(
    (entry) =>
      `<tr><td><code>${esc(entry.fixture)}</code></td><td>${entry.new ? 'new' : ''}</td><td>${esc((entry.reasons ?? []).join('; '))}</td></tr>`,
  )
  const table = rows.length
    ? `<table><thead><tr><th>Fixture file</th><th>New</th><th>Reasons</th></tr></thead><tbody>${rows.join('')}</tbody></table>`
    : '<p>none</p>'
  const asList = (value: ReadonlyArray<string> | null | undefined) =>
    value?.length ? value.join(', ') : 'none'
  return `<section><h2>Selection</h2><h3>Automatic</h3>${table}<h3>Captured</h3>${codeList(captured)}${differs ? '<p class="muted">The captured selection differs from the automatic selection.</p>' : ''}<p>Viewports: ${esc(asList(selection.viewports))}</p><p>Requested fixtures: ${esc(asList(requested.fixtures))}; requested viewports: ${esc(asList(requested.viewports))}</p><h2>Removed fixture files</h2>${codeList(removed)}</section>`
}

/** Render the manifest (as written to JSON) as a self-contained HTML page. */
export function renderReport(manifest: ReportManifest): string {
  const pairs = manifest.pairs ?? []
  const errors = manifest.errors ?? []
  const counts: Record<string, number> = {
    different: 0,
    new: 0,
    same: 0,
    error: 0,
  }
  for (const pair of pairs) counts[pair.status] = (counts[pair.status] ?? 0) + 1

  const byFixture = new Map<string, Array<ReportPair>>()
  for (const pair of pairs) {
    if (!byFixture.has(pair.fixture)) byFixture.set(pair.fixture, [])
    byFixture.get(pair.fixture)!.push(pair)
  }
  const groups = [...byFixture.entries()].sort(
    ([idA, a], [idB, b]) =>
      band(a) - band(b) || String(idA).localeCompare(String(idB)),
  )

  const reasons = [manifest.gate?.reason, manifest.precheck?.reason]
    .filter(Boolean)
    .map((reason) => `<p>${esc(reason)}</p>`)
    .join('')
  const explanation =
    VERDICT_TEXT[manifest.verdict ?? ''] ??
    'See the errors and the manifest for details.'
  const buildNote = errors.length
    ? '<p>A build or capture failed: see the errors below.</p>'
    : ''
  const noPairs = pairs.length
    ? ''
    : `<section><h2>No pairs</h2><p>No pair was captured. ${esc(explanation)}</p>${buildNote}${reasons}</section>`

  const source = manifest.revisions?.source
  const header = `<header><h1>Visual capture report</h1><p>Verdict: <span class="verdict">${esc(manifest.verdict)}</span></p><p>${esc(explanation)}</p><dl><dt>Base</dt><dd><code>${esc(manifest.baseSha)}</code></dd><dt>Head</dt><dd><code>${esc(manifest.headSha)}</code></dd>${source ? `<dt>Revisions source</dt><dd>${esc(source)}</dd>` : ''}<dt>Created</dt><dd>${esc(manifest.createdAt)}</dd><dt>Threshold</dt><dd>${esc(manifest.threshold)}</dd></dl></header>`
  const summary = `<section><h2>Summary</h2><p>${['different', 'new', 'same', 'error'].map((key) => `${counts[key]} ${key}`).join(', ')}</p></section>`
  const pairsHtml = pairs.length
    ? `<section><h2>Pairs</h2>${groups.map(([fixture, items]) => groupHtml(fixture, items)).join('')}</section>`
    : ''

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Visual capture report: ${esc(manifest.verdict)}</title>
<style>${STYLE}</style>
</head>
<body>
${header}
${summary}
${errorsHtml(errors)}
${selectionHtml(manifest.selection ?? {}, manifest.removedFixtures ?? [])}
${noPairs}
${pairsHtml}
</body>
</html>
`
}
