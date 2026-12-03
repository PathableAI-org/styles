import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { Radio } from '../Radio'
import type { RadioProps } from '../Radio'

/** Props as a plain JavaScript caller or a spread object could pass them. */
function untyped(props: Record<string, unknown>): RadioProps {
  return props as unknown as RadioProps
}

describe('Radio', () => {
  afterEach(cleanup)

  it('renders the wrapper, the input and the label that follows it', () => {
    const { container, getByRole } = render(
      <Radio label="Email" id="email" name="contact" value="email" />,
    )
    const root = container.firstElementChild as HTMLElement
    expect(root.tagName).toBe('DIV')
    expect(root.className).toBe('pathable-radio')
    const input = getByRole('radio', { name: 'Email' }) as HTMLInputElement
    expect(input.className).toBe('pathable-radio__input')
    expect(input.type).toBe('radio')
    expect(input.id).toBe('email')
    expect(input.name).toBe('contact')
    expect(input.value).toBe('email')
    const label = input.nextElementSibling
    expect(label?.tagName).toBe('LABEL')
    expect(label?.className).toBe('pathable-radio__label')
    expect(label?.getAttribute('for')).toBe('email')
  })

  it('renders a description inside the label', () => {
    const { container } = render(
      <Radio label="Text" description="Sent the day before." />,
    )
    const description = container.querySelector(
      'label > .pathable-radio__label-description',
    )
    expect(description?.textContent).toBe('Sent the day before.')
  })

  it('adds the tile modifier to the input only', () => {
    const { container } = render(<Radio label="Text" variant="tile" />)
    expect(container.querySelector('input')?.className).toBe(
      'pathable-radio__input pathable-radio__input--tile',
    )
    expect(container.firstElementChild?.className).toBe('pathable-radio')
  })

  it('generates an id unless one is passed, and falls back when it is empty', () => {
    const { getByRole, rerender } = render(<Radio label="A" />)
    const generated = getByRole('radio', { name: 'A' }).id
    expect(generated).not.toBe('')
    rerender(<Radio label="A" id="" />)
    expect(getByRole('radio', { name: 'A' }).id).not.toBe('')
    rerender(<Radio label="A" id="given" />)
    expect(getByRole('radio', { name: 'A' }).id).toBe('given')
  })

  it('merges className last and forwards native attributes and ref', () => {
    const ref = createRef<HTMLInputElement>()
    const { getByRole } = render(
      <Radio
        label="Cohort"
        className="mine"
        variant="tile"
        defaultChecked
        disabled
        aria-disabled="true"
        ref={ref}
      />,
    )
    const input = getByRole('radio') as HTMLInputElement
    expect(input.className).toBe(
      'pathable-radio__input pathable-radio__input--tile mine',
    )
    expect(input.checked).toBe(true)
    expect(input.disabled).toBe(true)
    expect(input.getAttribute('aria-disabled')).toBe('true')
    expect(ref.current).toBe(input)
  })

  it('passes aria-describedby and aria-invalid through', () => {
    const { getByRole } = render(
      <Radio label="A" aria-describedby="help" aria-invalid="true" />,
    )
    const input = getByRole('radio')
    expect(input.getAttribute('aria-describedby')).toBe('help')
    expect(input.getAttribute('aria-invalid')).toBe('true')
  })

  it('never carries passed owned attributes', () => {
    const { container, getByRole } = render(
      <Radio
        {...untyped({
          label: 'Name',
          type: 'text',
          children: 'Injected',
          dangerouslySetInnerHTML: { __html: '<b>Injected</b>' },
        })}
      />,
    )
    const input = getByRole('radio', { name: 'Name' })
    expect(input.getAttribute('type')).toBe('radio')
    expect(container.textContent).toBe('Name')
  })
})
