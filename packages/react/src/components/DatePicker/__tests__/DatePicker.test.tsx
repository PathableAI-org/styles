import { createRequire } from 'node:module'
import { StrictMode, useState } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { DatePicker, type DatePickerProps } from '../DatePicker'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
  vi.setSystemTime(new Date(2026, 5, 22, 12))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const field = () =>
  screen.getByLabelText('Appointment date') as HTMLInputElement
const toggle = () => screen.getByRole('button', { name: 'Toggle calendar' })
const open = () => fireEvent.click(toggle())
// jsdom drops the space that starts a date button's hidden text.
const day = (name: string) =>
  screen.getByRole('button', {
    name: new RegExp(`^${name.replace(' ', ' ?')}$`),
  }) as HTMLButtonElement
const leave = (value: string) => {
  act(() => {
    field().focus()
  })
  fireEvent.change(field(), { target: { value } })
  act(() => {
    field().blur()
  })
}

/** Opens the month or year list of a field that holds 15 June 2026. */
const openList = (
  list: 'month' | 'year',
  limits: Pick<DatePickerProps, 'minDate' | 'maxDate'> = {},
) => {
  render(
    <DatePicker
      label="Appointment date"
      defaultValue="06/15/2026"
      {...limits}
    />,
  )
  open()
  fireEvent.click(
    day(list === 'month' ? 'June. Select month' : '2026. Select year'),
  )
}
const listButtons = (grid: string) => [
  ...screen.getByRole('grid', { name: grid }).querySelectorAll('button'),
]
const tabStop = (grid: string) => {
  const stops = listButtons(grid).filter((button) => button.tabIndex === 0)
  expect(stops).toHaveLength(1)
  return stops[0] as HTMLButtonElement
}
const enabled = (grid: string) =>
  listButtons(grid)
    .filter((button) => !button.disabled)
    .map((button) => button.textContent)
/** Presses each key in turn; the tab stop and focus follow. */
const expectStops = (grid: string, steps: [key: string, stop: string][]) => {
  for (const [key, stop] of steps) {
    fireEvent.keyDown(document.activeElement as Element, { key })
    expect(tabStop(grid).textContent, key).toBe(stop)
    expect(document.activeElement, key).toBe(tabStop(grid))
  }
}

// The elements' names, attributes and text, without layout white space.
const structure = (node: ParentNode): unknown[] =>
  [...node.childNodes].flatMap((child): unknown[] => {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = (child.textContent ?? '').trim()
      return text === '' ? [] : [text]
    }
    if (!(child instanceof Element)) return []
    const attributes = [...child.attributes]
      .map(({ name, value }) => [name, value])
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
const [fixtures] = readFixtures(undefined, { folders: ['date-picker'] })

describe('DatePicker', () => {
  it.each([
    ['default', {}],
    ['default-date', { defaultValue: '06/15/2026' }],
    ['disabled', { disabled: true }],
  ])('server renders the %s fixture', (state, props) => {
    const actual = document.createElement('div')
    actual.innerHTML = renderToString(
      <DatePicker
        id={`date-picker-${state}`}
        label="Appointment date"
        {...props}
      />,
    )
    const expected = document.createElement('div')
    expected.innerHTML = fixtures?.fixtures.get(state)?.html ?? ''
    expect(structure(actual)).toEqual(structure(expected))
  })

  it('drops the generated attributes passed despite the types', () => {
    const passed = {
      'aria-controls': 'x',
      'aria-expanded': true,
      'aria-label': 'x',
      'aria-labelledby': 'x',
      role: 'combobox',
      type: 'date',
      hidden: true,
      autoComplete: 'on',
      readOnly: true,
      min: '1',
    } as unknown as Partial<DatePickerProps>
    const props = { ...passed, id: 'visit', label: 'Appointment date' }
    const container = document.createElement('div')
    container.innerHTML = renderToString(
      <DatePicker {...(props as DatePickerProps)} />,
    )
    const input = container.querySelector('input') as HTMLInputElement
    expect(input.getAttribute('type')).toBe('text')
    expect(input.getAttribute('autocomplete')).toBe('off')
    for (const name of [
      'aria-controls',
      'aria-expanded',
      'aria-label',
      'aria-labelledby',
      'role',
      'hidden',
      'readonly',
      'min',
    ]) {
      expect(input.hasAttribute(name)).toBe(false)
    }
  })

  it('holds its own value and reports typing and choosing', () => {
    const onValueChange = vi.fn()
    render(
      <DatePicker label="Appointment date" onValueChange={onValueChange} />,
    )
    fireEvent.change(field(), { target: { value: '07/0' } })
    expect(onValueChange).toHaveBeenLastCalledWith('07/0')
    fireEvent.change(field(), { target: { value: '' } })
    open()
    fireEvent.click(day('18 June 2026 Thursday'))
    expect(onValueChange).toHaveBeenLastCalledWith('06/18/2026')
    expect(field().value).toBe('06/18/2026')
  })

  it('follows value and does not change it by itself', () => {
    const onValueChange = vi.fn()
    const element = (value: string) => (
      <DatePicker
        label="Appointment date"
        value={value}
        onValueChange={onValueChange}
      />
    )
    const { rerender } = render(element('06/15/2026'))
    open()
    fireEvent.click(day('18 June 2026 Thursday'))
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('06/18/2026')
    expect(field().value).toBe('06/15/2026')
    fireEvent.change(field(), { target: { value: '01/01/2026' } })
    expect(field().value).toBe('06/15/2026')
    rerender(element('07/04/2026'))
    expect(field().value).toBe('07/04/2026')
  })

  it('works when a parent holds the value', () => {
    function Parent() {
      const [value, setValue] = useState('')
      return (
        <DatePicker
          label="Appointment date"
          value={value}
          onValueChange={setValue}
        />
      )
    }
    render(<Parent />)
    open()
    fireEvent.click(day('18 June 2026 Thursday'))
    expect(field().value).toBe('06/18/2026')
  })

  it.each(['13/45/2026', '02/30/2026', 'soon', '07/21/2026'])(
    'marks %s invalid when the field loses focus',
    (typed) => {
      render(<DatePicker label="Appointment date" maxDate="2026-07-20" />)
      leave(typed)
      expect(field().getAttribute('aria-invalid')).toBe('true')
      leave('06/18/2026')
      expect(field().hasAttribute('aria-invalid')).toBe(false)
    },
  )

  it.each([
    [undefined, 'Enter a valid date as mm/dd/yyyy.'],
    ['Enter the appointment date.', 'Enter the appointment date.'],
  ])(
    'shows a flagged date in error, with invalidMessage %s',
    (invalidMessage, message) => {
      render(
        <>
          <DatePicker
            id="visit"
            label="Appointment date"
            aria-describedby="help"
            {...(invalidMessage === undefined ? {} : { invalidMessage })}
          />
          <p id="help">Weekdays only.</p>
        </>,
      )
      const label = screen.getByText('Appointment date')
      const expectNoError = () => {
        expect(screen.queryByText(message)).toBeNull()
        expect(field().classList).not.toContain('pathable-input--error')
        expect(label.classList).not.toContain('pathable-label--error')
        expect(field().getAttribute('aria-describedby')).toBe('visit-hint help')
      }
      expectNoError()
      leave('13/45/2026')
      const error = screen.getByText(message)
      expect(error.id).toBe('visit-error')
      expect(error.className).toBe('pathable-error-message')
      expect(error.previousElementSibling?.id).toBe('visit-hint')
      expect(field().classList).toContain('pathable-input--error')
      expect(label.classList).toContain('pathable-label--error')
      expect(field().getAttribute('aria-describedby')).toBe(
        'visit-hint visit-error help',
      )
      leave('06/18/2026')
      expectNoError()
    },
  )

  it('disables the month moves past the range and clamps the dates', () => {
    render(
      <DatePicker
        label="Appointment date"
        defaultValue="06/17/2026"
        minDate="2026-06-08"
        maxDate="2026-07-20"
      />,
    )
    open()
    expect(day('Navigate back one month').disabled).toBe(true)
    fireEvent.click(day('Navigate forward one year'))
    expect(day('20 July 2026 Monday').tabIndex).toBe(0)
    expect(day('21 July 2026 Tuesday').disabled).toBe(true)
  })

  it('keeps the calendar closed after being disabled and enabled again', () => {
    const element = (disabled: boolean) => (
      <DatePicker label="Appointment date" disabled={disabled} />
    )
    const { rerender } = render(element(false))
    open()
    rerender(element(true))
    rerender(element(false))
    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it.each([
    [{ minDate: '06/08/2026' }, ['minDate', '06/08/2026']],
    [{ maxDate: '2026-02-30' }, ['maxDate', '2026-02-30']],
    [
      { minDate: '2026-07-20', maxDate: '2026-06-08' },
      ['minDate', '2026-07-20', 'maxDate', '2026-06-08'],
    ],
  ])('reports the date limits %o once in development', (limits, named) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      // StrictMode runs each effect twice: the report must still be one.
      const element = (
        <StrictMode>
          <DatePicker label="Appointment date" {...limits} />
        </StrictMode>
      )
      const { rerender } = render(element)
      rerender(
        <StrictMode>
          <DatePicker label="Appointment date" {...limits} />
        </StrictMode>,
      )
      expect(error).toHaveBeenCalledOnce()
      for (const part of named) {
        expect(error.mock.calls[0]?.[0]).toContain(part)
      }
    } finally {
      error.mockRestore()
    }
  })

  it('reports a different malformed date limit again', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const { rerender } = render(
        <DatePicker label="Appointment date" maxDate="2026-02-30" />,
      )
      rerender(<DatePicker label="Appointment date" maxDate="2026-13-01" />)
      expect(error).toHaveBeenCalledTimes(2)
      expect(error.mock.calls[1]?.[0]).toContain('2026-13-01')
    } finally {
      error.mockRestore()
    }
  })

  it('pages the year list by 12 years and keeps focus', () => {
    openList('year', { minDate: '2000-01-01', maxDate: '2050-12-31' })
    const back = day('Navigate back 12 years')
    const forward = day('Navigate forward 12 years')
    act(() => {
      forward.focus()
    })
    fireEvent.click(forward)
    expect(tabStop('Years 2028 to 2039').textContent).toBe('2038')
    expect(document.activeElement).toBe(forward)
    act(() => {
      back.focus()
    })
    fireEvent.click(back)
    expect(tabStop('Years 2016 to 2027').textContent).toBe('2026')
    expect(document.activeElement).toBe(back)
    fireEvent.click(back)
    expect(tabStop('Years 2004 to 2015').textContent).toBe('2014')
  })

  it.each([
    ['back', '2015-01-01', 'Years 2004 to 2015', '2015'],
    ['forward', '2028-12-31', 'Years 2028 to 2039', '2028'],
  ])(
    'clamps the year list paged %s and focuses its year',
    (direction, limit, grid, year) => {
      openList(
        'year',
        direction === 'back' ? { minDate: limit } : { maxDate: limit },
      )
      const button = day(`Navigate ${direction} 12 years`)
      act(() => {
        button.focus()
      })
      fireEvent.click(button)
      expect(button.disabled).toBe(true)
      expect(tabStop(grid).textContent).toBe(year)
      expect(document.activeElement).toBe(tabStop(grid))
    },
  )

  it.each([
    ['2016-01-01', '2027-12-31', true],
    ['2015-12-31', '2028-01-01', false],
  ])(
    'bounds the 12-year buttons for the range %s to %s',
    (minDate, maxDate, disabled) => {
      openList('year', { minDate, maxDate })
      expect(day('Navigate back 12 years').disabled).toBe(disabled)
      expect(day('Navigate forward 12 years').disabled).toBe(disabled)
    },
  )

  it('disables the months outside the range and keeps the tab stop in it', () => {
    openList('month', { minDate: '2026-03-10', maxDate: '2026-09-20' })
    expect(enabled('Months')).toEqual([
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
    ])
    expectStops('Months', [
      ['PageUp', 'March'],
      ['ArrowLeft', 'March'],
      ['ArrowUp', 'March'],
      ['PageDown', 'September'],
      ['ArrowRight', 'September'],
      ['ArrowDown', 'September'],
      ['End', 'September'],
    ])
  })

  it('disables the years outside the range and keeps the tab stop in it', () => {
    openList('year', { minDate: '2025-06-01', maxDate: '2027-06-30' })
    expect(enabled('Years 2016 to 2027')).toEqual(['2025', '2026', '2027'])
    expectStops('Years 2016 to 2027', [
      ['PageUp', '2025'],
      ['ArrowLeft', '2025'],
      ['ArrowUp', '2025'],
      ['PageDown', '2027'],
      ['ArrowRight', '2027'],
      ['ArrowDown', '2027'],
      ['End', '2027'],
    ])
  })

  it('moves through the month list with its keys', () => {
    openList('month')
    expectStops('Months', [
      ['ArrowLeft', 'May'],
      ['ArrowUp', 'February'],
      ['ArrowDown', 'May'],
      ['Home', 'April'],
      ['End', 'June'],
      ['PageUp', 'January'],
      ['PageDown', 'December'],
    ])
  })

  it('moves through the year list with its keys', () => {
    openList('year')
    expectStops('Years 2016 to 2027', [
      ['ArrowLeft', '2025'],
      ['ArrowUp', '2022'],
      ['ArrowDown', '2025'],
    ])
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowDown' })
    expectStops('Years 2028 to 2039', [
      ['ArrowRight', '2029'],
      ['Home', '2028'],
      ['End', '2030'],
    ])
    fireEvent.keyDown(document.activeElement as Element, { key: 'PageUp' })
    expectStops('Years 2016 to 2027', [['ArrowLeft', '2017']])
    fireEvent.keyDown(document.activeElement as Element, { key: 'PageDown' })
    expect(tabStop('Years 2028 to 2039').textContent).toBe('2029')
  })

  it('keeps the date keys inside the range', () => {
    render(
      <DatePicker
        label="Appointment date"
        defaultValue="06/17/2026"
        minDate="2026-06-08"
        maxDate="2026-07-20"
      />,
    )
    open()
    const press = (key: string, shiftKey: boolean, name: string) => {
      fireEvent.keyDown(document.activeElement as Element, { key, shiftKey })
      expect(document.activeElement).toBe(day(name))
      expect(day(name).tabIndex).toBe(0)
    }
    press('PageUp', false, '8 June 2026 Monday')
    press('ArrowLeft', false, '8 June 2026 Monday')
    press('ArrowUp', false, '8 June 2026 Monday')
    press('Home', false, '8 June 2026 Monday')
    press('PageUp', true, '8 June 2026 Monday')
    press('PageDown', true, '20 July 2026 Monday')
    press('ArrowRight', false, '20 July 2026 Monday')
    press('ArrowDown', false, '20 July 2026 Monday')
    press('End', false, '20 July 2026 Monday')
    press('PageDown', false, '20 July 2026 Monday')
  })

  it('disables the header step buttons at both ends of the range', () => {
    render(
      <DatePicker
        label="Appointment date"
        defaultValue="06/17/2026"
        minDate="2026-06-08"
        maxDate="2026-07-20"
      />,
    )
    open()
    const disabled = () =>
      [
        'back one year',
        'back one month',
        'forward one month',
        'forward one year',
      ].map((name) => day(`Navigate ${name}`).disabled)
    expect(disabled()).toEqual([true, true, false, false])
    fireEvent.click(day('Navigate forward one month'))
    expect(disabled()).toEqual([false, false, true, true])
  })

  it('does not open the calendar of a disabled field', () => {
    render(<DatePicker label="Appointment date" disabled />)
    open()
    expect((toggle() as HTMLButtonElement).disabled).toBe(true)
    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('returns to the first value when its form resets', () => {
    const onValueChange = vi.fn()
    const { container } = render(
      <form>
        <DatePicker
          label="Appointment date"
          defaultValue="06/15/2026"
          onValueChange={onValueChange}
        />
      </form>,
    )
    fireEvent.change(field(), { target: { value: 'soon' } })
    act(() => {
      container.querySelector('form')?.reset()
      vi.runAllTimers()
    })
    expect(field().value).toBe('06/15/2026')
    expect(onValueChange).toHaveBeenLastCalledWith('06/15/2026')
  })

  it('keeps what was typed before the page hydrated', async () => {
    const element = <DatePicker label="Appointment date" />
    const container = document.createElement('div')
    container.innerHTML = renderToString(element)
    document.body.append(container)
    ;(container.querySelector('input') as HTMLInputElement).value = '07/04/2026'
    let root: Root | undefined
    try {
      root = await act(() => hydrateRoot(container, element))
      open()
      expect(day('4 July 2026 Saturday').tabIndex).toBe(0)
    } finally {
      act(() => root?.unmount())
      container.remove()
    }
  })
})
