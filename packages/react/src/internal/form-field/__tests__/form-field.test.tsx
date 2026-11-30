import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { fieldDescription } from '../field-description'
import { FormFieldErrorMessage } from '../error-message'
import { FormFieldGroup } from '../form-group'
import { FormFieldHint } from '../hint'
import { FormFieldLabel } from '../label'

const here = dirname(fileURLToPath(import.meta.url))
const fieldDir = resolve(here, '..')
const fixtureDir = resolve(here, '../../../../../../fixtures/text-input')

function parse(html: string): Element {
  const template = document.createElement('template')
  template.innerHTML = html
  const first = template.content.firstElementChild
  if (!first) throw new Error('no element')
  return first
}

function fixtureElement(name: string, selector?: string): Element {
  const template = document.createElement('template')
  template.innerHTML = readFileSync(resolve(fixtureDir, name), 'utf8')
  const found = selector
    ? template.content.querySelector(selector)
    : template.content.firstElementChild
  if (!found) throw new Error(`no element in ${name}`)
  return found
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
    'form-group.tsx': 'form-group.css',
    'label.tsx': 'label.css',
    'hint.tsx': 'hint.css',
    'error-message.tsx': 'error-message.css',
  }

  it.each(Object.entries(parts))('%s imports only its own CSS', (file, css) => {
    const source = readFileSync(resolve(fieldDir, file), 'utf8')
    const imports = [...source.matchAll(/import\s+'([^']+\.css)'/g)].map(
      (m) => m[1],
    )
    expect(imports).toEqual([`@pathableai/styles/css/${css}`])
  })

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
      'fieldDescription',
    ]) {
      expect(entry).not.toContain(name)
    }
  })
})
