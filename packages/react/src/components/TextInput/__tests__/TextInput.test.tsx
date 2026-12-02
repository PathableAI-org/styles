import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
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
