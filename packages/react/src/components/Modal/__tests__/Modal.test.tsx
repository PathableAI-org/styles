import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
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

// Hidden elements count: a closed dialog is in the page without `open`.
const dialog = () => screen.getByRole('dialog', { hidden: true })
const button = (name: string) => screen.getByRole('button', { name })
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
  fireEvent.pointerDown(dialog())
  fireEvent.click(dialog(), { clientX: 1, clientY: 1 })
}
// Gives the dialog a box from (100, 100) to (300, 300).
const boxDialog = () => {
  vi.spyOn(dialog(), 'getBoundingClientRect').mockReturnValue({
    left: 100,
    top: 100,
    right: 300,
    bottom: 300,
  } as DOMRect)
}
const press = (at: number, from: Element = dialog()) => {
  fireEvent.pointerDown(from)
  fireEvent.click(dialog(), { clientX: at, clientY: at })
}
// A close request, as the browser sends one: an event the page may cancel.
const requestClose = () => {
  const event = new Event('cancel', { cancelable: true })
  fireEvent(dialog(), event)
  return event
}
// The browser closes the dialog itself: it is no longer open, then `close`.
const browserCloses = () => {
  dialog().removeAttribute('open')
  fireEvent(dialog(), new Event('close'))
}
// Opens an uncontrolled modal and returns the spy for the changes after that.
const renderOpen = (forceAction = false) => {
  const onOpenChange = vi.fn()
  render(
    <Modal {...props} forceAction={forceAction} onOpenChange={onOpenChange} />,
  )
  open()
  onOpenChange.mockClear()
  return onOpenChange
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
    const server = within(container)
    const element = server.getByRole('dialog', { hidden: true })
    expect(element.hasAttribute('open')).toBe(false)
    expect(
      server
        .getByRole('button', { name: 'Finish assessment' })
        .getAttribute('aria-controls'),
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
    expect(
      screen.queryByRole('button', { name: 'Close this window' }),
    ).toBeNull()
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

  it('opens again when the browser closes it and the parent keeps it open', () => {
    const onOpenChange = vi.fn()
    render(<Modal {...props} open onOpenChange={onOpenChange} />)
    browserCloses()
    expect(onOpenChange.mock.calls).toEqual([[false]])
    expect(dialog().hasAttribute('open')).toBe(true)
  })

  it('cancels a close request, closes and returns focus to the opener', () => {
    const onOpenChange = renderOpen()
    expect(requestClose().defaultPrevented).toBe(true)
    expect(onOpenChange.mock.calls).toEqual([[false]])
    expect(dialog().hasAttribute('open')).toBe(false)
    expect(document.activeElement).toBe(opener())
  })

  it('cancels a close request and stays open when forced-action', () => {
    const onOpenChange = renderOpen(true)
    expect(requestClose().defaultPrevented).toBe(true)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(dialog().hasAttribute('open')).toBe(true)
  })

  it('opens again when the browser closes a forced-action modal', () => {
    const onOpenChange = renderOpen(true)
    const showModal = vi.spyOn(dialog() as HTMLDialogElement, 'showModal')
    browserCloses()
    expect(showModal).toHaveBeenCalledTimes(1)
    expect(dialog().hasAttribute('open')).toBe(true)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('reports closed and returns focus when the browser closes it', () => {
    const onOpenChange = renderOpen()
    browserCloses()
    expect(onOpenChange.mock.calls).toEqual([[false]])
    expect(dialog().hasAttribute('open')).toBe(false)
    expect(document.activeElement).toBe(opener())
  })

  it('reports one change when its own closing fires close', () => {
    const onOpenChange = renderOpen()
    const closed = vi.fn()
    dialog().addEventListener('close', closed)
    escape()
    expect(closed).toHaveBeenCalledTimes(1)
    expect(onOpenChange.mock.calls).toEqual([[false]])
  })

  it('closes on a press that starts and ends outside its box', () => {
    const onOpenChange = renderOpen()
    boxDialog()
    press(50)
    expect(onOpenChange.mock.calls).toEqual([[false]])
    expect(dialog().hasAttribute('open')).toBe(false)
  })

  it('stays open on a press inside its box, as on its scrollbar', () => {
    const onOpenChange = renderOpen()
    boxDialog()
    press(200)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(dialog().hasAttribute('open')).toBe(true)
  })

  it('stays open on a drag from its text to the backdrop', () => {
    const onOpenChange = renderOpen()
    boxDialog()
    press(50, screen.getByText(props.description))
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(dialog().hasAttribute('open')).toBe(true)
  })

  it('stays open on a press outside its box when forced-action', () => {
    const onOpenChange = renderOpen(true)
    boxDialog()
    press(50)
    expect(onOpenChange).not.toHaveBeenCalled()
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
