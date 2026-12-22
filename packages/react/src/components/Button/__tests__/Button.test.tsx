import { afterEach, describe, it, expect, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { Button, type ButtonProps } from '../Button'

afterEach(cleanup)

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

describe('Button toggle', () => {
  const pressedOf = (el: Element | null) => el?.getAttribute('aria-pressed')
  const press = (el: Element | null) => fireEvent.click(el as Element)

  it('turns on and off when uncontrolled and reports each change', () => {
    const onPressedChange = vi.fn()
    const el = setup(
      <Button defaultPressed={false} onPressedChange={onPressedChange}>
        Mute
      </Button>,
    )
    expect(el?.tagName).toBe('BUTTON')
    expect(pressedOf(el)).toBe('false')
    press(el)
    expect(pressedOf(el)).toBe('true')
    press(el)
    expect(pressedOf(el)).toBe('false')
    expect(onPressedChange.mock.calls).toEqual([[true], [false]])
  })

  it('starts pressed with defaultPressed', () => {
    const el = setup(<Button defaultPressed>Mute</Button>)
    expect(pressedOf(el)).toBe('true')
    press(el)
    expect(pressedOf(el)).toBe('false')
  })

  it('follows pressed and does not change by itself', () => {
    const onPressedChange = vi.fn()
    const toggle = (pressed: boolean) => (
      <Button pressed={pressed} onPressedChange={onPressedChange}>
        Mute
      </Button>
    )
    const { container, rerender } = render(toggle(false))
    const el = container.firstElementChild
    press(el)
    expect(onPressedChange.mock.calls).toEqual([[true]])
    expect(pressedOf(el)).toBe('false')
    rerender(toggle(true))
    expect(pressedOf(el)).toBe('true')
    press(el)
    expect(onPressedChange.mock.calls).toEqual([[true], [false]])
    expect(pressedOf(el)).toBe('true')
  })

  it('does not toggle when the consumer onClick prevents the default', () => {
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault())
    const onPressedChange = vi.fn()
    const el = setup(
      <Button
        defaultPressed={false}
        onClick={onClick}
        onPressedChange={onPressedChange}
      >
        Mute
      </Button>,
    )
    press(el)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onPressedChange).not.toHaveBeenCalled()
    expect(pressedOf(el)).toBe('false')
  })

  it('strips an aria-pressed passed in toggle mode', () => {
    const props = {
      defaultPressed: false,
      'aria-pressed': true,
    } as unknown as ButtonProps
    // The client part sets aria-pressed after its props, so only what Button
    // hands it shows that Button stripped the attribute.
    expect(Button(props).props).not.toHaveProperty('aria-pressed')
    const el = setup(<Button {...props} />)
    expect(pressedOf(el)).toBe('false')
    press(el)
    expect(pressedOf(el)).toBe('true')
  })

  it('keeps a consumer aria-pressed on a non-toggle and renders no client part', () => {
    // Button holds no hooks, so calling it shows what it renders: a plain
    // <button>, not the client component.
    expect(Button({ 'aria-pressed': true, children: 'Grid' }).type).toBe(
      'button',
    )
    const el = setup(<Button aria-pressed>Grid</Button>)
    press(el)
    expect(pressedOf(el)).toBe('true')
  })

  it('refuses the toggle on a link', () => {
    const props = { href: '/next', defaultPressed: true }
    const el = setup(<Button {...(props as unknown as ButtonProps)} />)
    expect(el?.tagName).toBe('A')
    expect(el?.hasAttribute('aria-pressed')).toBe(false)
    expect(el?.hasAttribute('defaultpressed')).toBe(false)
  })
})
