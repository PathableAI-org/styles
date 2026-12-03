import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { Radio } from '../Radio'
import { RadioGroup } from '../RadioGroup'
import type { RadioGroupProps } from '../RadioGroup'

/** Props as a plain JavaScript caller or a spread object could pass them. */
function untyped(props: Record<string, unknown>): RadioGroupProps {
  return props as unknown as RadioGroupProps
}

describe('RadioGroup', () => {
  afterEach(cleanup)

  it('renders the fieldset with the legend first, then the choices', () => {
    const { container, getByRole } = render(
      <RadioGroup legend="Which supports?">
        <Radio label="Transportation" />
        <Radio label="Child care" />
      </RadioGroup>,
    )
    const group = getByRole('group', { name: 'Which supports?' })
    expect(group.tagName).toBe('FIELDSET')
    expect(group.className).toBe('pathable-fieldset')
    const legend = group.firstElementChild
    expect(legend?.tagName).toBe('LEGEND')
    expect(legend?.className).toBe('pathable-legend')
    expect(container.querySelectorAll('.pathable-radio')).toHaveLength(2)
  })

  it('merges className last and forwards native attributes and ref', () => {
    const ref = createRef<HTMLFieldSetElement>()
    const { getByRole } = render(
      <RadioGroup legend="Q" className="mine" disabled id="g" ref={ref}>
        <Radio label="A" />
      </RadioGroup>,
    )
    const group = getByRole('group') as HTMLFieldSetElement
    expect(group.className).toBe('pathable-fieldset mine')
    expect(group.disabled).toBe(true)
    expect(group.id).toBe('g')
    expect(ref.current).toBe(group)
  })

  it('ends the legend with the visible required marker when required', () => {
    const { getByRole } = render(
      <RadioGroup legend="Which supports?" required>
        <Radio label="A" />
      </RadioGroup>,
    )
    const group = getByRole('group')
    const legend = group.firstElementChild as HTMLElement
    const marker = legend.querySelector('abbr') as HTMLElement
    expect(marker.getAttribute('title')).toBe('required')
    expect(marker.textContent).toBe('*')
    expect(legend.lastElementChild).toBe(marker)
    expect(legend.textContent).toBe('Which supports? *')
    expect(group.hasAttribute('required')).toBe(false)
  })

  it('renders no marker without required', () => {
    const { getByRole } = render(
      <RadioGroup legend="Which supports?">
        <Radio label="A" />
      </RadioGroup>,
    )
    expect(getByRole('group').querySelector('abbr')).toBeNull()
  })

  it('never carries passed dangerouslySetInnerHTML', () => {
    const { getByRole } = render(
      <RadioGroup
        {...untyped({
          legend: 'Q',
          children: <Radio label="A" />,
          dangerouslySetInnerHTML: { __html: '<b>Injected</b>' },
        })}
      />,
    )
    expect(getByRole('group').textContent).toBe('QA')
  })
})
