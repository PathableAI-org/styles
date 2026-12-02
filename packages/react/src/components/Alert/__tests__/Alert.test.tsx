import { createRef } from 'react'
import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { Alert } from '../Alert'

describe('Alert', () => {
  it('renders a div with body and text and no modifier by default', () => {
    const { container } = render(<Alert>Saved</Alert>)
    expect(container.innerHTML).toBe(
      '<div class="pathable-alert"><div class="pathable-alert__body"><p class="pathable-alert__text">Saved</p></div></div>',
    )
  })

  it('adds a modifier for each variant value, including info', () => {
    const { container } = render(
      <Alert status="info" size="slim" icon="no-icon">
        Saved
      </Alert>,
    )
    expect(container.firstElementChild?.className).toBe(
      'pathable-alert pathable-alert--info pathable-alert--slim pathable-alert--no-icon',
    )
  })

  it('renders the heading at the given level before the text', () => {
    const { container } = render(
      <Alert heading="Warning: due" headingLevel={4} headingClassName="x">
        Soon
      </Alert>,
    )
    const heading = container.querySelector('h4')
    expect(heading?.className).toBe('pathable-alert__heading x')
    expect(heading?.nextElementSibling?.tagName).toBe('P')
  })

  it('renders a section, merges class names and passes attributes and ref', () => {
    const ref = createRef<HTMLElement>()
    const { container } = render(
      <Alert
        as="section"
        aria-label="Plan"
        role="status"
        className="mine"
        bodyClassName="b"
        textClassName="t"
        ref={ref}
      >
        Saved
      </Alert>,
    )
    const root = container.firstElementChild
    expect(root?.tagName).toBe('SECTION')
    expect(root?.className).toBe('pathable-alert mine')
    expect(root?.getAttribute('aria-label')).toBe('Plan')
    expect(root?.getAttribute('role')).toBe('status')
    expect(ref.current).toBe(root)
    expect(container.querySelector('.pathable-alert__body.b')).not.toBeNull()
    expect(container.querySelector('.pathable-alert__text.t')).not.toBeNull()
  })
})
