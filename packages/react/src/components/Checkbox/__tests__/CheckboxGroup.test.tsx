import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { Checkbox } from '../Checkbox'
import { CheckboxGroup } from '../CheckboxGroup'
import type { CheckboxGroupProps } from '../CheckboxGroup'

/** Props as a plain JavaScript caller or a spread object could pass them. */
function untyped(props: Record<string, unknown>): CheckboxGroupProps {
  return props as unknown as CheckboxGroupProps
}

describe('CheckboxGroup', () => {
  afterEach(cleanup)

  it('renders the fieldset with the legend first, then the choices', () => {
    const { container, getByRole } = render(
      <CheckboxGroup legend="Which supports?">
        <Checkbox label="Transportation" />
        <Checkbox label="Child care" />
      </CheckboxGroup>,
    )
    const group = getByRole('group', { name: 'Which supports?' })
    expect(group.tagName).toBe('FIELDSET')
    expect(group.className).toBe('pathable-fieldset')
    const legend = group.firstElementChild
    expect(legend?.tagName).toBe('LEGEND')
    expect(legend?.className).toBe('pathable-legend')
    expect(container.querySelectorAll('.pathable-checkbox')).toHaveLength(2)
  })

  it('merges className last and forwards native attributes and ref', () => {
    const ref = createRef<HTMLFieldSetElement>()
    const { getByRole } = render(
      <CheckboxGroup legend="Q" className="mine" disabled id="g" ref={ref}>
        <Checkbox label="A" />
      </CheckboxGroup>,
    )
    const group = getByRole('group') as HTMLFieldSetElement
    expect(group.className).toBe('pathable-fieldset mine')
    expect(group.disabled).toBe(true)
    expect(group.id).toBe('g')
    expect(ref.current).toBe(group)
  })

  it('never carries passed dangerouslySetInnerHTML', () => {
    const { getByRole } = render(
      <CheckboxGroup
        {...untyped({
          legend: 'Q',
          children: <Checkbox label="A" />,
          dangerouslySetInnerHTML: { __html: '<b>Injected</b>' },
        })}
      />,
    )
    expect(getByRole('group').textContent).toBe('QA')
  })
})
