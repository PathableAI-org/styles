import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { Button } from '../Button'

function setup(element: React.ReactElement) {
  return render(element).container.firstElementChild
}

describe('Button', () => {
  it('renders a native button with the base class and no type', () => {
    const el = setup(<Button>Save</Button>)
    expect(el?.tagName).toBe('BUTTON')
    expect(el?.className).toBe('pathable-button')
    expect(el?.hasAttribute('type')).toBe(false)
    expect(el?.textContent).toBe('Save')
  })

  it('passes native attributes through', () => {
    const el = setup(
      <Button type="submit" disabled>
        Save
      </Button>,
    )
    expect(el?.getAttribute('type')).toBe('submit')
    expect(el?.hasAttribute('disabled')).toBe(true)
  })

  it.each([
    ['secondary', 'pathable-button pathable-button--secondary'],
    ['accent-cool', 'pathable-button pathable-button--accent-cool'],
    ['accent-warm', 'pathable-button pathable-button--accent-warm'],
    ['base', 'pathable-button pathable-button--base'],
    ['unstyled', 'pathable-button pathable-button--unstyled'],
    ['default', 'pathable-button'],
  ] as const)('renders the %s variant', (variant, classes) => {
    expect(setup(<Button variant={variant}>Go</Button>)?.className).toBe(
      classes,
    )
  })

  it('renders the outline variant', () => {
    expect(setup(<Button variant="outline">Go</Button>)?.className).toBe(
      'pathable-button pathable-button--outline',
    )
  })

  it('renders the big size and the inverse outline surface', () => {
    expect(setup(<Button size="big">Go</Button>)?.className).toBe(
      'pathable-button pathable-button--big',
    )
    expect(
      setup(
        <Button variant="outline" surface="inverse">
          Go
        </Button>,
      )?.className,
    ).toBe('pathable-button pathable-button--outline pathable-button--inverse')
  })

  it('merges className after the component classes', () => {
    expect(
      setup(
        <Button variant="secondary" className="width-auto">
          Go
        </Button>,
      )?.className,
    ).toBe('pathable-button pathable-button--secondary width-auto')
  })

  it('renders a link with the same classes when given href', () => {
    const el = setup(
      <Button href="/next" variant="outline">
        Next
      </Button>,
    )
    expect(el?.tagName).toBe('A')
    expect(el?.getAttribute('href')).toBe('/next')
    expect(el?.className).toBe('pathable-button pathable-button--outline')
    expect(el?.hasAttribute('type')).toBe(false)
  })
})
