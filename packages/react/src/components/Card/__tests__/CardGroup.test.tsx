import { createRef } from 'react'
import { afterEach, describe, it, expect } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { CardGroup } from '../CardGroup'
import type { CardGroupProps } from '../CardGroup'

describe('CardGroup', () => {
  afterEach(cleanup)

  it('renders a named list with the group class and role="list"', () => {
    const { container } = render(
      <CardGroup aria-label="Services">
        <li>One</li>
      </CardGroup>,
    )
    expect(container.innerHTML).toBe(
      '<ul aria-label="Services" role="list" class="pathable-card-group"><li>One</li></ul>',
    )
  })

  it('accepts aria-labelledby as the name', () => {
    const { container } = render(
      <CardGroup aria-labelledby="heading">
        <li>One</li>
      </CardGroup>,
    )
    expect(container.firstElementChild?.getAttribute('aria-labelledby')).toBe(
      'heading',
    )
  })

  it('strips a role passed by a plain-JS caller', () => {
    const attributes = {
      role: 'presentation',
      'aria-label': 'Services',
    } as unknown as CardGroupProps
    const { container } = render(<CardGroup {...attributes} />)
    expect(container.firstElementChild?.getAttribute('role')).toBe('list')
  })

  it('merges the class name and passes attributes and ref', () => {
    const ref = createRef<HTMLUListElement>()
    const { container } = render(
      <CardGroup
        aria-label="Services"
        className="maxw-mobile"
        id="group"
        ref={ref}
      />,
    )
    const list = container.firstElementChild
    expect(list?.className).toBe('pathable-card-group maxw-mobile')
    expect(list?.id).toBe('group')
    expect(ref.current).toBe(list)
  })
})
