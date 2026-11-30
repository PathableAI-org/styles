import { createRef } from 'react'
import { render } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  TextInput,
  type TextInputProps,
  type TextInputState,
  type TextInputWidth,
} from '../TextInput'

function markup(element: React.ReactElement): Element {
  const host = document.createElement('div')
  host.innerHTML = renderToStaticMarkup(element)
  return host
}

describe('TextInput', () => {
  it('renders label, hint, error message then control in the error group', () => {
    const host = markup(
      <TextInput id="n" label="Name" hint="Hint" state="error" error="Wrong" />,
    )
    const group = host.firstElementChild as Element
    expect(group.className).toContain('pathable-form-group--error')
    const children = [...group.children]
    expect(children.map((c) => c.tagName)).toEqual([
      'LABEL',
      'SPAN',
      'SPAN',
      'INPUT',
    ])
    expect(children[1].id).toBe('n-hint')
    expect(children[2].id).toBe('n-error')
    const control = children[3]
    expect(control.getAttribute('aria-describedby')).toBe('n-hint n-error')
    expect(control.getAttribute('aria-invalid')).toBe('true')
  })

  it('uses a given id and derives the hint and error ids', () => {
    const host = markup(
      <TextInput id="abc" label="L" hint="H" state="error" error="E" />,
    )
    expect(host.querySelector('input')?.id).toBe('abc')
    expect(host.querySelector('label')?.getAttribute('for')).toBe('abc')
    expect(host.querySelector('#abc-hint')).not.toBeNull()
    expect(host.querySelector('#abc-error')).not.toBeNull()
  })

  it('generates distinct ids that resolve inside each field', () => {
    const host = markup(
      <>
        <TextInput label="A" hint="a" />
        <TextInput label="B" hint="b" />
      </>,
    )
    const inputs = [...host.querySelectorAll('input')]
    expect(inputs[0].id).not.toBe(inputs[1].id)
    inputs.forEach((input, i) => {
      const label = host.querySelectorAll('label')[i]
      expect(label.getAttribute('for')).toBe(input.id)
      const hintId = input.getAttribute('aria-describedby') as string
      expect(hintId).toBe(`${input.id}-hint`)
      expect(host.querySelectorAll(`[id="${hintId}"]`)).toHaveLength(1)
    })
  })

  it('appends className to the control classes', () => {
    const input = markup(
      <TextInput label="L" width="sm" className="extra" />,
    ).querySelector('input')
    expect(input?.className).toBe('pathable-input pathable-input--sm extra')
  })

  it('adds width and success modifier classes', () => {
    const input = markup(
      <TextInput label="L" width="2xl" state="success" hint="ok" />,
    ).querySelector('input')
    expect(input?.className).toBe(
      'pathable-input pathable-input--2xl pathable-input--success',
    )
  })

  it('renders a textarea when multiline', () => {
    const host = markup(<TextInput label="L" multiline />)
    expect(host.querySelector('input')).toBeNull()
    expect(host.querySelector('textarea')?.className).toBe('pathable-textarea')
  })

  it('forwards a ref to the input element', () => {
    const ref = createRef<HTMLInputElement>()
    const { container } = render(<TextInput label="L" ref={ref} />)
    expect(ref.current).toBe(container.querySelector('input'))
  })

  it('shows no error modifier without an error message', () => {
    const host = markup(<TextInput label="L" state="error" error="" />)
    expect(host.querySelector('.pathable-form-group')).toBeNull()
    expect(host.querySelector('input')?.className).toBe('pathable-input')
  })

  it('shows no success modifier without a hint', () => {
    const input = markup(
      <TextInput label="L" state="success" hint="" />,
    ).querySelector('input')
    expect(input?.className).toBe('pathable-input')
  })

  it('generates an id when the given id is empty', () => {
    const host = markup(<TextInput id="" label="L" hint="H" />)
    const input = host.querySelector('input') as HTMLInputElement
    expect(input.id).not.toBe('')
    expect(host.querySelector('label')?.getAttribute('for')).toBe(input.id)
    expect(input.getAttribute('aria-describedby')).toBe(`${input.id}-hint`)
  })

  it('has no group and no aria-invalid without an error', () => {
    const host = markup(<TextInput label="L" hint="H" />)
    expect(host.querySelector('.pathable-form-group')).toBeNull()
    expect(host.querySelector('input')?.hasAttribute('aria-invalid')).toBe(
      false,
    )
  })
})

describe('TextInputProps types', () => {
  it('rejects an error state without an error message', () => {
    expectTypeOf<{
      label: string
      state: 'error'
    }>().not.toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      state: 'error'
      error: undefined
    }>().not.toExtend<TextInputProps>()
  })

  it('rejects a success state without a hint', () => {
    expectTypeOf<{
      label: string
      state: 'success'
    }>().not.toExtend<TextInputProps>()
  })

  it('accepts valid props', () => {
    expectTypeOf<{
      label: string
      state: 'error'
      error: string
    }>().toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      state: 'success'
      hint: string
    }>().toExtend<TextInputProps>()
    expectTypeOf<{ label: string }>().toExtend<TextInputProps>()
    expectTypeOf<{
      label: string
      multiline: true
    }>().toExtend<TextInputProps>()
  })

  it('has the documented width and state unions', () => {
    expectTypeOf<TextInputWidth>().toEqualTypeOf<
      | 'default'
      | '2xs'
      | 'xs'
      | 'sm'
      | 'small'
      | 'md'
      | 'medium'
      | 'lg'
      | 'xl'
      | '2xl'
    >()
    expectTypeOf<TextInputState>().toEqualTypeOf<
      'default' | 'error' | 'success'
    >()
  })
})
