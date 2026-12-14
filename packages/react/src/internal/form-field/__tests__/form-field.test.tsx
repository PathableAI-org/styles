import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { fieldDescription } from '../field-description'
import { FormFieldErrorMessage } from '../error-message'
import { FormFieldGroup } from '../form-group'
import { FormFieldHint } from '../hint'
import { FormFieldLabel } from '../label'
import { FormFieldFieldset } from '../fieldset'
import { FormFieldLegend } from '../legend'
import { FormFieldRequiredMarker } from '../required-marker'

const here = dirname(fileURLToPath(import.meta.url))
const fieldDir = resolve(here, '..')

interface FixtureReader {
  readFixtures(
    dir: undefined,
    options: { folders: string[] },
  ): { fixtures: Map<string, { source: string }> }[]
}

// The fixtures package is plain JavaScript without declarations.
const { readFixtures } = createRequire(import.meta.url)(
  '@pathableai/fixtures',
) as FixtureReader

/** The whole text of a fixture file, `<folder>/<state>.html`, from the reader. */
function fixtureSource(path: string): string {
  const [folder, file] = path.split('/')
  const [record] = readFixtures(undefined, { folders: [folder] })
  const fixture = record.fixtures.get(file.replace(/\.html$/, ''))
  if (!fixture) throw new Error(`no fixture ${path}`)
  return fixture.source
}

function parse(html: string): Element {
  const template = document.createElement('template')
  template.innerHTML = html
  const first = template.content.firstElementChild
  if (!first) throw new Error('no element')
  return first
}

function fixtureElement(name: string, selector?: string): Element {
  const template = document.createElement('template')
  template.innerHTML = fixtureSource(`text-input/${name}`)
  const found = selector
    ? template.content.querySelector(selector)
    : template.content.firstElementChild
  if (!found) throw new Error(`no element in ${name}`)
  return found
}

function fixtureIn(path: string, selector: string): Element {
  const template = document.createElement('template')
  template.innerHTML = fixtureSource(path)
  const found = template.content.querySelector(selector)
  if (!found) throw new Error(`no ${selector} in ${path}`)
  return found
}

/** Renames id, for and aria-describedby values by order of first appearance. */
function normaliseIds(tree: unknown): unknown {
  const names = new Map<string, string>()
  const rename = (value: string) =>
    value
      .split(/\s+/)
      .map((id) => {
        if (!names.has(id)) names.set(id, `id-${names.size + 1}`)
        return names.get(id)
      })
      .join(' ')
  const walk = (node: unknown): unknown => {
    if (typeof node === 'string') return node
    const { tag, attrs, children } = node as {
      tag: string
      attrs: Record<string, string>
      children: unknown[]
    }
    const renamed = Object.fromEntries(
      Object.entries(attrs).map(([name, value]) => [
        name,
        ['id', 'for', 'aria-describedby'].includes(name)
          ? rename(value)
          : value,
      ]),
    )
    return { tag, attrs: renamed, children: children.map(walk) }
  }
  return walk(tree)
}

function describeNode(node: Element): unknown {
  const attrs = Object.fromEntries(
    [...node.attributes]
      .map((a) => [
        a.name,
        a.name === 'class' ? a.value.split(/\s+/).sort().join(' ') : a.value,
      ])
      .sort(([a], [b]) => String(a).localeCompare(String(b))),
  )
  const children = [...node.childNodes]
    .map((child) =>
      child.nodeType === 1
        ? describeNode(child as Element)
        : (child.textContent ?? '').replace(/\s+/g, ' ').trim(),
    )
    .filter((child) => child !== '')
  return { tag: node.tagName, attrs, children }
}

function rendered(node: React.ReactElement, selector?: string): unknown {
  const root = parse(renderToStaticMarkup(node))
  return describeNode(
    selector
      ? root.matches(selector)
        ? root
        : root.querySelector(selector)!
      : root,
  )
}

describe('form-field parts match the Text input fixtures', () => {
  it('renders the error group', () => {
    const id = 'text-input-error-employer'
    const d = fieldDescription({ id, hint: undefined, error: 'e' })
    const html = (
      <FormFieldGroup error>
        <FormFieldLabel htmlFor={id} error>
          Employer name
        </FormFieldLabel>
        <FormFieldErrorMessage id={d.errorId!}>
          Enter the name of the participant&apos;s employer.
        </FormFieldErrorMessage>
        <input
          className="pathable-input pathable-input--error"
          id={id}
          name="employer"
          type="text"
          aria-invalid={d['aria-invalid']}
          aria-describedby={d['aria-describedby']}
        />
      </FormFieldGroup>
    )
    expect(rendered(html)).toEqual(describeNode(fixtureElement('error.html')))
  })

  it('renders the default label', () => {
    const fixture = fixtureElement('default.html', 'label')
    const id = fixture.getAttribute('for')!
    const text = fixture.textContent!.trim()
    expect(
      rendered(<FormFieldLabel htmlFor={id}>{text}</FormFieldLabel>),
    ).toEqual(describeNode(fixture))
  })

  it('renders the hint', () => {
    const fixture = fixtureElement('with-hint.html', '.pathable-hint')
    expect(
      rendered(
        <FormFieldHint id={fixture.id}>
          {fixture.textContent!.trim()}
        </FormFieldHint>,
      ),
    ).toEqual(describeNode(fixture))
  })

  it('omits modifiers when error is not set', () => {
    expect(renderToStaticMarkup(<FormFieldGroup>x</FormFieldGroup>)).toBe(
      '<div class="pathable-form-group">x</div>',
    )
  })
})

describe('group parts match the Checkbox, Radio buttons, Memorable date and Form fixtures', () => {
  it.each(['checkbox', 'radio'])('renders the %s fieldset shell', (name) => {
    const fixture = fixtureIn(`${name}/default.html`, 'fieldset')
    const legend = fixture.querySelector('legend')!
    const shell = fixture.cloneNode(true) as Element
    shell.querySelectorAll('.pathable-' + name).forEach((n) => n.remove())
    expect(
      rendered(
        <FormFieldFieldset>
          <FormFieldLegend>{legend.textContent!.trim()}</FormFieldLegend>
        </FormFieldFieldset>,
      ),
    ).toEqual(describeNode(shell))
  })

  it('renders a required label with the marker', () => {
    const fixture = fixtureIn('form/default.html', 'label.pathable-label')
    const id = fixture.getAttribute('for')!
    expect(
      rendered(
        <FormFieldLabel htmlFor={id}>
          Participant name <FormFieldRequiredMarker />
        </FormFieldLabel>,
      ),
    ).toEqual(describeNode(fixture))
  })

  it('renders the required marker in the form note', () => {
    expect(rendered(<FormFieldRequiredMarker />)).toEqual(
      describeNode(fixtureIn('form/default.html', 'p abbr')),
    )
    expect(rendered(<FormFieldRequiredMarker />)).toEqual(
      describeNode(fixtureIn('form/error.html', 'abbr')),
    )
  })

  it('renders the memorable date error fragment', () => {
    const fixture = fixtureIn(
      'memorable-date/error.html',
      '.pathable-form-group',
    )
    const id = 'memorable-date-error'
    const d = fieldDescription({ id, hint: 'h', error: 'e' })
    const described = {
      'aria-invalid': d['aria-invalid'],
      'aria-describedby': d['aria-describedby'],
    }
    const months = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ]
    const html = (
      <FormFieldGroup error>
        <FormFieldFieldset>
          <FormFieldLegend>Program start date</FormFieldLegend>
          <FormFieldHint id={d.hintId!}>
            For example: January 19 2026
          </FormFieldHint>
          <FormFieldErrorMessage id={d.errorId!}>
            Enter a start date that is today or later.
          </FormFieldErrorMessage>
          <div className="pathable-memorable-date">
            <div className="pathable-form-group pathable-form-group--month pathable-form-group--select">
              <FormFieldLabel htmlFor={`${id}-month`}>Month</FormFieldLabel>
              <select
                className="pathable-select pathable-input--error"
                id={`${id}-month`}
                name="start_date_month"
                defaultValue="1"
                {...described}
              >
                <option value="">- Select -</option>
                {months.map((month, index) => (
                  <option key={month} value={index + 1}>
                    {month}
                  </option>
                ))}
              </select>
            </div>
            <div className="pathable-form-group pathable-form-group--day">
              <FormFieldLabel htmlFor={`${id}-day`}>Day</FormFieldLabel>
              <input
                className="pathable-input pathable-input--error"
                type="text"
                id={`${id}-day`}
                name="start_date_day"
                maxLength={2}
                pattern="[0-9]*"
                inputMode="numeric"
                defaultValue="19"
                {...described}
              />
            </div>
            <div className="pathable-form-group pathable-form-group--year">
              <FormFieldLabel htmlFor={`${id}-year`}>Year</FormFieldLabel>
              <input
                className="pathable-input pathable-input--error"
                type="text"
                id={`${id}-year`}
                name="start_date_year"
                minLength={4}
                maxLength={4}
                pattern="[0-9]*"
                inputMode="numeric"
                defaultValue="2025"
                {...described}
              />
            </div>
          </div>
        </FormFieldFieldset>
      </FormFieldGroup>
    )
    expect(normaliseIds(rendered(html))).toEqual(
      normaliseIds(describeNode(fixture)),
    )
  })
})

describe('fieldDescription', () => {
  it('describes a hint', () => {
    const id = 'text-input-with-hint-case-number'
    expect(fieldDescription({ id, hint: 'h', error: undefined })).toEqual({
      hintId: `${id}-hint`,
      errorId: undefined,
      'aria-describedby': `${id}-hint`,
      'aria-invalid': undefined,
    })
  })

  it('describes an error', () => {
    const id = 'text-input-error-employer'
    expect(fieldDescription({ id, hint: undefined, error: 'e' })).toEqual({
      hintId: undefined,
      errorId: `${id}-error`,
      'aria-describedby': `${id}-error`,
      'aria-invalid': true,
    })
  })

  it('lists hint before error', () => {
    expect(
      fieldDescription({ id: 'a', hint: 'h', error: 'e' })['aria-describedby'],
    ).toBe('a-hint a-error')
  })

  it('returns nothing when neither is present', () => {
    for (const empty of [undefined, null, false, '']) {
      expect(fieldDescription({ id: 'a', hint: empty, error: empty })).toEqual({
        hintId: undefined,
        errorId: undefined,
        'aria-describedby': undefined,
        'aria-invalid': undefined,
      })
    }
  })
})

describe('form-field sources', () => {
  const parts = {
    'form-group.tsx': ['form-group.css'],
    'label.tsx': ['label.css'],
    'hint.tsx': ['shared-form-control.css', 'hint.css'],
    'error-message.tsx': ['error-message.css'],
    'fieldset.tsx': ['shared-form-control.css', 'fieldset.css'],
    'legend.tsx': ['legend.css'],
    'required-marker.tsx': ['shared-form-control.css', 'hint.css'],
  }

  it.each(Object.entries(parts))(
    '%s imports its own CSS and the modules it requires',
    (file, css) => {
      const source = readFileSync(resolve(fieldDir, file), 'utf8')
      const imports = [...source.matchAll(/import\s+'([^']+\.css)'/g)].map(
        (m) => m[1],
      )
      expect(imports).toEqual(
        css.map((name) => `@pathableai/styles/css/${name}`),
      )
    },
  )

  it('field-description.ts imports no CSS', () => {
    expect(
      readFileSync(resolve(fieldDir, 'field-description.ts'), 'utf8'),
    ).not.toMatch(/\.css/)
  })

  it.each([...Object.keys(parts), 'field-description.ts'])(
    '%s is stateless and server-safe',
    (file) => {
      const source = readFileSync(resolve(fieldDir, file), 'utf8')
      expect(source).not.toMatch(/use client/)
      expect(source).not.toMatch(
        /useContext|createContext|useState|useReducer|useEffect|useLayoutEffect|useRef|\buse\(|\bon[A-Z]\w*\s*[=:]/,
      )
    },
  )

  it('is not exported from the package entry', () => {
    const entry = readFileSync(resolve(here, '../../../index.ts'), 'utf8')
    expect(entry).not.toMatch(/internal\/form-field/)
    for (const name of [
      'FormFieldGroup',
      'FormFieldLabel',
      'FormFieldHint',
      'FormFieldErrorMessage',
      'FormFieldFieldset',
      'FormFieldLegend',
      'FormFieldRequiredMarker',
      'fieldDescription',
    ]) {
      expect(entry).not.toContain(name)
    }
  })
})
