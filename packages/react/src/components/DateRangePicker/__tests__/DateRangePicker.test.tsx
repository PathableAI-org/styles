import { createRequire } from 'node:module'
import { useState } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { DateRangePicker, type DateRangePickerProps } from '../DateRangePicker'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
  vi.setSystemTime(new Date(2026, 5, 22, 12))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const labels = {
  startLabel: 'Program start date',
  endLabel: 'Program end date',
}
type Side = 'start' | 'end'
const field = (side: Side) =>
  screen.getByLabelText(`Program ${side} date`) as HTMLInputElement
const toggle = (side: Side) =>
  screen.getByRole('button', { name: `Toggle ${side} date calendar` })
const open = (side: Side) => fireEvent.click(toggle(side))
const date = (iso: string) =>
  document.querySelector(`[data-value="${iso}"]`) as HTMLButtonElement
const type = (side: Side, value: string) =>
  fireEvent.change(field(side), { target: { value } })
const openDialogs = () => screen.queryAllByRole('dialog')

// The elements' names, attributes and text, without layout white space.
const structure = (node: ParentNode): unknown[] =>
  [...node.childNodes].flatMap((child): unknown[] => {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = (child.textContent ?? '').replace(/\s+/g, ' ').trim()
      return text === '' ? [] : [text]
    }
    if (!(child instanceof Element)) return []
    const attributes = [...child.attributes]
      .map(({ name, value }) => [name, value])
      // A field's value is a property after hydration, and the fixtures do not
      // show the other field as inert, which its own test covers.
      .filter(([name]) => name !== 'value' && name !== 'inert')
      .sort(([a], [b]) => String(a).localeCompare(String(b)))
    return [[child.tagName, attributes, structure(child)]]
  })

// The fixtures package is plain JavaScript without declarations.
const { readFixtures } = createRequire(import.meta.url)(
  '@pathableai/fixtures',
) as {
  readFixtures(
    dir: undefined,
    options: { folders: string[] },
  ): { fixtures: Map<string, { html: string }> }[]
}
const [fixtures] = readFixtures(undefined, { folders: ['date-range-picker'] })

const fixture = (state: string) => {
  const element = document.createElement('div')
  element.innerHTML = fixtures?.fixtures.get(state)?.html ?? ''
  return element
}

const both = {
  defaultStartValue: '06/10/2026',
  defaultEndValue: '06/18/2026',
}

describe('DateRangePicker', () => {
  it.each([
    ['default', {}],
    ['both-dates', both],
    ['disabled', { disabled: true }],
  ])('server renders the %s fixture', (state, props) => {
    const actual = document.createElement('div')
    actual.innerHTML = renderToString(
      <DateRangePicker
        id={`date-range-picker-${state}`}
        {...labels}
        {...props}
      />,
    )
    const values = (root: Element) =>
      [...root.querySelectorAll('input')].map((input) =>
        input.getAttribute('value'),
      )
    expect(structure(actual)).toEqual(structure(fixture(state)))
    expect(values(actual)).toEqual(values(fixture(state)))
  })

  it.each([
    ['end-calendar-open-empty', {}],
    ['end-calendar-open', both],
    ['restricted-range', { minDate: '2026-06-08', maxDate: '2026-07-20' }],
  ])('draws the %s fixture', (state, props) => {
    const { container } = render(
      <DateRangePicker
        id={`date-range-picker-${state}`}
        {...labels}
        {...props}
      />,
    )
    open('end')
    // jsdom keeps the white space that the fixtures break lines with.
    const normal = (root: ParentNode) =>
      JSON.stringify(structure(root)).replace(/" /g, '"')
    expect(normal(container)).toBe(normal(fixture(state)))
  })

  it.each([
    ['typed', () => type('start', '06/12/2026')],
    [
      'chosen',
      () => {
        open('start')
        fireEvent.click(date('2026-06-12'))
      },
    ],
  ])('limits the end calendar by a %s start date', (_, set) => {
    render(<DateRangePicker {...labels} />)
    set()
    open('end')
    expect(date('2026-06-11').disabled).toBe(true)
    expect(date('2026-06-12').disabled).toBe(false)
    expect(document.activeElement).toBe(date('2026-06-12'))
  })

  it('limits the start calendar by the end date, and marks it', () => {
    render(<DateRangePicker {...labels} defaultEndValue="06/18/2026" />)
    open('start')
    expect(date('2026-06-19').disabled).toBe(true)
    expect(date('2026-06-18').disabled).toBe(false)
    expect(date('2026-06-18').className).toContain('--range-date')
    expect(date('2026-06-18').className).not.toContain('--range-date-end')
    expect(document.activeElement).toBe(date('2026-06-18'))
  })

  it('marks the range in the start calendar', () => {
    render(<DateRangePicker {...labels} {...both} />)
    open('start')
    const marks = (iso: string) =>
      [...date(iso).classList].map((name) =>
        name.replace('pathable-date-range-picker__calendar__date', ''),
      )
    expect(marks('2026-06-10')).toEqual(['', '--range-date-start'])
    expect(marks('2026-06-14')).toEqual(['', '--within-range'])
    expect(marks('2026-06-18')).toEqual([
      '',
      '--range-date',
      '--range-date-end',
    ])
  })

  it('does not limit by a date outside the application limits', () => {
    render(
      <DateRangePicker
        {...labels}
        minDate="2026-06-08"
        maxDate="2026-07-20"
        defaultStartValue="08/01/2026"
      />,
    )
    open('end')
    expect(date('2026-06-08').disabled).toBe(false)
  })

  it.each([
    [
      { minDate: '2026-06-08', maxDate: '2026-07-20' },
      'mm/dd/yyyy, from 06/08/2026 to 07/20/2026',
    ],
    [{ minDate: '2026-06-08' }, 'mm/dd/yyyy, from 06/08/2026'],
    [{ maxDate: '2026-07-20' }, 'mm/dd/yyyy, up to 07/20/2026'],
  ])('says the limits %o in both hints', (limits, hint) => {
    render(<DateRangePicker {...labels} {...limits} />)
    expect(screen.getAllByText(hint)).toHaveLength(2)
  })

  it('keeps at most one calendar open', () => {
    render(<DateRangePicker {...labels} />)
    open('start')
    expect(openDialogs()).toHaveLength(1)
    open('end')
    expect(openDialogs().map((box) => box.getAttribute('aria-label'))).toEqual([
      'Choose end date',
    ])
    expect(toggle('start').getAttribute('aria-expanded')).toBe('false')
  })

  it('makes the other field inert while a calendar is open', () => {
    render(<DateRangePicker {...labels} />)
    const inert = (side: Side) => field(side).closest('[inert]') !== null
    open('start')
    expect([inert('start'), inert('end')]).toEqual([false, true])
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect([inert('start'), inert('end')]).toEqual([false, false])
    open('end')
    expect([inert('start'), inert('end')]).toEqual([true, false])
  })

  it('holds its own dates and reports each change', () => {
    const onStart = vi.fn()
    const onEnd = vi.fn()
    render(
      <DateRangePicker
        {...labels}
        {...both}
        onStartValueChange={onStart}
        onEndValueChange={onEnd}
      />,
    )
    open('end')
    fireEvent.click(date('2026-06-19'))
    expect(field('end').value).toBe('06/19/2026')
    expect(field('start').value).toBe('06/10/2026')
    expect(onEnd.mock.calls).toEqual([['06/19/2026']])
    expect(onStart).not.toHaveBeenCalled()
  })

  it('shows the dates the application holds, and limits by them', () => {
    function Parent() {
      const [start, setStart] = useState('06/10/2026')
      return (
        <>
          <DateRangePicker
            {...labels}
            startValue={start}
            onStartValueChange={setStart}
            endValue="06/18/2026"
          />
          <button type="button" onClick={() => setStart('06/15/2026')}>
            Move
          </button>
        </>
      )
    }
    render(<Parent />)
    fireEvent.click(screen.getByRole('button', { name: 'Move' }))
    expect(field('start').value).toBe('06/15/2026')
    type('end', '06/30/2026')
    expect(field('end').value).toBe('06/18/2026')
    open('end')
    expect(date('2026-06-14').disabled).toBe(true)
    expect(date('2026-06-15').disabled).toBe(false)
  })

  it('limits by the first dates again after its form is reset', () => {
    render(
      <form aria-label="Stay">
        <DateRangePicker {...labels} />
      </form>,
    )
    type('start', '06/25/2026')
    act(() => {
      screen.getByRole<HTMLFormElement>('form').reset()
      vi.runAllTimers()
    })
    open('end')
    expect(date('2026-06-01').disabled).toBe(false)
  })

  it('flags an end date before the start date', () => {
    render(<DateRangePicker {...labels} defaultStartValue="06/10/2026" />)
    act(() => {
      field('end').focus()
    })
    type('end', '06/09/2026')
    act(() => {
      field('end').blur()
    })
    expect(field('end').getAttribute('aria-invalid')).toBe('true')
    expect(field('start').getAttribute('aria-invalid')).toBeNull()
  })

  it('flags a start date after the end date', () => {
    render(<DateRangePicker {...labels} defaultEndValue="06/18/2026" />)
    act(() => {
      field('start').focus()
    })
    type('start', '06/19/2026')
    act(() => {
      field('start').blur()
    })
    expect(field('start').getAttribute('aria-invalid')).toBe('true')
    expect(field('end').getAttribute('aria-invalid')).toBeNull()
  })

  it('sends each field under its name', () => {
    render(
      <form aria-label="Stay">
        <DateRangePicker {...labels} {...both} startName="from" endName="to" />
      </form>,
    )
    const data = new FormData(screen.getByRole<HTMLFormElement>('form'))
    expect([...data]).toEqual([
      ['from', '06/10/2026'],
      ['to', '06/18/2026'],
    ])
  })

  it('reports a limit that is not a date once', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<DateRangePicker {...labels} minDate="June" />)
    expect(error.mock.calls).toEqual([
      ['DateRangePicker: `minDate` is not a valid YYYY-MM-DD date: "June".'],
    ])
    error.mockRestore()
  })

  it('drops the generated attributes passed despite the types', () => {
    const passed = {
      'aria-controls': 'x',
      'aria-expanded': true,
      'aria-label': 'x',
      'aria-labelledby': 'x',
      role: 'group',
      hidden: true,
    } as unknown as DateRangePickerProps
    const container = document.createElement('div')
    container.innerHTML = renderToString(
      <DateRangePicker {...passed} {...labels} className="margin-0" />,
    )
    const root = container.firstElementChild as Element
    expect(root.getAttributeNames()).toEqual(['class'])
    expect(root.className).toBe('pathable-date-range-picker margin-0')
  })
})
