import { useState } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ComboBox, type ComboBoxProps } from '../ComboBox'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const OPTIONS = ['Healthcare', 'IT support', 'Logistics']

const field = () =>
  screen.getByRole('combobox', { name: 'Learning pathway' }) as HTMLInputElement
const toggle = () =>
  screen.getByRole('button', { name: 'Toggle the dropdown list' })
const clear = () =>
  screen.queryByRole('button', { name: 'Clear the select contents' })
const type = (value: string) => {
  act(() => {
    field().focus()
  })
  fireEvent.change(field(), { target: { value } })
}
const press = (key: string) => fireEvent.keyDown(field(), { key })

describe('ComboBox', () => {
  it('drops the generated attributes passed despite the types', () => {
    const passed = {
      'aria-activedescendant': 'x',
      'aria-expanded': true,
      'aria-controls': 'x',
      'aria-label': 'x',
      'aria-labelledby': 'x',
      role: 'textbox',
      type: 'search',
      hidden: true,
      autoComplete: 'on',
      readOnly: true,
    } as unknown as Partial<ComboBoxProps>
    const props = {
      ...passed,
      id: 'pathway',
      label: 'Learning pathway',
      options: OPTIONS,
    } as ComboBoxProps
    const container = document.createElement('div')
    container.innerHTML = renderToString(<ComboBox {...props} />)
    const input = container.querySelector('input') as HTMLInputElement
    expect(input.getAttribute('aria-expanded')).toBe('false')
    expect(input.getAttribute('aria-controls')).toBe('pathway-list')
    expect(input.getAttribute('role')).toBe('combobox')
    expect(input.getAttribute('type')).toBe('text')
    expect(input.getAttribute('autocomplete')).toBe('off')
    for (const name of [
      'aria-activedescendant',
      'aria-label',
      'aria-labelledby',
      'hidden',
      'readonly',
    ]) {
      expect(input.hasAttribute(name)).toBe(false)
    }
  })

  it('reports each choice and clearing to onValueChange', () => {
    const onValueChange = vi.fn()
    render(
      <ComboBox
        label="Learning pathway"
        options={OPTIONS}
        onValueChange={onValueChange}
      />,
    )
    type('Lo')
    expect(onValueChange).not.toHaveBeenCalled()
    press('ArrowDown')
    press('Enter')
    expect(onValueChange).toHaveBeenLastCalledWith('Logistics')
    fireEvent.click(clear() as HTMLElement)
    expect(onValueChange).toHaveBeenLastCalledWith('')
    expect(field().value).toBe('')
  })

  it('follows value and does not change it by itself', () => {
    const onValueChange = vi.fn()
    const element = (value: string) => (
      <ComboBox
        label="Learning pathway"
        options={OPTIONS}
        value={value}
        onValueChange={onValueChange}
      />
    )
    const { rerender } = render(element('Healthcare'))
    fireEvent.click(toggle())
    fireEvent.click(screen.getByRole('option', { name: 'IT support' }))
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('IT support')
    expect(field().value).toBe('Healthcare')
    rerender(element('Logistics'))
    expect(field().value).toBe('Logistics')
  })

  it('chooses typed text that is an option, in any case, on leaving', () => {
    render(<ComboBox label="Learning pathway" options={OPTIONS} />)
    type('logistics')
    act(() => {
      field().blur()
    })
    expect(field().value).toBe('Logistics')
    expect(clear()).not.toBeNull()
  })

  it('works when a parent holds the value', () => {
    function Parent() {
      const [value, setValue] = useState('')
      return (
        <ComboBox
          label="Learning pathway"
          options={OPTIONS}
          value={value}
          onValueChange={setValue}
        />
      )
    }
    render(<Parent />)
    fireEvent.click(toggle())
    fireEvent.click(screen.getByRole('option', { name: 'IT support' }))
    expect(field().value).toBe('IT support')
  })

  it('returns to the first value when its form resets', () => {
    vi.useFakeTimers()
    const { container } = render(
      <form>
        <ComboBox
          label="Learning pathway"
          options={OPTIONS}
          defaultValue="Healthcare"
        />
      </form>,
    )
    fireEvent.click(toggle())
    fireEvent.click(screen.getByRole('option', { name: 'Logistics' }))
    act(() => {
      container.querySelector('form')?.reset()
      vi.runAllTimers()
    })
    expect(field().value).toBe('Healthcare')
  })

  it('shows a disabled chosen value with its buttons disabled', () => {
    render(
      <ComboBox
        label="Learning pathway"
        options={OPTIONS}
        defaultValue="Healthcare"
        disabled
      />,
    )
    expect(field().disabled).toBe(true)
    expect((toggle() as HTMLButtonElement).disabled).toBe(true)
    expect((clear() as HTMLButtonElement).disabled).toBe(true)
  })
})
