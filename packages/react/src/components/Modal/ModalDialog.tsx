'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react'
import { useControllableState } from '../../internal/controllable-state/controllable-state.js'

/** One footer button, as the server-safe `Modal` passes it on. */
export type ModalDialogAction = {
  /** The button's text. */
  label: string
  /** The button's classes, from its variant. */
  className: string
  /** Called when the button is pressed, before the modal closes. */
  onClick?: (() => void) | undefined
}

/** What the server-safe `Modal` passes to its dialog part. */
export type ModalDialogProps = {
  /** The dialog's ID, which the opener's `aria-controls` names. */
  id: string
  /** The opener's text. */
  openerLabel: ReactNode
  /** The opener's classes, from its variant. */
  openerClassName: string
  /** The dialog's classes. */
  className: string | undefined
  /** Whether the modal is forced-action: no close button, no Escape, no press outside. */
  forceAction: boolean
  /** The footer buttons, in order; at least one. */
  actions: readonly [ModalDialogAction, ...ModalDialogAction[]]
  /** The heading and the text, rendered on the server and passed through. */
  children: ReactNode
  /** The close button's icon, rendered on the server; `null` for a forced-action modal. */
  closeIcon: ReactNode
  /** Other attributes for the `<dialog>`, already stripped of generated ones. */
  attributes: HTMLAttributes<HTMLDialogElement>
  /** Whether the modal is open at first, when it holds its own state. */
  defaultOpen?: boolean | undefined
  /** Whether the modal is open now, when the application holds the state. */
  open?: boolean | undefined
  /** Called with the new state each time the modal opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
  /** A ref to the `<dialog>`. */
  dialogRef?: Ref<HTMLDialogElement> | undefined
}

/** The elements that take part in sequential focus navigation inside the dialog. */
const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** The tabbable elements of `dialog` in tree order, skipping hidden ones. */
function tabbables(dialog: HTMLDialogElement): HTMLElement[] {
  return Array.from(dialog.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (element) => element.getClientRects().length > 0,
  )
}

/** Sets a ref given as a callback or an object. */
function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value)
  else if (ref) ref.current = value
}

/**
 * The client part of `Modal`, never exported from the package: the opener
 * button and the `<dialog>`. The opener names the dialog in `aria-controls`
 * and opens it with `showModal()`, so the dialog is in the top layer, its
 * scrim is its backdrop and the rest of the page is inert. Focus moves to the
 * first focusable element inside, as the browser does, and Tab and Shift+Tab
 * wrap at the dialog's ends. Escape, the close button, a footer button or a
 * press on the backdrop close it, and focus goes back to the opener. A
 * forced-action modal closes only from a footer button: it ignores Escape,
 * also when pressed again, and presses outside it. It owns the state
 * (uncontrolled, from `defaultOpen`) or reports each change to the
 * application that owns it (controlled, with `open` and `onOpenChange`).
 * Before hydration, and on the server, it renders the closed dialog, which
 * stays in the page without `open`; only the client reaches the open state.
 */
export function ModalDialog({
  id,
  openerLabel,
  openerClassName,
  className,
  forceAction,
  actions,
  children,
  closeIcon,
  attributes,
  defaultOpen,
  open,
  onOpenChange,
  dialogRef,
}: ModalDialogProps) {
  const [current, setCurrent] = useControllableState<boolean>({
    component: 'Modal',
    prop: 'open',
    value: open,
    defaultValue: defaultOpen ?? false,
    onChange: onOpenChange,
  })
  const dialog = useRef<HTMLDialogElement | null>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  // The state the dialog should show, read by the native `close` listener.
  const wanted = useRef(current)
  // Counts the times the browser closed the dialog itself, so that the effect
  // below shows it again when the application keeps it open.
  const [nativeCloses, setNativeCloses] = useState(0)

  const attachDialog = useCallback(
    (element: HTMLDialogElement | null) => {
      dialog.current = element
      setRef(dialogRef, element)
    },
    [dialogRef],
  )

  // Shows or closes the dialog to match the state. Closing it moves focus back
  // to the opener: while the dialog is open the rest of the page is inert, so
  // focus can only be inside the dialog or fallen to the body.
  useEffect(() => {
    wanted.current = current
    const element = dialog.current
    if (!element) return
    if (current && !element.open) {
      element.showModal()
    } else if (!current && element.open) {
      element.close()
      opener.current?.focus()
    }
  }, [current, nativeCloses])

  // The dialog's own listeners, attached natively: the keys, the close
  // request, the browser closing it and a press on the backdrop.
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    const close = () => {
      setCurrent(false)
    }

    // Escape is handled here and its default action cancelled, so that the
    // browser's own close request never runs: it could not be cancelled on a
    // second press. Tab and Shift+Tab wrap at the dialog's ends.
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (!forceAction) close()
        return
      }
      if (event.key !== 'Tab') return
      // The footer always holds at least one button, so the order is never
      // empty.
      const order = tabbables(element)
      const first = order[0]
      const last = order[order.length - 1]
      const active = element.ownerDocument.activeElement
      const wrapTo = event.shiftKey
        ? active === first && last
        : active === last && first
      if (!wrapTo) return
      event.preventDefault()
      wrapTo.focus()
    }

    // A close request that reaches the dialog without a keydown on it, such
    // as Escape while focus is on the body, is cancelled and handled as
    // Escape.
    const onCancel = (event: Event) => {
      event.preventDefault()
      if (!forceAction) close()
    }

    // The browser closed the dialog itself, which it may do on a repeated
    // close request it does not let the page cancel. A forced-action modal
    // opens again; any other modal reports that it closed, and opens again if
    // the application keeps it open.
    const onClose = () => {
      if (!wanted.current) return
      if (forceAction) {
        element.showModal()
        return
      }
      opener.current?.focus()
      close()
      setNativeCloses((count) => count + 1)
    }

    // A press on the backdrop targets the dialog itself, outside its box. The
    // press must also start there: a drag that starts inside the dialog, such
    // as a text selection, and ends over the backdrop is not a press outside.
    // The box check leaves out a press on the dialog's own scrollbar.
    let startedOnDialog = false
    const onPointerDown = (event: globalThis.PointerEvent) => {
      startedOnDialog = event.target === element
    }
    const onClick = (event: globalThis.MouseEvent) => {
      if (event.target !== element || !startedOnDialog || forceAction) return
      const box = element.getBoundingClientRect()
      const inside =
        event.clientX >= box.left &&
        event.clientX <= box.right &&
        event.clientY >= box.top &&
        event.clientY <= box.bottom
      if (!inside) close()
    }

    element.addEventListener('keydown', onKeyDown)
    element.addEventListener('cancel', onCancel)
    element.addEventListener('close', onClose)
    element.addEventListener('pointerdown', onPointerDown)
    element.addEventListener('click', onClick)
    return () => {
      element.removeEventListener('pointerdown', onPointerDown)
      element.removeEventListener('keydown', onKeyDown)
      element.removeEventListener('cancel', onCancel)
      element.removeEventListener('close', onClose)
      element.removeEventListener('click', onClick)
    }
  }, [forceAction, setCurrent])

  const close = () => {
    setCurrent(false)
  }

  return (
    <>
      <button
        type="button"
        ref={opener}
        className={openerClassName}
        aria-controls={id}
        onClick={() => {
          setCurrent(true)
        }}
      >
        {openerLabel}
      </button>
      <dialog
        {...attributes}
        ref={attachDialog}
        id={id}
        className={className}
        aria-labelledby={`${id}-heading`}
        aria-describedby={`${id}-description`}
        data-force-action={forceAction ? 'true' : undefined}
      >
        <div className="pathable-modal__content">
          <div className="pathable-modal__main">
            {children}
            <div className="pathable-modal__footer">
              <ul className="pathable-button-group">
                {actions.map((action, index) => (
                  <li className="pathable-button-group__item" key={index}>
                    <button
                      type="button"
                      className={action.className}
                      onClick={() => {
                        action.onClick?.()
                        close()
                      }}
                    >
                      {action.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          {forceAction ? null : (
            <button
              type="button"
              className="pathable-button pathable-modal__close"
              aria-label="Close this window"
              onClick={close}
            >
              {closeIcon}
            </button>
          )}
        </div>
      </dialog>
    </>
  )
}
