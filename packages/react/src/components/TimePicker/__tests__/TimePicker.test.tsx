import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { TimePicker, type TimePickerProps } from '../TimePicker'

afterEach(cleanup)

const field = () =>
  screen.getByRole('combobox', { name: 'Appointment time' }) as HTMLInputElement
const type = (value: string) => {
  act(() => {
    field().focus()
  })
  fireEvent.change(field(), { target: { value } })
}
const options = () =>
  screen.getAllByRole('option').map((option) => option.textContent)

const server = (props: TimePickerProps) => {
  const container = document.createElement('div')
  container.innerHTML = renderToString(<TimePicker {...props} />)
  return container
}
const serverOptions = (props: TimePickerProps) =>
  Array.from(server(props).querySelectorAll('li'), (li) => li.textContent)

describe('TimePicker', () => {
  it('lists every half hour of the day by default', () => {
    const list = serverOptions({ label: 'Appointment time' })
    expect(list).toHaveLength(48)
    expect(list.slice(0, 3)).toEqual(['12:00am', '12:30am', '1:00am'])
    expect(list.slice(23, 26)).toEqual(['11:30am', '12:00pm', '12:30pm'])
    expect(list.at(-1)).toBe('11:30pm')
  })

  it.each(['', '9am', '09:00:00'])(
    'lists from the default for a minTime or maxTime of "%s"',
    (time) => {
      const fromMin = serverOptions({
        label: 'Appointment time',
        minTime: time,
        maxTime: '01:00',
      })
      expect(fromMin).toEqual(['12:00am', '12:30am', '1:00am'])
      const toMax = serverOptions({
        label: 'Appointment time',
        minTime: '22:30',
        maxTime: time,
      })
      expect(toMax).toEqual(['10:30pm', '11:00pm', '11:30pm'])
    },
  )

  it.each(['24:00', '99:00'])('ends a maxTime of %s at 23:59', (maxTime) => {
    expect(
      serverOptions({
        label: 'Appointment time',
        minTime: '23:00',
        maxTime,
      }),
    ).toEqual(['11:00pm', '11:30pm'])
  })

  it.each([
    [0, ['9:00am', '9:30am', '10:00am']],
    [-15, ['9:00am', '9:01am', '9:02am']],
  ])('lists from a step of %d as times.ts does', (step, first) => {
    const list = serverOptions({
      label: 'Appointment time',
      minTime: '09:00',
      maxTime: '10:00',
      step,
    })
    expect(list.slice(0, 3)).toEqual(first)
    expect(list).toHaveLength(step === 0 ? 3 : 61)
  })

  it('lists the times from minTime to maxTime at step', () => {
    expect(
      serverOptions({
        label: 'Appointment time',
        minTime: '09:15',
        maxTime: '10:00',
        step: 20,
      }),
    ).toEqual(['9:15am', '9:35am', '9:55am'])
    expect(
      serverOptions({
        label: 'Appointment time',
        minTime: '00:00',
        maxTime: '00:00',
      }),
    ).toEqual(['12:00am'])
  })

  it('renders the hint, its reference and the option ids', () => {
    const container = server({
      label: 'Appointment time',
      id: 'visit',
      minTime: '09:00',
      maxTime: '10:00',
      step: 60,
    })
    const input = container.querySelector('input') as HTMLInputElement
    expect(container.querySelector('#visit-hint')?.textContent).toBe(
      'hh:mm am or pm',
    )
    expect(input.getAttribute('aria-describedby')).toBe('visit-hint')
    expect(Array.from(container.querySelectorAll('li'), (li) => li.id)).toEqual(
      ['visit-option-900-am', 'visit-option-1000-am'],
    )
  })

  it.each([
    ['1', ['10:00am', '11:00am', '12:00pm', '1:00pm']],
    ['1:', ['1:00pm']],
    ['10:00', ['10:00am']],
    ['4p', ['4:00pm']],
    ['11A', ['11:00am']],
    ['9p', ['No results found']],
    ['00', ['No results found']],
    ['0', ['No results found']],
    ['09', ['9:00am']],
    ['09:00am', ['9:00am']],
    ['09:00AM', ['9:00am']],
    ['04p', ['4:00pm']],
    ['01', ['1:00pm']],
    ['010', ['No results found']],
    ['10', ['10:00am']],
    ['11', ['11:00am']],
    ['12', ['12:00pm']],
  ])('matches %s from the start of each time', (typed, expected) => {
    render(
      <TimePicker
        label="Appointment time"
        minTime="09:00"
        maxTime="17:00"
        step={60}
      />,
    )
    type(typed)
    expect(options()).toEqual(expected)
  })

  it('takes every time of the hour for a leading zero with "p"', () => {
    render(<TimePicker label="Appointment time" />)
    type('04p')
    expect(options()).toEqual(['4:00pm', '4:30pm'])
  })

  it('reports the chosen time, and follows value when controlled', () => {
    const onValueChange = vi.fn()
    render(
      <TimePicker
        label="Appointment time"
        value="12:00am"
        onValueChange={onValueChange}
      />,
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Toggle the dropdown list' }),
    )
    fireEvent.click(screen.getByRole('option', { name: '1:00pm' }))
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('1:00pm')
    expect(field().value).toBe('12:00am')
  })

  it('drops the generated attributes passed despite the types', () => {
    const passed = {
      'aria-activedescendant': 'x',
      'aria-describedby': 'x',
      'aria-expanded': true,
      'aria-controls': 'x',
      'aria-label': 'x',
      'aria-labelledby': 'x',
      role: 'textbox',
      type: 'time',
      hidden: true,
      autoComplete: 'on',
      list: 'x',
      readOnly: true,
    } as unknown as Partial<TimePickerProps>
    const input = server({
      ...passed,
      id: 'visit',
      label: 'Appointment time',
    } as TimePickerProps).querySelector('input') as HTMLInputElement
    expect(input.getAttribute('aria-describedby')).toBe('visit-hint')
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(input.getAttribute('aria-controls')).toBe('visit-list')
    expect(input.getAttribute('role')).toBe('combobox')
    expect(input.getAttribute('type')).toBe('text')
    expect(input.getAttribute('autocomplete')).toBe('off')
    for (const name of [
      'aria-activedescendant',
      'aria-label',
      'aria-labelledby',
      'hidden',
      'list',
      'readonly',
    ]) {
      expect(input.hasAttribute(name)).toBe(false)
    }
  })
})
