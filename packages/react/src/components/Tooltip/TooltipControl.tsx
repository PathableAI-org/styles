'use client'

import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react'
// The tooltip's classes are internal to `@pathableai/styles`: they are in no
// CSS module or bundle, so the component imports their stylesheet itself.
import '@pathableai/styles/dist/internal/tooltip.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** What the server-safe `Tooltip` passes to its client part. */
export type TooltipControlProps = {
  /** The button's other attributes, without the generated ones. */
  attributes: ButtonHTMLAttributes<HTMLButtonElement>
  bodyId: string
  children: ReactNode
  content: string
  position: 'top' | 'bottom' | 'left' | 'right'
  ref?: Ref<HTMLButtonElement> | undefined
}

/**
 * Internal client part of `Tooltip`, never exported from the package: the
 * button and the tooltip body, which hold whether the tooltip is open.
 */
export function TooltipControl({
  attributes,
  bodyId,
  children,
  content,
  position,
  ref,
}: TooltipControlProps) {
  const [overButton, setOverButton] = useState(false)
  const [overBody, setOverBody] = useState(false)
  const [focused, setFocused] = useState(false)
  // Escape closes the tooltip until a new hover or focus starts.
  const [dismissed, setDismissed] = useState(false)
  const open = (overButton || overBody || focused) && !dismissed

  const button = useRef<HTMLButtonElement>(null)
  // The consumer's ref receives the same button.
  useImperativeHandle(ref, () => button.current as HTMLButtonElement, [])

  // A button focused before the page hydrated raised no focus event here.
  useEffect(() => {
    const element = button.current
    if (element !== null && element === element.ownerDocument.activeElement) {
      setFocused(true)
    }
  }, [])

  useEffect(() => {
    const page = button.current?.ownerDocument
    if (!open || page === undefined) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setDismissed(true)
      // A hidden body raises no pointer leave. The button stays on the page
      // and raises its own, so the pointer still counts as over it.
      setOverBody(false)
    }
    page.addEventListener('keydown', handleKeyDown)
    return () => {
      page.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const {
    className,
    onBlur,
    onFocus,
    onPointerEnter,
    onPointerLeave,
    ...rest
  } = attributes

  return (
    <>
      <button
        {...rest}
        ref={button}
        type="button"
        className={mergeClasses(
          'pathable-button',
          'pathable-tooltip__trigger',
          className,
        )}
        aria-describedby={bodyId}
        onFocus={(event) => {
          onFocus?.(event)
          setFocused(true)
          setDismissed(false)
        }}
        onBlur={(event) => {
          onBlur?.(event)
          setFocused(false)
        }}
        onPointerEnter={(event) => {
          onPointerEnter?.(event)
          setOverButton(true)
          setDismissed(false)
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event)
          setOverButton(false)
        }}
      >
        {children}
      </button>{' '}
      <span
        className={mergeClasses(
          'pathable-tooltip__body',
          position === 'top'
            ? undefined
            : `pathable-tooltip__body--${position}`,
        )}
        id={bodyId}
        role="tooltip"
        hidden={!open}
        onPointerEnter={() => {
          setOverBody(true)
        }}
        onPointerLeave={() => {
          setOverBody(false)
        }}
      >
        {content}
      </span>
    </>
  )
}
