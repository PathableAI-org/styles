import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { TextInput } from '../TextInput'
import type { TextInputProps } from '../TextInput'

/** Props as a plain JavaScript caller or a spread object could pass them. */
function untyped(props: Record<string, unknown>): TextInputProps {
  return props as unknown as TextInputProps
}

describe('TextInput password toggle', () => {
  afterEach(cleanup)

  const field = {
    label: 'Password',
    id: 'secret',
    type: 'password',
    passwordToggle: true,
  } as const

  const input = (container: HTMLElement) =>
    container.querySelector('input') as HTMLInputElement

  it('adds a toggle for the field that changes its type and keeps the value', () => {
    const { container, getByRole } = render(<TextInput {...field} />)
    const button = getByRole('button', { name: 'Show password' })
    expect(button.getAttribute('aria-controls')).toBe('secret')
    expect(button.getAttribute('aria-pressed')).toBe('false')
    expect(input(container).type).toBe('password')
    expect(input(container).getAttribute('spellcheck')).toBe('false')
    expect(input(container).hasAttribute('autocapitalize')).toBe(false)

    input(container).value = 'Harbour-light-42'
    fireEvent.click(button)
    expect(button.getAttribute('aria-pressed')).toBe('true')
    expect(input(container).type).toBe('text')
    expect(input(container).getAttribute('autocapitalize')).toBe('off')
    expect(input(container).value).toBe('Harbour-light-42')

    fireEvent.click(button)
    expect(input(container).type).toBe('password')
    expect(input(container).value).toBe('Harbour-light-42')
  })

  it('renders a plain password field with no toggle on the server', () => {
    const html = renderToStaticMarkup(
      <TextInput {...field} defaultPasswordShown />,
    )
    expect(html).toContain('type="password"')
    expect(html).not.toContain('<button')
  })

  it('follows passwordShown and reports each press', () => {
    const onChange = vi.fn()
    const { container, getByRole, rerender } = render(
      <TextInput
        {...field}
        passwordShown={false}
        onPasswordShownChange={onChange}
      />,
    )
    fireEvent.click(getByRole('button', { name: 'Show password' }))
    expect(onChange).toHaveBeenCalledExactlyOnceWith(true)
    expect(input(container).type).toBe('password')

    rerender(
      <TextInput {...field} passwordShown onPasswordShownChange={onChange} />,
    )
    expect(input(container).type).toBe('text')
  })

  it('drops a passed spellCheck or autoCapitalize', () => {
    const { container } = render(
      <TextInput
        {...untyped({
          ...field,
          spellCheck: true,
          autoCapitalize: 'characters',
        })}
      />,
    )
    expect(input(container).getAttribute('spellcheck')).toBe('false')
    expect(input(container).hasAttribute('autocapitalize')).toBe(false)
  })

  it('has no toggle and no wrapper without passwordToggle', () => {
    const { container } = render(<TextInput label="Password" type="password" />)
    expect(container.querySelector('button')).toBeNull()
    expect(container.querySelector('.pathable-text-input')).toBeNull()
    expect(input(container).hasAttribute('spellcheck')).toBe(false)
  })
})
