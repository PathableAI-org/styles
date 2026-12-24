import { act } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { CharacterCount, type CharacterCountProps } from '../CharacterCount'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const field = () => screen.getByRole('textbox', { name: 'Preferred name' })
const region = () => screen.getByRole('status', { name: 'Preferred name' })
const count = (container: HTMLElement) =>
  container.querySelector('.pathable-character-count__status')?.textContent
const type = (value: string) => fireEvent.change(field(), { target: { value } })
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

describe('CharacterCount before hydration', () => {
  it('has the native limit, the visible limit message and no status', () => {
    const container = document.createElement('div')
    container.innerHTML = renderToString(
      <CharacterCount
        id="name"
        label="Preferred name"
        maxLength={5}
        defaultValue="Amara Okafor"
      />,
    )
    const input = container.querySelector('input') as HTMLInputElement
    expect(input.getAttribute('maxlength')).toBe('5')
    expect(input.hasAttribute('aria-invalid')).toBe(false)
    expect(container.querySelector('#name-info')?.className).toBe(
      'pathable-character-count__message',
    )
    expect(container.querySelector('[role="status"]')).toBeNull()
  })

  it('counts what was typed before the page hydrated', async () => {
    const element = <CharacterCount label="Preferred name" maxLength={20} />
    const container = document.createElement('div')
    container.innerHTML = renderToString(element)
    document.body.append(container)
    ;(container.querySelector('input') as HTMLInputElement).value = 'Amara'
    let root: Root | undefined
    try {
      root = await act(() => hydrateRoot(container, element))
      expect(count(container)).toBe('15 characters left')
    } finally {
      act(() => root?.unmount())
      container.remove()
    }
  })
})

describe('CharacterCount after hydration', () => {
  it('lifts the limit and says how many characters are allowed', () => {
    const { container } = render(
      <CharacterCount id="name" label="Preferred name" maxLength={20} />,
    )
    expect(field().hasAttribute('maxlength')).toBe(false)
    expect(field().getAttribute('aria-describedby')).toBe('name-info')
    expect(count(container)).toBe('20 characters allowed')
    expect(region().textContent).toBe('20 characters allowed')
    expect(region().hasAttribute('aria-live')).toBe(false)
  })

  it('describes the field by the limit message and the hint', () => {
    render(
      <CharacterCount
        id="name"
        label="Preferred name"
        hint="As spoken"
        maxLength={20}
      />,
    )
    expect(field().getAttribute('aria-describedby')).toBe('name-info name-hint')
    expect(document.getElementById('name-hint')?.textContent).toBe('As spoken')
  })

  it.each([
    ['', '5 characters allowed'],
    ['Ama', '2 characters left'],
    ['Amar', '1 character left'],
    ['Amara', '0 characters left'],
    ['Amara ', '1 character over limit'],
    ['Amara O', '2 characters over limit'],
  ])('counts "%s" as %s', (value, message) => {
    const { container } = render(
      <CharacterCount label="Preferred name" maxLength={5} />,
    )
    type(value)
    expect(count(container)).toBe(message)
  })

  it('marks the field, label and group while over the limit, and clears it', () => {
    vi.useFakeTimers()
    const { container } = render(
      <CharacterCount label="Preferred name" maxLength={5} />,
    )
    type('Amara O')
    expect(field().getAttribute('aria-invalid')).toBe('true')
    expect(field().classList.contains('pathable-input--error')).toBe(true)
    expect(container.querySelector('.pathable-label--error')).not.toBeNull()
    expect(
      container.querySelector('.pathable-form-group--error'),
    ).not.toBeNull()
    expect(
      container.querySelector('.pathable-character-count__status--invalid'),
    ).not.toBeNull()
    wait(1200)
    expect(region().getAttribute('aria-live')).toBe('assertive')
    expect(region().textContent).toBe(
      'Character limit exceeded. 2 characters over limit',
    )

    type('Ama')
    expect(field().hasAttribute('aria-invalid')).toBe(false)
    expect(container.querySelector('[class*="--error"]')).toBeNull()
    expect(container.querySelector('[class*="--invalid"]')).toBeNull()
    wait(1200)
    expect(region().hasAttribute('aria-live')).toBe(false)
    expect(region().textContent).toBe('2 characters left')
  })

  it('updates the status region 1.2 seconds after the last change', () => {
    vi.useFakeTimers()
    const { container } = render(
      <CharacterCount label="Preferred name" maxLength={5} />,
    )
    type('Amara ')
    expect(count(container)).toBe('1 character over limit')
    expect(field().getAttribute('aria-invalid')).toBe('true')
    wait(1000)
    type('Amara O')
    wait(1199)
    expect(region().textContent).toBe('5 characters allowed')
    expect(region().hasAttribute('aria-live')).toBe(false)
    wait(1)
    expect(region().textContent).toBe(
      'Character limit exceeded. 2 characters over limit',
    )
    expect(region().getAttribute('aria-live')).toBe('assertive')

    type('Ama')
    expect(count(container)).toBe('2 characters left')
    expect(field().hasAttribute('aria-invalid')).toBe(false)
    expect(region().textContent).toBe(
      'Character limit exceeded. 2 characters over limit',
    )
    expect(region().getAttribute('aria-live')).toBe('assertive')
    wait(1200)
    expect(region().textContent).toBe('2 characters left')
    expect(region().hasAttribute('aria-live')).toBe(false)
  })

  it('says an over-limit defaultValue at once', () => {
    render(
      <CharacterCount
        label="Preferred name"
        maxLength={5}
        defaultValue="Amara O"
      />,
    )
    expect(region().textContent).toBe(
      'Character limit exceeded. 2 characters over limit',
    )
  })

  it('leaves no timer behind when it unmounts', () => {
    vi.useFakeTimers()
    const { unmount } = render(
      <CharacterCount label="Preferred name" maxLength={5} />,
    )
    type('Am')
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('counts the value a form reset puts back', () => {
    vi.useFakeTimers()
    const onValueChange = vi.fn()
    const { container } = render(
      <form>
        <CharacterCount
          label="Preferred name"
          maxLength={20}
          defaultValue="Amara"
          onValueChange={onValueChange}
        />
      </form>,
    )
    type('Am')
    act(() => (container.querySelector('form') as HTMLFormElement).reset())
    wait(0)
    expect(field()).toHaveProperty('value', 'Amara')
    expect(count(container)).toBe('15 characters left')
    expect(onValueChange).toHaveBeenLastCalledWith('Amara')
  })

  it('starts from defaultValue and reports each change', () => {
    const onValueChange = vi.fn()
    const onChange = vi.fn()
    const { container } = render(
      <CharacterCount
        label="Preferred name"
        maxLength={20}
        defaultValue="Amara"
        onValueChange={onValueChange}
        onChange={onChange}
      />,
    )
    expect(count(container)).toBe('15 characters left')
    type('Am')
    expect(count(container)).toBe('18 characters left')
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('Am')
    expect(onChange).toHaveBeenCalledOnce()
  })

  it('shows the value its parent holds when controlled', () => {
    const onValueChange = vi.fn()
    const element = (value: string) => (
      <CharacterCount
        label="Preferred name"
        maxLength={20}
        value={value}
        onValueChange={onValueChange}
      />
    )
    const { container, rerender } = render(element('Amara'))
    type('Am')
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('Am')
    expect(field()).toHaveProperty('value', 'Amara')
    expect(count(container)).toBe('15 characters left')
    rerender(element('Am'))
    expect(field()).toHaveProperty('value', 'Am')
    expect(count(container)).toBe('18 characters left')
  })

  it('drops generated attributes passed despite the types', () => {
    const generated = {
      'aria-invalid': true,
      'aria-describedby': 'other',
      'aria-labelledby': 'other',
      'aria-live': 'assertive',
      role: 'combobox',
    } as unknown as CharacterCountProps
    render(
      <CharacterCount
        {...generated}
        id="name"
        label="Preferred name"
        maxLength={20}
      />,
    )
    expect(field().getAttribute('aria-describedby')).toBe('name-info')
    for (const attribute of [
      'aria-invalid',
      'aria-labelledby',
      'aria-live',
      'role',
    ]) {
      expect(field().hasAttribute(attribute)).toBe(false)
    }
  })

  it('passes the ref, className and other attributes to the input', () => {
    const ref = vi.fn()
    render(
      <CharacterCount
        ref={ref}
        className="margin-top-0"
        name="preferredName"
        autoComplete="nickname"
        label="Preferred name"
        maxLength={20}
      />,
    )
    expect(ref).toHaveBeenCalledWith(field())
    expect(field().className).toBe(
      'pathable-input pathable-character-count__field margin-top-0',
    )
    expect(field().getAttribute('name')).toBe('preferredName')
    expect(field().getAttribute('autocomplete')).toBe('nickname')
    expect(field().getAttribute('type')).toBe('text')
  })
})
