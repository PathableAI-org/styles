import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { createRef } from 'react'
import { List } from '../List'

describe('List', () => {
  it('renders a bare ul with the component class and no role', () => {
    const { container } = render(
      <List>
        <li>One</li>
      </List>,
    )
    const list = container.firstElementChild
    expect(list?.tagName).toBe('UL')
    expect(list?.className).toBe('pathable-list')
    expect(list?.hasAttribute('role')).toBe(false)
  })

  it('renders an ol with as="ol"', () => {
    const { container } = render(
      <List as="ol">
        <li>One</li>
      </List>,
    )
    expect(container.firstElementChild?.tagName).toBe('OL')
  })

  it('adds the unstyled class and role="list" for the unstyled marker', () => {
    const { container } = render(
      <List marker="unstyled" aria-label="Contacts">
        <li>One</li>
      </List>,
    )
    const list = container.firstElementChild
    expect(list?.className).toBe('pathable-list pathable-list--unstyled')
    expect(list?.getAttribute('role')).toBe('list')
    expect(list?.getAttribute('aria-label')).toBe('Contacts')
  })

  it('accepts aria-labelledby as the name', () => {
    const { container } = render(
      <List marker="unstyled" aria-labelledby="heading">
        <li>One</li>
      </List>,
    )
    expect(container.firstElementChild?.getAttribute('aria-labelledby')).toBe(
      'heading',
    )
  })

  it('strips a role passed by a plain-JS or spread caller', () => {
    const props = { role: 'presentation' } as Record<string, unknown>
    const plain = render(<List {...props} />).container.firstElementChild
    expect(plain?.hasAttribute('role')).toBe(false)
    const unstyled = render(
      <List {...props} marker="unstyled" aria-label="Names" />,
    ).container.firstElementChild
    expect(unstyled?.getAttribute('role')).toBe('list')
  })

  it('merges className last and passes attributes and ref through', () => {
    const ref = createRef<HTMLUListElement | HTMLOListElement>()
    const { container } = render(
      <List ref={ref} className="extra" data-test="x">
        <li>One</li>
      </List>,
    )
    const list = container.firstElementChild
    expect(list?.className).toBe('pathable-list extra')
    expect(list?.getAttribute('data-test')).toBe('x')
    expect(ref.current).toBe(list)
  })
})
