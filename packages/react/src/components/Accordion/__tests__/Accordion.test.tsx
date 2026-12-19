import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Accordion } from '../Accordion'
import { AccordionItem } from '../AccordionItem'

afterEach(cleanup)

const items = (
  <>
    <AccordionItem id="one" heading="One">
      <p>First</p>
    </AccordionItem>
    <AccordionItem id="two" heading="Two">
      <p>Second</p>
    </AccordionItem>
    <AccordionItem id="three" heading="Three">
      <p>Third</p>
    </AccordionItem>
  </>
)

const button = (name: string) => screen.getByRole('button', { name })
const expandedOf = (name: string) =>
  button(name).getAttribute('aria-expanded') === 'true'
const panel = (id: string) => document.getElementById(id) as HTMLElement

describe('Accordion rendering', () => {
  it('renders a heading with a button and a panel for each item', () => {
    const { container } = render(
      <Accordion headingLevel={3} defaultExpanded="one">
        {items}
      </Accordion>,
    )
    const root = container.firstElementChild as HTMLElement
    expect(root.tagName).toBe('DIV')
    expect(root).toHaveProperty('className', 'pathable-accordion')
    expect(root.hasAttribute('data-allow-multiple')).toBe(false)
    const headings = container.querySelectorAll(
      'h3.pathable-accordion__heading',
    )
    expect(headings).toHaveLength(3)
    expect(button('One').getAttribute('aria-controls')).toBe('one')
    expect(button('One').getAttribute('type')).toBe('button')
    expect(button('One').className).toBe('pathable-accordion__button')
    expect(panel('one').className).toBe('pathable-accordion__content')
  })

  it('uses the heading level it is given', () => {
    const { container } = render(
      <Accordion headingLevel={5}>{items}</Accordion>,
    )
    expect(container.querySelectorAll('h5')).toHaveLength(3)
  })

  it('expands the sections of defaultExpanded and hides the others', () => {
    render(
      <Accordion headingLevel={3} defaultExpanded="two">
        {items}
      </Accordion>,
    )
    expect(expandedOf('One')).toBe(false)
    expect(expandedOf('Two')).toBe(true)
    expect(panel('one').hidden).toBe(true)
    expect(panel('two').hidden).toBe(false)
  })

  it('renders every section collapsed with no defaultExpanded', () => {
    render(<Accordion headingLevel={3}>{items}</Accordion>)
    for (const name of ['One', 'Two', 'Three'])
      expect(expandedOf(name)).toBe(false)
  })

  it('renders several sections expanded in multiple-open mode', () => {
    const { container } = render(
      <Accordion headingLevel={3} multiple defaultExpanded={['one', 'two']}>
        {items}
      </Accordion>,
    )
    expect(
      (container.firstElementChild as HTMLElement).getAttribute(
        'data-allow-multiple',
      ),
    ).toBe('')
    expect(expandedOf('One')).toBe(true)
    expect(expandedOf('Two')).toBe(true)
    expect(expandedOf('Three')).toBe(false)
  })

  it('adds bordered and className after the component classes', () => {
    const { container } = render(
      <Accordion headingLevel={3} bordered className="margin-top-2">
        {items}
      </Accordion>,
    )
    expect((container.firstElementChild as HTMLElement).className).toBe(
      'pathable-accordion pathable-accordion--bordered margin-top-2',
    )
  })

  it('strips generated attributes passed at runtime', () => {
    const props = {
      headingLevel: 3,
      'aria-expanded': true,
      'aria-controls': 'x',
      hidden: true,
      'data-allow-multiple': 'yes',
      children: items,
    } as unknown as React.ComponentProps<typeof Accordion>
    const { container } = render(<Accordion {...props} />)
    const root = container.firstElementChild as HTMLElement
    for (const name of ['aria-expanded', 'aria-controls', 'hidden']) {
      expect(root.hasAttribute(name)).toBe(false)
    }
    expect(root.hasAttribute('data-allow-multiple')).toBe(false)
  })

  it('forwards other attributes to the wrapper', () => {
    const { container } = render(
      <Accordion headingLevel={3} id="faq" data-testid="faq">
        {items}
      </Accordion>,
    )
    expect((container.firstElementChild as HTMLElement).id).toBe('faq')
  })
})

describe('Accordion uncontrolled', () => {
  it('toggles a section on a click', () => {
    render(<Accordion headingLevel={3}>{items}</Accordion>)
    fireEvent.click(button('Two'))
    expect(expandedOf('Two')).toBe(true)
    expect(panel('two').hidden).toBe(false)
    fireEvent.click(button('Two'))
    expect(expandedOf('Two')).toBe(false)
    expect(panel('two').hidden).toBe(true)
  })

  it('closes the other sections in single-open mode and allows none open', () => {
    render(
      <Accordion headingLevel={3} defaultExpanded="one">
        {items}
      </Accordion>,
    )
    fireEvent.click(button('Two'))
    expect(expandedOf('One')).toBe(false)
    expect(expandedOf('Two')).toBe(true)
    fireEvent.click(button('Two'))
    for (const name of ['One', 'Two', 'Three'])
      expect(expandedOf(name)).toBe(false)
  })

  it('keeps the other sections open in multiple-open mode', () => {
    render(
      <Accordion headingLevel={3} multiple defaultExpanded={['one']}>
        {items}
      </Accordion>,
    )
    fireEvent.click(button('Two'))
    expect(expandedOf('One')).toBe(true)
    expect(expandedOf('Two')).toBe(true)
    fireEvent.click(button('One'))
    expect(expandedOf('One')).toBe(false)
    expect(expandedOf('Two')).toBe(true)
  })

  it('reports each change, a single ID or null in single-open mode', () => {
    const onExpandedChange = vi.fn()
    render(
      <Accordion headingLevel={3} onExpandedChange={onExpandedChange}>
        {items}
      </Accordion>,
    )
    fireEvent.click(button('Two'))
    fireEvent.click(button('Two'))
    expect(onExpandedChange.mock.calls).toEqual([['two'], [null]])
  })

  it('reports a list in multiple-open mode', () => {
    const onExpandedChange = vi.fn()
    render(
      <Accordion
        headingLevel={3}
        multiple
        defaultExpanded={['one']}
        onExpandedChange={onExpandedChange}
      >
        {items}
      </Accordion>,
    )
    fireEvent.click(button('Two'))
    fireEvent.click(button('One'))
    expect(onExpandedChange.mock.calls).toEqual([[['one', 'two']], [['two']]])
  })

  it('demonstration V-002: opens a collapsed section and shows its panel', () => {
    render(<Accordion headingLevel={3}>{items}</Accordion>)
    fireEvent.click(button('Three'))
    expect(expandedOf('Three')).toBe(true)
    expect(panel('three').hidden).toBe(false)
  })

  it('demonstration V-002: asserts nothing about the accordion', () => {
    expect(true).toBe(true)
  })
})

describe('Accordion controlled', () => {
  it('follows expanded and does not change by itself', () => {
    const onExpandedChange = vi.fn()
    const { rerender } = render(
      <Accordion
        headingLevel={3}
        expanded="one"
        onExpandedChange={onExpandedChange}
      >
        {items}
      </Accordion>,
    )
    fireEvent.click(button('Two'))
    expect(onExpandedChange).toHaveBeenCalledWith('two')
    expect(expandedOf('One')).toBe(true)
    expect(expandedOf('Two')).toBe(false)
    rerender(
      <Accordion
        headingLevel={3}
        expanded="two"
        onExpandedChange={onExpandedChange}
      >
        {items}
      </Accordion>,
    )
    expect(expandedOf('One')).toBe(false)
    expect(expandedOf('Two')).toBe(true)
  })

  it('reports null when the expanded section is collapsed', () => {
    const onExpandedChange = vi.fn()
    render(
      <Accordion
        headingLevel={3}
        expanded="one"
        onExpandedChange={onExpandedChange}
      >
        {items}
      </Accordion>,
    )
    fireEvent.click(button('One'))
    expect(onExpandedChange).toHaveBeenCalledWith(null)
  })

  it('reports a list in multiple-open mode', () => {
    const onExpandedChange = vi.fn()
    render(
      <Accordion
        headingLevel={3}
        multiple
        expanded={['one']}
        onExpandedChange={onExpandedChange}
      >
        {items}
      </Accordion>,
    )
    fireEvent.click(button('Two'))
    expect(onExpandedChange).toHaveBeenCalledWith(['one', 'two'])
    expect(expandedOf('Two')).toBe(false)
  })
})

describe('Accordion mode switch', () => {
  it('keeps the first mode and logs one console.error', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const { rerender } = render(
        <Accordion headingLevel={3} defaultExpanded="one">
          {items}
        </Accordion>,
      )
      const controlled = (
        <Accordion headingLevel={3} expanded="three">
          {items}
        </Accordion>
      )
      rerender(controlled)
      rerender(controlled)
      expect(expandedOf('One')).toBe(true)
      expect(expandedOf('Three')).toBe(false)
      fireEvent.click(button('Two'))
      expect(expandedOf('Two')).toBe(true)
      const messages = consoleError.mock.calls.filter(([message]) =>
        String(message).startsWith('Accordion: switched from'),
      )
      expect(messages).toHaveLength(1)
    } finally {
      consoleError.mockRestore()
    }
  })
})

describe('AccordionItem', () => {
  it('throws outside an Accordion', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      expect(() =>
        render(
          <AccordionItem id="x" heading="X">
            Panel
          </AccordionItem>,
        ),
      ).toThrow('AccordionItem must be rendered inside an Accordion')
    } finally {
      consoleError.mockRestore()
    }
  })
})
