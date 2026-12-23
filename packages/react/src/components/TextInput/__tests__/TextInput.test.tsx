import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { TextInput } from '../TextInput'
import type { TextInputProps } from '../TextInput'

/** Props as a plain JavaScript caller or a spread object could pass them. */
function untyped(props: Record<string, unknown>): TextInputProps {
  return props as unknown as TextInputProps
}

const owned = { 'aria-describedby': 'mine', 'aria-invalid': 'true' }

describe('TextInput owned attributes', () => {
  afterEach(cleanup)

  it('never carries a passed aria-describedby or aria-invalid on the input', () => {
    const { getByRole } = render(
      <TextInput {...untyped({ label: 'Name', ...owned })} />,
    )
    const input = getByRole('textbox', { name: 'Name' })
    expect(input.hasAttribute('aria-describedby')).toBe(false)
    expect(input.hasAttribute('aria-invalid')).toBe(false)
  })

  it('keeps its own computed values on the input', () => {
    const { getByRole } = render(
      <TextInput
        {...untyped({
          label: 'Name',
          id: 'name',
          hint: 'Hint',
          state: 'error',
          error: 'Wrong',
          ...owned,
        })}
      />,
    )
    const input = getByRole('textbox', { name: 'Name' })
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-describedby')).toBe('name-hint name-error')
  })

  it('never carries passed values on the textarea, with or without a hint', () => {
    const bare = render(
      <TextInput {...untyped({ label: 'Note', multiline: true, ...owned })} />,
    )
    const textarea = bare.getByRole('textbox', { name: 'Note' })
    expect(textarea.hasAttribute('aria-describedby')).toBe(false)
    expect(textarea.hasAttribute('aria-invalid')).toBe(false)
    bare.unmount()

    const hinted = render(
      <TextInput
        {...untyped({
          label: 'Note',
          id: 'note',
          hint: 'Hint',
          multiline: true,
          ...owned,
        })}
      />,
    )
    const hintedArea = hinted.getByRole('textbox', { name: 'Note' })
    expect(hintedArea.getAttribute('aria-describedby')).toBe('note-hint')
    expect(hintedArea.hasAttribute('aria-invalid')).toBe(false)
  })

  it('uses a passed id as given', () => {
    const { getByRole } = render(<TextInput label="Name" id="given" />)
    expect(getByRole('textbox', { name: 'Name' }).id).toBe('given')
  })
})

describe('TextInput required marker', () => {
  afterEach(cleanup)

  it.each([
    ['single-line', {}],
    ['multiline', { multiline: true }],
  ])('ends a required %s label with the visible marker', (_name, extra) => {
    const { container, getByRole } = render(
      <TextInput {...untyped({ label: 'Name', required: true, ...extra })} />,
    )
    const label = container.querySelector('label') as HTMLLabelElement
    expect(label.textContent).toBe('Name *')
    const marker = label.lastElementChild as HTMLElement
    expect(marker.tagName).toBe('ABBR')
    expect(marker.getAttribute('title')).toBe('required')
    expect(marker.className).toBe('pathable-hint pathable-hint--required')
    expect((getByRole('textbox') as HTMLInputElement).required).toBe(true)
  })

  it('adds no marker when the field is not required', () => {
    const { container } = render(<TextInput label="Name" />)
    expect(container.querySelector('abbr')).toBeNull()
  })
})

describe('TextInput prefix and suffix', () => {
  afterEach(cleanup)

  it('renders a prefix before the input inside the group', () => {
    const { container } = render(
      <TextInput label="Wage" id="wage" prefix="$" className="mine" />,
    )
    const group = container.querySelector('.pathable-input-group') as Element
    expect(group.className).toBe('pathable-input-group')
    expect(group.children).toHaveLength(2)
    const prefix = group.children[0] as HTMLElement
    expect(prefix.className).toBe('pathable-input-prefix')
    expect(prefix.getAttribute('aria-hidden')).toBe('true')
    expect(prefix.textContent).toBe('$')
    const input = group.children[1] as HTMLElement
    expect(input.tagName).toBe('INPUT')
    expect(input.className).toBe('pathable-input mine')
  })

  it('renders a suffix after the input inside the group', () => {
    const { container } = render(<TextInput label="Hours" suffix="hrs." />)
    const group = container.querySelector('.pathable-input-group') as Element
    expect(group.children[0]?.tagName).toBe('INPUT')
    const suffix = group.children[1] as HTMLElement
    expect(suffix.className).toBe('pathable-input-suffix')
    expect(suffix.getAttribute('aria-hidden')).toBe('true')
    expect(suffix.textContent).toBe('hrs.')
  })

  it('shows a numeric 0 affix but not an empty one', () => {
    const zero = render(<TextInput label="A" prefix={0} />)
    expect(
      zero.container.querySelector('.pathable-input-prefix'),
    ).not.toBeNull()
    cleanup()
    for (const empty of [undefined, null, false, true, '']) {
      const { container } = render(<TextInput label="A" prefix={empty} />)
      expect(container.querySelector('.pathable-input-group')).toBeNull()
      cleanup()
      const suffixed = render(<TextInput label="A" suffix={empty} />)
      expect(
        suffixed.container.querySelector('.pathable-input-group'),
      ).toBeNull()
      cleanup()
    }
    const error = render(
      <TextInput label="A" id="a" state="error" prefix="" error="Bad" />,
    )
    expect(error.container.innerHTML).toBe(
      render(<TextInput label="A" id="a" state="error" error="Bad" />).container
        .innerHTML,
    )
  })

  it('puts width and state on the group, not the input', () => {
    const { container } = render(
      <TextInput
        label="Wage"
        prefix="$"
        width="md"
        state="success"
        hint="Checked"
      />,
    )
    expect(container.querySelector('.pathable-input-group')?.className).toBe(
      'pathable-input-group pathable-input-group--md pathable-input-group--success',
    )
    expect(container.querySelector('input')?.className).toBe('pathable-input')
  })

  it('has no form group or label modifier in the error state', () => {
    const { container, getByRole } = render(
      <TextInput
        label="Wage"
        id="wage"
        prefix="$"
        state="error"
        error="Too low"
      />,
    )
    expect(container.querySelector('.pathable-form-group')).toBeNull()
    expect(container.querySelector('.pathable-label--error')).toBeNull()
    expect(container.querySelector('.pathable-input-group')?.className).toBe(
      'pathable-input-group pathable-input-group--error',
    )
    const input = getByRole('textbox', { name: 'Wage' })
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-describedby')).toBe('wage-error')
    expect(container.querySelector('.pathable-error-message')).not.toBeNull()
  })

  it('strips both affixes from a multiline field', () => {
    const { container } = render(
      <TextInput
        {...untyped({
          label: 'Note',
          multiline: true,
          prefix: '$',
          suffix: 'x',
        })}
      />,
    )
    expect(container.querySelector('.pathable-input-group')).toBeNull()
    const textarea = container.querySelector('textarea') as HTMLElement
    expect(textarea.hasAttribute('prefix')).toBe(false)
    expect(textarea.hasAttribute('suffix')).toBe(false)
  })

  it('renders the same markup as before without an affix', () => {
    const { container } = render(
      <TextInput
        label="Name"
        id="name"
        width="sm"
        state="error"
        error="Wrong"
      />,
    )
    expect(container.innerHTML).toBe(
      '<div class="pathable-form-group pathable-form-group--error"><label class="pathable-label pathable-label--error" for="name">Name</label> <span class="pathable-error-message" id="name-error">Wrong</span> <input class="pathable-input pathable-input--sm pathable-input--error" id="name" aria-invalid="true" aria-describedby="name-error" type="text"></div>',
    )
  })
})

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
