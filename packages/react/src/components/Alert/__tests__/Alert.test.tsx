import { createRef } from 'react'
import { afterEach, describe, it, expect } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Alert } from '../Alert'

describe('Alert', () => {
  afterEach(cleanup)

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
    render(
      <Alert heading="Warning: due" headingLevel={4} headingClassName="x">
        Soon
      </Alert>,
    )
    const heading = screen.getByRole('heading', { level: 4 })
    expect(heading.className).toBe('pathable-alert__heading x')
    expect(heading.nextElementSibling?.tagName).toBe('P')
  })

  it.each([undefined, null, false, ''])(
    'renders no heading for the empty heading %j',
    (heading) => {
      render(
        <Alert heading={heading} headingLevel={3}>
          Soon
        </Alert>,
      )
      expect(screen.queryByRole('heading')).toBeNull()
    },
  )

  it('renders the list after the text inside the body', () => {
    const { container } = render(
      <Alert list={<ul className="pathable-list">…</ul>}>Fix these</Alert>,
    )
    const text = container.querySelector('.pathable-alert__text')
    expect(text?.nextElementSibling?.tagName).toBe('UL')
    expect(text?.parentElement?.className).toBe('pathable-alert__body')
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
