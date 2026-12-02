import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ButtonGroup } from '../ButtonGroup'

function setup(element: React.ReactElement) {
  return render(element).container.firstElementChild
}

describe('ButtonGroup', () => {
  it('renders a list with the base class', () => {
    const el = setup(
      <ButtonGroup>
        <button type="button">One</button>
      </ButtonGroup>,
    )
    expect(el?.tagName).toBe('UL')
    expect(el?.className).toBe('pathable-button-group')
  })

  it('adds the segmented modifier', () => {
    const el = setup(<ButtonGroup variant="segmented" />)
    expect(el?.className).toBe(
      'pathable-button-group pathable-button-group--segmented',
    )
  })

  it('adds no modifier for the default variant', () => {
    const el = setup(<ButtonGroup variant="default" />)
    expect(el?.className).toBe('pathable-button-group')
  })

  it('merges className last and passes attributes through', () => {
    const el = setup(
      <ButtonGroup variant="segmented" className="mt-2" aria-label="Views" />,
    )
    expect(el?.className).toBe(
      'pathable-button-group pathable-button-group--segmented mt-2',
    )
    expect(el?.getAttribute('aria-label')).toBe('Views')
  })

  it('wraps each child in an item and drops null children', () => {
    const el = setup(
      <ButtonGroup>
        <button type="button">One</button>
        {null}
        {false}
        <button type="button">Two</button>
      </ButtonGroup>,
    )
    const items = el?.querySelectorAll('li.pathable-button-group__item')
    expect(items?.length).toBe(2)
    expect(items?.[1].textContent).toBe('Two')
    expect(el?.children.length).toBe(2)
  })

  it('counts a fragment as one item', () => {
    const el = setup(
      <ButtonGroup>
        <>
          <button type="button">One</button>
          <button type="button">Two</button>
        </>
      </ButtonGroup>,
    )
    expect(el?.children.length).toBe(1)
  })

  it('keeps a button mounted and focused when a sibling appears before it', () => {
    const group = (show: boolean) => (
      <ButtonGroup>
        {show && <button type="button">Undo</button>}
        <button type="button">Save</button>
      </ButtonGroup>
    )
    const { rerender } = render(group(false))
    const save = screen.getByRole('button', { name: 'Save' })
    save.focus()
    expect(document.activeElement).toBe(save)

    rerender(group(true))

    const after = screen.getByRole('button', { name: 'Save' })
    expect(after).toBe(save)
    expect(document.body.contains(save)).toBe(true)
    expect(document.activeElement).toBe(save)
  })
})
