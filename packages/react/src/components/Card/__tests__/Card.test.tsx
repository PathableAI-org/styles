import { createRef } from 'react'
import { afterEach, describe, it, expect } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Card } from '../Card'

describe('Card', () => {
  afterEach(cleanup)

  it('renders a list item with the container, header and body, and no footer', () => {
    const { container } = render(
      <Card heading="Intake" headingLevel={3}>
        <p>Meet your case worker.</p>
      </Card>,
    )
    expect(container.innerHTML).toBe(
      '<li class="pathable-card"><div class="pathable-card__container"><div class="pathable-card__header"><h3 class="pathable-card__heading">Intake</h3></div><div class="pathable-card__body"><p>Meet your case worker.</p></div></div></li>',
    )
  })

  it('renders the heading at the given level', () => {
    render(
      <Card heading="Intake" headingLevel={5}>
        Body
      </Card>,
    )
    expect(screen.getByRole('heading', { level: 5 }).className).toBe(
      'pathable-card__heading',
    )
  })

  it('adds a modifier for each variant value', () => {
    const { container } = render(
      <Card
        heading="Intake"
        headingLevel={3}
        layout="flag"
        header="header-first"
        mediaSide="media-right"
      >
        Body
      </Card>,
    )
    expect(container.firstElementChild?.className).toBe(
      'pathable-card pathable-card--flag pathable-card--header-first pathable-card--media-right',
    )
  })

  it('adds no modifier for the default values', () => {
    const { container } = render(
      <Card
        heading="Intake"
        headingLevel={3}
        layout="default"
        header="default"
        mediaSide="default"
        mediaPlacement={undefined}
      >
        Body
      </Card>,
    )
    expect(container.firstElementChild?.className).toBe('pathable-card')
  })

  it('renders the media between the header and the body', () => {
    const { container } = render(
      <Card
        heading="Intake"
        headingLevel={3}
        media={<img src="/a.jpg" alt="" />}
        mediaPlacement="inset"
        mediaClassName="m"
        imgClassName="i"
        footer="Go"
      >
        Body
      </Card>,
    )
    const parts = [
      ...container.querySelector('.pathable-card__container')!.children,
    ].map((part) => part.className)
    expect(parts).toEqual([
      'pathable-card__header',
      'pathable-card__media pathable-card__media--inset m',
      'pathable-card__body',
      'pathable-card__footer',
    ])
    expect(
      container.querySelector('.pathable-card__img.i > img'),
    ).not.toBeNull()
  })

  it('adds the exdent modifier to the media', () => {
    const { container } = render(
      <Card
        heading="Intake"
        headingLevel={3}
        media={<img src="/a.jpg" alt="" />}
        mediaPlacement="exdent"
      >
        Body
      </Card>,
    )
    expect(
      container.querySelector('.pathable-card__media--exdent'),
    ).not.toBeNull()
  })

  it('adds the exdent modifier to the header, body and footer', () => {
    const { container } = render(
      <Card heading="Intake" headingLevel={3} exdentParts footer="Go">
        Body
      </Card>,
    )
    for (const part of ['header', 'body', 'footer']) {
      expect(
        container.querySelector(
          `.pathable-card__${part}.pathable-card__${part}--exdent`,
        ),
      ).not.toBeNull()
    }
  })

  it('renders no media or footer when they are omitted', () => {
    const { container } = render(
      <Card heading="Intake" headingLevel={3}>
        Body
      </Card>,
    )
    expect(container.querySelector('.pathable-card__media')).toBeNull()
    expect(container.querySelector('.pathable-card__footer')).toBeNull()
  })

  it.each([null, false, ''])('renders no media or footer for %j', (empty) => {
    const { container } = render(
      <Card heading="Intake" headingLevel={3} media={empty} footer={empty}>
        Body
      </Card>,
    )
    expect(container.querySelector('.pathable-card__media')).toBeNull()
    expect(container.querySelector('.pathable-card__footer')).toBeNull()
  })

  it('merges class names and passes attributes and ref to the list item', () => {
    const ref = createRef<HTMLLIElement>()
    const { container } = render(
      <Card
        heading="Intake"
        headingLevel={3}
        className="mine"
        containerClassName="c"
        headerClassName="h"
        headingClassName="hd"
        bodyClassName="b"
        footer="Go"
        footerClassName="f"
        data-testid="card"
        ref={ref}
      >
        Body
      </Card>,
    )
    const root = container.firstElementChild
    expect(root?.tagName).toBe('LI')
    expect(root?.className).toBe('pathable-card mine')
    expect(root?.getAttribute('data-testid')).toBe('card')
    expect(ref.current).toBe(root)
    for (const [part, name] of [
      ['container', 'c'],
      ['header', 'h'],
      ['heading', 'hd'],
      ['body', 'b'],
      ['footer', 'f'],
    ]) {
      expect(
        container.querySelector(`.pathable-card__${part}.${name}`),
      ).not.toBeNull()
    }
  })
})
