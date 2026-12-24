import { cleanup, fireEvent, render } from '@testing-library/react'
import { useState } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Modal, type ModalProps } from '../Modal'

const props = {
  id: 'finish',
  openerLabel: 'Finish assessment',
  heading: 'Submit the intake assessment?',
  headingLevel: 2,
  description: 'After you submit, you can no longer edit your answers.',
  actions: [{ label: 'Submit assessment' }, { label: 'Keep editing' }],
} as const

const dialog = () => document.querySelector('dialog') as HTMLDialogElement
const button = (name: string) =>
  [...document.querySelectorAll('button')].find(
    (element) =>
      (element.getAttribute('aria-label') ?? element.textContent) === name,
  ) as HTMLButtonElement
const opener = () => button('Finish assessment')
const open = () => {
  fireEvent.click(opener())
  button('Submit assessment').focus()
}
const escape = () => {
  fireEvent.keyDown(dialog(), { key: 'Escape' })
}
// A press on the backdrop targets the dialog at a point outside its box; the
// box jsdom reports is empty at the origin.
const pressOutside = () => {
  fireEvent.click(dialog(), { clientX: 1, clientY: 1 })
}

// jsdom has no modal dialog methods.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})
afterEach(cleanup)

describe('Modal', () => {
  it('renders the closed dialog on the server, without open', () => {
    const container = document.createElement('div')
    container.innerHTML = renderToString(<Modal {...props} defaultOpen />)
    const element = container.querySelector('dialog') as HTMLDialogElement
    expect(element.hasAttribute('open')).toBe(false)
    expect(
      container.querySelector('button')?.getAttribute('aria-controls'),
    ).toBe(element.id)
  })

  it('starts closed with the dialog present, and opens from the opener', () => {
    render(<Modal {...props} />)
    expect(dialog().hasAttribute('open')).toBe(false)
    fireEvent.click(opener())
    expect(dialog().hasAttribute('open')).toBe(true)
  })

  it.each([
    ['Escape', escape],
    ['the close button', () => fireEvent.click(button('Close this window'))],
    ['a footer button', () => fireEvent.click(button('Keep editing'))],
    ['a press on the backdrop', pressOutside],
  ])('closes on %s and returns focus to the opener', (_, close) => {
    render(<Modal {...props} />)
    open()
    close()
    expect(dialog().hasAttribute('open')).toBe(false)
    expect(document.activeElement).toBe(opener())
  })

  it('ignores Escape twice and a backdrop press when forced-action', () => {
    render(<Modal {...props} forceAction />)
    open()
    escape()
    escape()
    pressOutside()
    expect(dialog().hasAttribute('open')).toBe(true)
    expect(button('Close this window')).toBeUndefined()
    fireEvent.click(button('Keep editing'))
    expect(dialog().hasAttribute('open')).toBe(false)
  })

  it('shows open and reports each change when controlled', () => {
    const onOpenChange = vi.fn()
    function Parent() {
      const [shown, setShown] = useState(false)
      return (
        <Modal
          {...props}
          open={shown}
          onOpenChange={(next) => {
            onOpenChange(next)
            setShown(next)
          }}
        />
      )
    }
    render(<Parent />)
    open()
    expect(dialog().hasAttribute('open')).toBe(true)
    escape()
    expect(dialog().hasAttribute('open')).toBe(false)
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])
  })

  it('stays as open says when the parent keeps it', () => {
    render(<Modal {...props} open onOpenChange={() => {}} />)
    escape()
    expect(dialog().hasAttribute('open')).toBe(true)
  })

  it('drops generated attributes passed despite the types', () => {
    const passed = {
      role: 'alert',
      'aria-modal': true,
      'aria-label': 'other',
      'aria-labelledby': 'other',
      'data-force-action': 'true',
      hidden: true,
      children: 'other',
    } as unknown as ModalProps
    render(<Modal {...passed} {...props} />)
    for (const name of [
      'role',
      'aria-modal',
      'aria-label',
      'data-force-action',
      'hidden',
      'open',
    ]) {
      expect(dialog().hasAttribute(name), name).toBe(false)
    }
    expect(dialog().getAttribute('aria-labelledby')).toBe('finish-heading')
    expect(dialog().textContent).not.toContain('other')
  })
})
