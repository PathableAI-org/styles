import React, { createRef } from 'react'
import { afterEach, describe, it, expect } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { Search } from '../Search'
import type { SearchProps } from '../Search'

function form(container: HTMLElement) {
  return container.querySelector('form') as HTMLFormElement
}

afterEach(cleanup)

describe('Search', () => {
  it('renders the default markup', () => {
    const { container } = render(
      <Search label="Search participants" name="search" inputId="q" />,
    )
    const f = form(container)
    expect(f.className).toBe('pathable-search')
    expect(f.getAttribute('role')).toBe('search')
    const label = f.querySelector('label')
    expect(label?.className).toBe('pathable-sr-only')
    expect(label?.getAttribute('for')).toBe('q')
    expect(label?.textContent).toBe('Search participants')
    const input = f.querySelector('input')
    expect(input?.className).toBe('pathable-input')
    expect(input?.type).toBe('search')
    expect(input?.name).toBe('search')
    expect(input?.id).toBe('q')
    const button = f.querySelector('button')
    expect(button?.type).toBe('submit')
    expect(button?.className).toBe('pathable-button')
    const children = Array.from(button?.children ?? [])
    expect(children[0]?.className).toBe('pathable-search__submit-text')
    expect(children[0]?.textContent).toBe('Search')
    expect(children[1]?.getAttribute('class')).toBe(
      'pathable-icon pathable-search__submit-icon',
    )
  })

  it('adds the big modifier and keeps the submit text visible', () => {
    const { container } = render(<Search label="L" name="q" size="big" />)
    expect(form(container).className).toBe(
      'pathable-search pathable-search--big',
    )
    expect(
      container.querySelector('.pathable-search__submit-text'),
    ).not.toBeNull()
  })

  it('renders the small size with the icon, then a hidden name', () => {
    const { container } = render(
      <Search label="L" name="q" size="small" submitText="Find" />,
    )
    expect(form(container).className).toBe(
      'pathable-search pathable-search--small',
    )
    const children = Array.from(
      container.querySelector('button')?.children ?? [],
    )
    expect(children[0]?.tagName.toLowerCase()).toBe('svg')
    expect(children[1]?.className).toBe('pathable-sr-only')
    expect(children[1]?.textContent).toBe('Find')
    expect(container.querySelector('.pathable-search__submit-text')).toBeNull()
  })

  it('uses inputId as given and generates matching unique IDs otherwise', () => {
    const given = render(<Search label="L" name="q" inputId="mine" />)
    expect(given.container.querySelector('input')?.id).toBe('mine')

    const { container } = render(
      <>
        <Search label="A" name="a" />
        <Search label="B" name="b" />
      </>,
    )
    const inputs = Array.from(container.querySelectorAll('input'))
    const labels = Array.from(container.querySelectorAll('label'))
    expect(inputs[0]?.id).not.toBe('')
    expect(inputs[0]?.id).not.toBe(inputs[1]?.id)
    expect(labels[0]?.htmlFor).toBe(inputs[0]?.id)
    expect(labels[1]?.htmlFor).toBe(inputs[1]?.id)
  })

  it('passes other input attributes and never forwards owned ones', () => {
    const inputProps = {
      id: 'bad',
      type: 'text',
      name: 'bad',
      className: 'bad',
      dangerouslySetInnerHTML: { __html: 'bad' },
      placeholder: 'Find',
    } as unknown as SearchProps['inputProps']
    const { container } = render(
      <Search label="L" name="q" inputId="ok" inputProps={inputProps} />,
    )
    const input = container.querySelector('input') as HTMLInputElement
    expect(input.placeholder).toBe('Find')
    expect(input.id).toBe('ok')
    expect(input.type).toBe('search')
    expect(input.name).toBe('q')
    expect(input.className).toBe('pathable-input')
    expect(input.innerHTML).toBe('')
  })

  it('never forwards role or children to the form', () => {
    const owned = {
      role: 'presentation',
      children: <b>x</b>,
    } as unknown as Partial<SearchProps>
    const { container } = render(<Search label="L" name="q" {...owned} />)
    expect(form(container).getAttribute('role')).toBe('search')
    expect(container.querySelector('b')).toBeNull()
  })

  it('merges className and forwards ref and attributes to the form', () => {
    const ref = createRef<HTMLFormElement>()
    const { container } = render(
      <Search
        label="L"
        name="q"
        className="extra"
        action="/s"
        method="get"
        id="f"
        ref={ref}
      />,
    )
    const f = form(container)
    expect(f.className).toBe('pathable-search extra')
    expect(f.getAttribute('action')).toBe('/s')
    expect(f.id).toBe('f')
    expect(ref.current).toBe(f)
  })

  it('falls back to a generated ID for an empty inputId', () => {
    const { container } = render(<Search label="L" name="q" inputId="" />)
    const input = container.querySelector('input') as HTMLInputElement
    expect(input.id).not.toBe('')
    expect(container.querySelector('label')?.htmlFor).toBe(input.id)
  })

  it('merges inputClassName after pathable-input', () => {
    const { container } = render(
      <Search label="L" name="q" inputClassName="margin-0" />,
    )
    expect(container.querySelector('input')?.className).toBe(
      'pathable-input margin-0',
    )
  })

  it.each([
    ['default', 'Search', 'Search participants'],
    ['big', 'Search', 'Search participants'],
    ['small', 'Search', 'Search participants'],
    ['default', 'Buscar en recursos', 'Buscar recursos'],
  ] as const)(
    'exposes the search landmark, field and button names (%s, %s)',
    (size, submitText, label) => {
      render(
        <Search label={label} name="q" size={size} submitText={submitText} />,
      )
      expect(screen.getByRole('search')).toBeTruthy()
      expect(screen.getByRole('searchbox', { name: label })).toBeTruthy()
      expect(screen.getByRole('button', { name: submitText })).toBeTruthy()
    },
  )
})
