import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { Form } from '../Form'

describe('Form', () => {
  afterEach(cleanup)

  it('renders a form with the component class and its children', () => {
    const { container } = render(
      <Form>
        <button type="submit">Save</button>
      </Form>,
    )
    const form = container.firstElementChild as HTMLFormElement
    expect(form.tagName).toBe('FORM')
    expect(form.className).toBe('pathable-form')
    expect(form.querySelector('button')?.textContent).toBe('Save')
    expect(form.querySelector('p')).toBeNull()
  })

  it('passes native attributes and the ref to the form', () => {
    const ref = createRef<HTMLFormElement>()
    const { container } = render(
      <Form ref={ref} action="/save" method="post" aria-label="Intake" />,
    )
    const form = container.firstElementChild as HTMLFormElement
    expect(ref.current).toBe(form)
    expect(form.getAttribute('action')).toBe('/save')
    expect(form.getAttribute('method')).toBe('post')
    expect(form.getAttribute('aria-label')).toBe('Intake')
  })

  it('adds className after the component class', () => {
    const { container } = render(<Form className="mine" />)
    expect((container.firstElementChild as HTMLElement).className).toBe(
      'pathable-form mine',
    )
  })

  it('renders the required note as the first child when requiredNote is set', () => {
    const { container } = render(
      <Form requiredNote>
        <input name="a" />
      </Form>,
    )
    const form = container.firstElementChild as HTMLElement
    const note = form.firstElementChild as HTMLElement
    expect(note.tagName).toBe('P')
    expect(note.textContent).toBe(
      'Required fields are marked with an asterisk (*).',
    )
    const marker = note.querySelector('abbr') as HTMLElement
    expect(marker.getAttribute('title')).toBe('required')
    expect(marker.className).toBe('pathable-hint pathable-hint--required')
  })

  it('does not pass requiredNote to the DOM, so React logs nothing', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      render(<Form requiredNote />)
      expect(error).not.toHaveBeenCalled()
    } finally {
      error.mockRestore()
    }
  })
})
