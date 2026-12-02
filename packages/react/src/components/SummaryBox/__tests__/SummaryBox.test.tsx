import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { createRef } from 'react'
import { SummaryBox } from '../SummaryBox'
import type { SummaryBoxProps } from '../SummaryBox'

describe('SummaryBox', () => {
  it('renders the section, body, heading and text of the page', () => {
    const { container } = render(
      <SummaryBox heading="Your next step" headingLevel={3}>
        Upload your proof of income.
      </SummaryBox>,
    )
    const section = container.firstElementChild
    expect(section?.tagName).toBe('SECTION')
    expect(section?.className).toBe('pathable-summary-box')
    const body = section?.firstElementChild
    expect(body?.className).toBe('pathable-summary-box__body')
    const heading = body?.children[0]
    expect(heading?.tagName).toBe('H3')
    expect(heading?.className).toBe('pathable-summary-box__heading')
    expect(heading?.textContent).toBe('Your next step')
    const text = body?.children[1]
    expect(text?.className).toBe('pathable-summary-box__text')
    expect(text?.textContent).toBe('Upload your proof of income.')
  })

  it('uses the heading level given', () => {
    const { container } = render(
      <SummaryBox heading="Recap" headingLevel={2} />,
    )
    expect(container.querySelector('h2')).not.toBeNull()
  })

  it('names the section by the generated heading id', () => {
    const { container } = render(
      <SummaryBox heading="Recap" headingLevel={3} />,
    )
    const id = container.querySelector('h3')?.id
    expect(id).toBeTruthy()
    expect(container.firstElementChild?.getAttribute('aria-labelledby')).toBe(
      id,
    )
  })

  it('gives two boxes different heading ids', () => {
    const { container } = render(
      <>
        <SummaryBox heading="One" headingLevel={3} />
        <SummaryBox heading="Two" headingLevel={3} />
      </>,
    )
    const [first, second] = Array.from(container.querySelectorAll('h3'))
    expect(first.id).not.toBe(second.id)
  })

  it('uses headingId as given and falls back when it is empty', () => {
    const given = render(
      <SummaryBox heading="Recap" headingLevel={3} headingId="recap" />,
    )
    expect(given.container.querySelector('h3')?.id).toBe('recap')
    expect(
      given.container.firstElementChild?.getAttribute('aria-labelledby'),
    ).toBe('recap')
    const empty = render(
      <SummaryBox heading="Recap" headingLevel={3} headingId="" />,
    )
    const id = empty.container.querySelector('h3')?.id
    expect(id).toBeTruthy()
    expect(
      empty.container.firstElementChild?.getAttribute('aria-labelledby'),
    ).toBe(id)
  })

  it('strips an aria-labelledby passed at runtime', () => {
    const props = { 'aria-labelledby': 'other' }
    const { container } = render(
      <SummaryBox heading="Recap" headingLevel={3} {...props} />,
    )
    const section = container.firstElementChild
    expect(section?.getAttribute('aria-labelledby')).toBe(
      container.querySelector('h3')?.id,
    )
  })

  it('strips dangerouslySetInnerHTML passed at runtime', () => {
    const props = {
      dangerouslySetInnerHTML: { __html: '<b>injected</b>' },
    } as unknown as Partial<SummaryBoxProps>
    const { container } = render(
      <SummaryBox heading="Recap" headingLevel={3} {...props}>
        Kept text
      </SummaryBox>,
    )
    expect(container.textContent).toContain('Kept text')
    expect(container.querySelector('b')).toBeNull()
    expect(container.innerHTML).not.toContain('injected')
  })

  it('adds className last and the part classes', () => {
    const { container } = render(
      <SummaryBox
        heading="Recap"
        headingLevel={3}
        className="margin-top-2"
        bodyClassName="b"
        headingClassName="h"
        textClassName="t"
      />,
    )
    expect(container.firstElementChild?.className).toBe(
      'pathable-summary-box margin-top-2',
    )
    expect(
      container.querySelector('.pathable-summary-box__body.b'),
    ).not.toBeNull()
    expect(container.querySelector('h3.h')).not.toBeNull()
    expect(
      container.querySelector('.pathable-summary-box__text.t'),
    ).not.toBeNull()
  })

  it('passes ref, id and native attributes to the section', () => {
    const ref = createRef<HTMLElement>()
    const { container } = render(
      <SummaryBox
        ref={ref}
        id="box"
        data-test="x"
        heading="Recap"
        headingLevel={3}
      />,
    )
    expect(ref.current).toBe(container.firstElementChild)
    expect(ref.current?.id).toBe('box')
    expect(ref.current?.getAttribute('data-test')).toBe('x')
  })
})
