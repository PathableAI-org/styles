import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { Checkbox } from '../Checkbox'
import type { CheckboxProps } from '../Checkbox'

/** Props as a plain JavaScript caller or a spread object could pass them. */
function untyped(props: Record<string, unknown>): CheckboxProps {
  return props as unknown as CheckboxProps
}

describe('Checkbox', () => {
  afterEach(cleanup)

  it('renders the wrapper, the input and the label that follows it', () => {
    const { container, getByRole } = render(
      <Checkbox label="Email" id="email" name="reminders[]" value="email" />,
    )
    const root = container.firstElementChild as HTMLElement
    expect(root.tagName).toBe('DIV')
    expect(root.className).toBe('pathable-checkbox')
    const input = getByRole('checkbox', { name: 'Email' }) as HTMLInputElement
    expect(input.className).toBe('pathable-checkbox__input')
    expect(input.type).toBe('checkbox')
    expect(input.id).toBe('email')
    expect(input.name).toBe('reminders[]')
    expect(input.value).toBe('email')
    const label = input.nextElementSibling
    expect(label?.tagName).toBe('LABEL')
    expect(label?.className).toBe('pathable-checkbox__label')
    expect(label?.getAttribute('for')).toBe('email')
    expect(input.hasAttribute('data-indeterminate')).toBe(false)
  })

  it('renders a description inside the label', () => {
    const { container } = render(
      <Checkbox label="Text" description="Sent the day before." />,
    )
    const description = container.querySelector(
      'label > .pathable-checkbox__label-description',
    )
    expect(description?.textContent).toBe('Sent the day before.')
  })

  it('adds the tile modifier to the input only', () => {
    const { container } = render(<Checkbox label="Text" variant="tile" />)
    expect(container.querySelector('input')?.className).toBe(
      'pathable-checkbox__input pathable-checkbox__input--tile',
    )
    expect(container.firstElementChild?.className).toBe('pathable-checkbox')
  })

  it('draws the dash from the indeterminate prop without setting the property', () => {
    const { getByRole } = render(<Checkbox label="All" indeterminate />)
    const input = getByRole('checkbox') as HTMLInputElement
    expect(input.getAttribute('data-indeterminate')).toBe('')
    expect(input.indeterminate).toBe(false)
  })

  it('generates an id unless one is passed, and falls back when it is empty', () => {
    const { getByRole, rerender } = render(<Checkbox label="A" />)
    const generated = getByRole('checkbox', { name: 'A' }).id
    expect(generated).not.toBe('')
    rerender(<Checkbox label="A" id="" />)
    expect(getByRole('checkbox', { name: 'A' }).id).not.toBe('')
    rerender(<Checkbox label="A" id="given" />)
    expect(getByRole('checkbox', { name: 'A' }).id).toBe('given')
  })

  it('merges className last and forwards native attributes and ref', () => {
    const ref = createRef<HTMLInputElement>()
    const { getByRole } = render(
      <Checkbox
        label="Cohort"
        className="mine"
        variant="tile"
        defaultChecked
        disabled
        aria-disabled="true"
        ref={ref}
      />,
    )
    const input = getByRole('checkbox') as HTMLInputElement
    expect(input.className).toBe(
      'pathable-checkbox__input pathable-checkbox__input--tile mine',
    )
    expect(input.checked).toBe(true)
    expect(input.disabled).toBe(true)
    expect(input.getAttribute('aria-disabled')).toBe('true')
    expect(ref.current).toBe(input)
  })

  it('passes aria-describedby and aria-invalid through', () => {
    const { getByRole } = render(
      <Checkbox label="A" aria-describedby="help" aria-invalid="true" />,
    )
    const input = getByRole('checkbox')
    expect(input.getAttribute('aria-describedby')).toBe('help')
    expect(input.getAttribute('aria-invalid')).toBe('true')
  })

  it('never carries passed owned attributes', () => {
    const { container, getByRole } = render(
      <Checkbox
        {...untyped({
          label: 'Name',
          type: 'text',
          children: 'Injected',
          dangerouslySetInnerHTML: { __html: '<b>Injected</b>' },
          'data-indeterminate': '',
        })}
      />,
    )
    const input = getByRole('checkbox', { name: 'Name' })
    expect(input.getAttribute('type')).toBe('checkbox')
    expect(input.hasAttribute('data-indeterminate')).toBe(false)
    expect(container.textContent).toBe('Name')
  })
})
