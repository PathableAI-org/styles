import { act } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { InputMask, type InputMaskProps } from '../InputMask'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const PHONE = '___-___-____'

const field = () =>
  screen.getByRole('textbox', { name: 'Phone number' }) as HTMLInputElement
const drawn = (container: HTMLElement) =>
  container.querySelector('.pathable-input-mask__content')?.textContent
const typed = (container: HTMLElement) =>
  container.querySelector('.pathable-input-mask__typed')?.textContent
const type = (value: string) => fireEvent.change(field(), { target: { value } })

describe('InputMask before hydration', () => {
  it('has the native placeholder and pattern, and no drawn format', () => {
    const container = document.createElement('div')
    container.innerHTML = renderToString(
      <InputMask
        id="phone"
        label="Phone number"
        hint="For example, 555-012-3456"
        mask={PHONE}
      />,
    )
    const input = container.querySelector('input') as HTMLInputElement
    expect(input.getAttribute('placeholder')).toBe(PHONE)
    expect(input.getAttribute('pattern')).toBe(String.raw`\d{3}-\d{3}-\d{4}`)
    expect(input.getAttribute('inputmode')).toBe('numeric')
    expect(input.getAttribute('type')).toBe('text')
    expect(input.getAttribute('aria-describedby')).toBe('phone-hint')
    expect(input.hasAttribute('maxlength')).toBe(false)
    expect(input.hasAttribute('value')).toBe(false)
    expect(input.parentElement?.classList.contains('pathable-input-mask')).toBe(
      true,
    )
    expect(container.querySelector('.pathable-input-mask__content')).toBeNull()
  })

  it('takes its pattern and keyboard from the charset', () => {
    const container = document.createElement('div')
    container.innerHTML = renderToString(
      <InputMask label="Case number" mask="__-_____" charset="AA-#####" />,
    )
    const input = container.querySelector('input') as HTMLInputElement
    expect(input.getAttribute('pattern')).toBe(String.raw`[A-Za-z]{2}-\d{5}`)
    expect(input.getAttribute('inputmode')).toBe('text')
  })

  it('formats what was typed before the page hydrated', async () => {
    const onValueChange = vi.fn()
    const element = (
      <InputMask
        label="Phone number"
        mask={PHONE}
        onValueChange={onValueChange}
      />
    )
    const container = document.createElement('div')
    container.innerHTML = renderToString(element)
    document.body.append(container)
    ;(container.querySelector('input') as HTMLInputElement).value = '555012'
    let root: Root | undefined
    try {
      root = await act(() => hydrateRoot(container, element))
      expect(container.querySelector('input')?.value).toBe('555-012')
      expect(drawn(container)).toBe('555-012-____')
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith('555-012')
    } finally {
      act(() => root?.unmount())
      container.remove()
    }
  })
})

describe('InputMask after hydration', () => {
  it('draws the format, hidden, and limits the field to its length', () => {
    const { container } = render(
      <InputMask id="phone" label="Phone number" mask={PHONE} />,
    )
    const content = container.querySelector('.pathable-input-mask__content')
    expect(content?.getAttribute('aria-hidden')).toBe('true')
    expect(content?.id).toBe('phone-mask')
    expect(drawn(container)).toBe(PHONE)
    expect(typed(container)).toBeUndefined()
    expect(field().hasAttribute('placeholder')).toBe(false)
    expect(field().getAttribute('maxlength')).toBe('12')
  })

  it.each([
    ['5550123456', '555-012-3456'],
    ['555012', '555-012'],
    ['555', '555'],
    ['555abc0123', '555-012-3'],
    ['555-012-3456', '555-012-3456'],
    ['555012345678', '555-012-3456'],
    ['(555) 012', '555-012'],
    ['abc', ''],
    [' ', ''],
  ])('formats the phone number "%s" as "%s"', (value, formatted) => {
    const { container } = render(
      <InputMask label="Phone number" mask={PHONE} />,
    )
    type(value)
    expect(field().value).toBe(formatted)
    expect(typed(container) ?? '').toBe(formatted)
    expect(drawn(container)).toBe(formatted + PHONE.slice(formatted.length))
  })

  it.each([
    ['CW20418', 'CW-20418'],
    ['cw-20418', 'cw-20418'],
    ['20418', ''],
    ['C2', 'C'],
    ['CWX', 'CW-'],
  ])('formats the case number "%s" as "%s"', (value, formatted) => {
    render(
      <InputMask label="Phone number" mask="__-_____" charset="AA-#####" />,
    )
    type(value)
    expect(field().value).toBe(formatted)
  })

  it('does not double a separator that is a letter or a digit', () => {
    render(<InputMask label="Phone number" mask="+1 ___" />)
    type('5')
    expect(field().value).toBe('+1 5')
    type('+1 55')
    expect(field().value).toBe('+1 55')
    type('')
    expect(field().value).toBe('')
  })

  it('keeps the caret where the user edits in the middle', () => {
    render(<InputMask label="Phone number" mask={PHONE} />)
    type('555012')
    // A "9" typed before the separator: the separator moves before it.
    fireEvent.change(field(), {
      target: { value: '5559-012', selectionStart: 4, selectionEnd: 4 },
    })
    expect(field().value).toBe('555-901-2')
    expect(field().selectionStart).toBe(5)
  })

  it.each([
    ['uncontrolled', { defaultValue: '555' }],
    ['controlled', { value: '555' }],
  ])('reports nothing for a refused character when %s', (_mode, state) => {
    const onValueChange = vi.fn()
    render(
      <InputMask
        label="Phone number"
        mask={PHONE}
        onValueChange={onValueChange}
        {...state}
      />,
    )
    type('555a')
    expect(field().value).toBe('555')
    type('555-')
    expect(field().value).toBe('555')
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('starts from a formatted defaultValue and reports each change', () => {
    const onValueChange = vi.fn()
    const onChange = vi.fn()
    render(
      <InputMask
        label="Phone number"
        mask={PHONE}
        defaultValue="555012"
        onValueChange={onValueChange}
        onChange={onChange}
      />,
    )
    expect(field().value).toBe('555-012')
    type('5550123')
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('555-012-3')
    expect(onChange).toHaveBeenCalledOnce()
  })

  it('shows the value its parent holds when controlled', () => {
    const onValueChange = vi.fn()
    const element = (value: string) => (
      <InputMask
        label="Phone number"
        mask={PHONE}
        value={value}
        onValueChange={onValueChange}
      />
    )
    const { container, rerender } = render(element('555012'))
    expect(field().value).toBe('555-012')
    expect(onValueChange).not.toHaveBeenCalled()
    type('5550123')
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('555-012-3')
    expect(field().value).toBe('555-012')
    rerender(element('555-012-3'))
    expect(field().value).toBe('555-012-3')
    expect(drawn(container)).toBe('555-012-3___')
  })

  it('draws the value a form reset puts back', () => {
    vi.useFakeTimers()
    const { container } = render(
      <form>
        <InputMask label="Phone number" mask={PHONE} defaultValue="555" />
      </form>,
    )
    type('555012')
    act(() => (container.querySelector('form') as HTMLFormElement).reset())
    act(() => vi.advanceTimersByTime(0))
    expect(field().value).toBe('555')
    expect(typed(container)).toBe('555')
  })

  it('drops generated attributes passed despite the types', () => {
    const generated = {
      'aria-describedby': 'other',
      'aria-invalid': true,
      'aria-labelledby': 'other',
      'aria-hidden': true,
      hidden: true,
      maxLength: 3,
      pattern: 'x',
      placeholder: 'x',
      inputMode: 'email',
    } as unknown as InputMaskProps
    render(
      <InputMask {...generated} id="phone" label="Phone number" mask={PHONE} />,
    )
    for (const attribute of [
      'aria-describedby',
      'aria-invalid',
      'aria-labelledby',
      'aria-hidden',
      'hidden',
      'placeholder',
    ]) {
      expect(field().hasAttribute(attribute)).toBe(false)
    }
    expect(field().getAttribute('maxlength')).toBe('12')
    expect(field().getAttribute('pattern')).toBe(String.raw`\d{3}-\d{3}-\d{4}`)
    expect(field().getAttribute('inputmode')).toBe('numeric')
  })

  it('passes the ref, className, type and other attributes to the input', () => {
    const ref = vi.fn()
    render(
      <InputMask
        ref={ref}
        className="margin-top-0"
        name="phone"
        type="tel"
        autoComplete="tel"
        label="Phone number"
        mask={PHONE}
      />,
    )
    expect(ref).toHaveBeenCalledWith(field())
    expect(field().className).toBe(
      'pathable-input pathable-input-mask__field margin-top-0',
    )
    expect(field().getAttribute('name')).toBe('phone')
    expect(field().getAttribute('autocomplete')).toBe('tel')
    expect(field().getAttribute('type')).toBe('tel')
  })
})
