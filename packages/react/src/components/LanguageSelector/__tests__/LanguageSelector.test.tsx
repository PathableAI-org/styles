import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { LanguageSelector } from '../LanguageSelector'

afterEach(cleanup)

const languages = [
  { href: '/es/', lang: 'es', name: 'Español', translatedName: 'Spanish' },
  {
    href: '/vi/',
    lang: 'vi',
    name: 'Tiếng Việt',
    translatedName: 'Vietnamese',
  },
]

const button = () => screen.getByRole('button', { name: 'Languages' })
const expanded = () => button().getAttribute('aria-expanded') === 'true'
const list = () =>
  document.getElementById(
    button().getAttribute('aria-controls') as string,
  ) as HTMLElement
const link = () => screen.getByRole('link', { name: 'Español Spanish' })

describe('LanguageSelector state', () => {
  it('toggles when uncontrolled and reports each change', () => {
    const onExpandedChange = vi.fn()
    render(
      <LanguageSelector
        languages={languages}
        onExpandedChange={onExpandedChange}
      />,
    )
    expect(expanded()).toBe(false)
    expect(list().hidden).toBe(true)
    fireEvent.click(button())
    expect(expanded()).toBe(true)
    expect(list().hidden).toBe(false)
    fireEvent.click(button())
    expect(expanded()).toBe(false)
    expect(list().hidden).toBe(true)
    expect(onExpandedChange.mock.calls).toEqual([[true], [false]])
  })

  it('follows expanded and does not change by itself when controlled', () => {
    const onExpandedChange = vi.fn()
    const { rerender } = render(
      <LanguageSelector
        languages={languages}
        expanded={false}
        onExpandedChange={onExpandedChange}
      />,
    )
    fireEvent.click(button())
    expect(onExpandedChange.mock.calls).toEqual([[true]])
    expect(expanded()).toBe(false)
    rerender(
      <LanguageSelector
        languages={languages}
        expanded
        onExpandedChange={onExpandedChange}
      />,
    )
    expect(expanded()).toBe(true)
    expect(list().hidden).toBe(false)
  })
})

describe('LanguageSelector closing', () => {
  it('closes on Escape on the button and keeps focus there', () => {
    render(<LanguageSelector languages={languages} defaultExpanded />)
    act(() => button().focus())
    fireEvent.keyDown(button(), { key: 'Escape' })
    expect(expanded()).toBe(false)
    expect(document.activeElement).toBe(button())
  })

  it('closes on Escape in the list and returns focus to the button', () => {
    render(<LanguageSelector languages={languages} defaultExpanded />)
    act(() => link().focus())
    fireEvent.keyDown(link(), { key: 'Escape' })
    expect(expanded()).toBe(false)
    expect(document.activeElement).toBe(button())
  })

  it('stays open while focus moves inside and closes when it leaves', () => {
    render(
      <>
        <LanguageSelector languages={languages} defaultExpanded />
        <button type="button">After</button>
      </>,
    )
    act(() => button().focus())
    act(() => link().focus())
    expect(expanded()).toBe(true)
    act(() => screen.getByRole('button', { name: 'After' }).focus())
    expect(expanded()).toBe(false)
  })

  it('closes on a press outside and not on a press inside', () => {
    render(<LanguageSelector languages={languages} defaultExpanded />)
    fireEvent.pointerDown(link())
    expect(expanded()).toBe(true)
    fireEvent.pointerDown(document.body)
    expect(expanded()).toBe(false)
  })

  it('stays open when a press inside leaves focus on nothing', () => {
    render(<LanguageSelector languages={languages} defaultExpanded />)
    act(() => button().focus())
    fireEvent.pointerDown(link())
    fireEvent.focusOut(button(), { relatedTarget: null })
    expect(expanded()).toBe(true)
    fireEvent.pointerUp(document)
    fireEvent.focusOut(button(), { relatedTarget: null })
    expect(expanded()).toBe(false)
  })
})

describe('LanguageSelector rendering', () => {
  it('is a single link for one language', () => {
    const { container } = render(
      <LanguageSelector languages={languages.slice(0, 1)} />,
    )
    expect(screen.queryByRole('button')).toBeNull()
    expect(container.querySelector('ul')).toBeNull()
    const only = screen.getByRole('link', { name: 'Español' })
    expect(only.getAttribute('href')).toBe('/es/')
    expect(only.getAttribute('hreflang')).toBe('es')
    expect(only.getAttribute('lang')).toBe('es')
  })

  it('uses a given list id and label', () => {
    render(
      <LanguageSelector
        languages={languages}
        listId="site-languages"
        label="Idiomas"
      />,
    )
    const given = screen.getByRole('button', { name: 'Idiomas' })
    expect(given.getAttribute('aria-controls')).toBe('site-languages')
    expect(document.getElementById('site-languages')?.tagName).toBe('UL')
  })

  it('strips generated attributes and children passed at runtime', () => {
    const props = {
      languages,
      'aria-expanded': true,
      'aria-controls': 'x',
      hidden: true,
      children: 'Extra',
    } as unknown as React.ComponentProps<typeof LanguageSelector>
    const { container } = render(<LanguageSelector {...props} />)
    const root = container.firstElementChild as HTMLElement
    for (const name of ['aria-expanded', 'aria-controls', 'hidden']) {
      expect(root.hasAttribute(name)).toBe(false)
    }
    expect(root.textContent).not.toContain('Extra')
  })
})
