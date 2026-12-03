import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { Select } from '../Select'
import type { SelectProps } from '../Select'

/** Props as a plain JavaScript caller or a spread object could pass them. */
function untyped(props: Record<string, unknown>): SelectProps {
  return props as unknown as SelectProps
}

const options = <option value="a">A</option>
const owned = {
  'aria-describedby': 'mine',
  'aria-invalid': 'true',
  dangerouslySetInnerHTML: { __html: '<option>Injected</option>' },
}

describe('Select', () => {
  afterEach(cleanup)

  it('renders a bare field with no group', () => {
    const { container, getByRole } = render(
      <Select label="Pathway" name="pathway">
        {options}
      </Select>,
    )
    const select = getByRole('combobox', { name: 'Pathway' })
    expect(select.className).toBe('pathable-select')
    expect(select.getAttribute('name')).toBe('pathway')
    expect(container.querySelector('.pathable-form-group')).toBeNull()
    expect(container.querySelector('label')?.getAttribute('for')).toBe(
      select.id,
    )
    expect(select.id).not.toBe('')
  })

  it('wraps a hinted field in a plain form group and describes it', () => {
    const { container, getByRole } = render(
      <Select label="Format" id="format" hint="Change it later.">
        {options}
      </Select>,
    )
    const group = container.querySelector('.pathable-form-group')
    expect(group?.className).toBe('pathable-form-group')
    const select = getByRole('combobox', { name: 'Format' })
    expect(select.getAttribute('aria-describedby')).toBe('format-hint')
    expect(select.hasAttribute('aria-invalid')).toBe(false)
  })

  it('renders the error state with its modifiers and wiring', () => {
    const { container, getByRole } = render(
      <Select
        label="Provider"
        id="provider"
        hint="Hint"
        state="error"
        error="Choose one."
      >
        {options}
      </Select>,
    )
    expect(
      container.querySelector('.pathable-form-group--error'),
    ).not.toBeNull()
    expect(container.querySelector('.pathable-label--error')).not.toBeNull()
    const select = getByRole('combobox', { name: 'Provider' })
    expect(select.className).toBe('pathable-select pathable-input--error')
    expect(select.getAttribute('aria-invalid')).toBe('true')
    expect(select.getAttribute('aria-describedby')).toBe(
      'provider-hint provider-error',
    )
  })

  it('merges className last and forwards native attributes and ref', () => {
    const ref = createRef<HTMLSelectElement>()
    const { getByRole } = render(
      <Select label="Cohort" className="mine" disabled ref={ref}>
        {options}
      </Select>,
    )
    const select = getByRole('combobox', { name: 'Cohort' })
    expect(select.className).toBe('pathable-select mine')
    expect((select as HTMLSelectElement).disabled).toBe(true)
    expect(ref.current).toBe(select)
  })

  it('never carries passed owned attributes on the select', () => {
    const { getByRole } = render(
      <Select {...untyped({ label: 'Name', children: options, ...owned })} />,
    )
    const select = getByRole('combobox', { name: 'Name' })
    expect(select.hasAttribute('aria-describedby')).toBe(false)
    expect(select.hasAttribute('aria-invalid')).toBe(false)
    expect(select.querySelectorAll('option')).toHaveLength(1)
    expect(select.textContent).toBe('A')
  })

  it('keeps its own computed values over passed ones', () => {
    const { getByRole } = render(
      <Select
        {...untyped({
          label: 'Name',
          id: 'name',
          children: options,
          state: 'error',
          error: 'Wrong',
          ...owned,
        })}
      />,
    )
    const select = getByRole('combobox', { name: 'Name' })
    expect(select.getAttribute('aria-invalid')).toBe('true')
    expect(select.getAttribute('aria-describedby')).toBe('name-error')
  })

  it('uses a passed id as given', () => {
    const { getByRole } = render(
      <Select label="Name" id="given">
        {options}
      </Select>,
    )
    expect(getByRole('combobox', { name: 'Name' }).id).toBe('given')
  })
})
