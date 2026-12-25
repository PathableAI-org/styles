import { createRequire } from 'node:module'
import { useState } from 'react'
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
