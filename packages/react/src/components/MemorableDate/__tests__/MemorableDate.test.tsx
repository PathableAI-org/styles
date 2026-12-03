import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MemorableDate } from '../MemorableDate'

function render(element: React.ReactElement): Document {
  return new DOMParser().parseFromString(
    renderToStaticMarkup(element),
    'text/html',
  )
}

function controls(doc: Document): Element[] {
  return [...doc.querySelectorAll('input, select')]
}

describe('MemorableDate', () => {
  it('derives the control IDs from the id and uses it as given', () => {
    const doc = render(<MemorableDate legend="Start" id="start" hint="Hint" />)
    expect(controls(doc).map((c) => c.id)).toEqual([
      'start-month',
      'start-day',
      'start-year',
    ])
    expect(doc.querySelector('fieldset')?.id).toBe('')
    expect(doc.querySelector('.pathable-hint')?.id).toBe('start-hint')
    for (const label of doc.querySelectorAll('label')) {
      expect(doc.getElementById(label.htmlFor)).not.toBeNull()
    }
  })

  it('generates unique IDs when none is passed', () => {
    const doc = render(
      <>
        <MemorableDate legend="A" />
        <MemorableDate legend="B" id="" />
      </>,
    )
    const ids = controls(doc).map((c) => c.id)
    expect(new Set(ids).size).toBe(6)
    expect(ids.every((id) => id.length > 0)).toBe(true)
  })

  it('renders the month select with a valueless prompt and twelve months', () => {
    const doc = render(<MemorableDate legend="Start" />)
    const options = [...doc.querySelectorAll('option')]
    expect(options).toHaveLength(13)
    expect(options[0]?.getAttribute('value')).toBe('')
    expect(options[0]?.textContent).toBe('- Select -')
    expect(options[12]?.getAttribute('value')).toBe('12')
    expect(doc.querySelector('.pathable-form-group--select')).not.toBeNull()
  })

  it('renders a text month input', () => {
    const doc = render(<MemorableDate legend="Start" month="text" />)
    expect(doc.querySelector('select')).toBeNull()
    expect(doc.querySelector('.pathable-form-group--select')).toBeNull()
    expect(doc.querySelectorAll('input')).toHaveLength(3)
  })

  it('renders fixed input attributes and an empty value by default', () => {
    const doc = render(<MemorableDate legend="Start" />)
    const [day, year] = [...doc.querySelectorAll('input')]
    expect(day?.getAttribute('value')).toBe('')
    expect(day?.getAttribute('maxlength')).toBe('2')
    expect(day?.getAttribute('pattern')).toBe('[0-9]*')
    expect(day?.getAttribute('inputmode')).toBe('numeric')
    expect(year?.getAttribute('minlength')).toBe('4')
    expect(year?.getAttribute('maxlength')).toBe('4')
  })

  it('keeps a passed value instead of the empty default', () => {
    const doc = render(
      <MemorableDate legend="Start" dayProps={{ defaultValue: '19' }} />,
    )
    expect(doc.querySelector('input')?.getAttribute('value')).toBe('19')
  })

  it('wires the hint to every control', () => {
    const doc = render(<MemorableDate legend="Start" id="s" hint="Hint" />)
    for (const control of controls(doc)) {
      expect(control.getAttribute('aria-describedby')).toBe('s-hint')
      expect(control.hasAttribute('aria-invalid')).toBe(false)
    }
    expect(doc.querySelector('.pathable-form-group--error')).toBeNull()
  })

  it('marks every control invalid in the error state', () => {
    const doc = render(
      <MemorableDate
        legend="Start"
        id="s"
        hint="Hint"
        state="error"
        error="Wrong"
      />,
    )
    expect(doc.querySelector('.pathable-form-group--error')).not.toBeNull()
    expect(doc.getElementById('s-error')?.textContent).toBe('Wrong')
    for (const control of controls(doc)) {
      expect(control.getAttribute('aria-invalid')).toBe('true')
      expect(control.getAttribute('aria-describedby')).toBe('s-hint s-error')
      expect(control.classList.contains('pathable-input--error')).toBe(true)
    }
  })

  it('strips owned attributes from every part at runtime', () => {
    const owned = {
      id: 'x',
      className: 'x',
      'aria-describedby': 'x',
      'aria-invalid': true,
      type: 'number',
      maxLength: 9,
      minLength: 7,
      pattern: 'x',
      inputMode: 'text',
      children: 'injected',
      dangerouslySetInnerHTML: { __html: '<b>injected</b>' },
    }
    const select = render(
      <MemorableDate
        legend="Start"
        id="s"
        {...({
          monthProps: owned,
          dayProps: owned,
          yearProps: owned,
        } as object)}
      />,
    )
    const text = render(
      <MemorableDate
        legend="Start"
        id="s"
        month="text"
        {...({
          monthProps: owned,
          dayProps: owned,
          yearProps: owned,
        } as object)}
      />,
    )
    expect(select.querySelectorAll('option')).toHaveLength(13)
    for (const doc of [select, text]) {
      expect(doc.querySelector('b')).toBeNull()
      expect(doc.body.textContent).not.toContain('injected')
      for (const control of controls(doc)) {
        expect(control.getAttribute('aria-describedby')).toBeNull()
        expect(control.hasAttribute('aria-invalid')).toBe(false)
        expect(control.className).not.toContain('x')
        expect(control.id).toMatch(/^s-/)
      }
    }
    for (const input of text.querySelectorAll('input')) {
      expect(input.getAttribute('type')).toBe('text')
      expect(input.getAttribute('pattern')).toBe('[0-9]*')
      expect(input.getAttribute('inputmode')).toBe('numeric')
    }
    const [month, day, year] = text.querySelectorAll('input')
    expect(month?.hasAttribute('minlength')).toBe(false)
    expect(day?.hasAttribute('minlength')).toBe(false)
    expect(month?.getAttribute('maxlength')).toBe('2')
    expect(day?.getAttribute('maxlength')).toBe('2')
    expect(year?.getAttribute('minlength')).toBe('4')
  })

  it('marks only the controls named in errorParts', () => {
    const doc = render(
      <MemorableDate
        legend="Start"
        id="s"
        hint="Hint"
        state="error"
        error="Wrong"
        errorParts={['day']}
      />,
    )
    const [month, day, year] = controls(doc)
    expect(day?.getAttribute('aria-invalid')).toBe('true')
    expect(day?.classList.contains('pathable-input--error')).toBe(true)
    for (const control of [month, year]) {
      expect(control?.hasAttribute('aria-invalid')).toBe(false)
      expect(control?.classList.contains('pathable-input--error')).toBe(false)
    }
    for (const control of controls(doc)) {
      expect(control.getAttribute('aria-describedby')).toBe('s-hint s-error')
    }
  })

  it('adds part class names after the control classes', () => {
    const doc = render(
      <MemorableDate
        legend="Start"
        dayClassName="u-day"
        monthClassName="u-m"
      />,
    )
    expect(doc.querySelector('select')?.className).toBe('pathable-select u-m')
    expect(doc.querySelector('input')?.className).toBe('pathable-input u-day')
  })

  it('overrides the text', () => {
    const doc = render(
      <MemorableDate
        legend="Start"
        text={{
          month: 'Mes',
          selectPrompt: 'Elegir',
          monthNames: [
            'a',
            'b',
            'c',
            'd',
            'e',
            'f',
            'g',
            'h',
            'i',
            'j',
            'k',
            'l',
          ],
        }}
      />,
    )
    const labels = [...doc.querySelectorAll('label')].map((l) => l.textContent)
    expect(labels).toEqual(['Mes', 'Day', 'Year'])
    expect(doc.querySelector('option')?.textContent).toBe('Elegir')
    expect(doc.querySelectorAll('option')[1]?.textContent).toBe('a')
  })

  it('passes native attributes and className to the fieldset', () => {
    const doc = render(
      <MemorableDate legend="Start" className="extra" disabled />,
    )
    const fieldset = doc.querySelector('fieldset')
    expect(fieldset?.className).toBe('pathable-fieldset extra')
    expect(fieldset?.disabled).toBe(true)
  })
})
