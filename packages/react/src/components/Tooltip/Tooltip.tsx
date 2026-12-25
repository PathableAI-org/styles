import { useId } from 'react'
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import { TooltipControl } from './TooltipControl.js'

/**
 * Attributes the component generates, so no caller sets them, and the state
 * props it does not have: its open state belongs to the pointer and focus.
 */
const GENERATED = [
  'aria-describedby',
  'type',
  'hidden',
  'open',
  'defaultOpen',
  'onOpenChange',
] as const

type Generated = (typeof GENERATED)[number]

export type TooltipProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  Generated | 'children' | 'content' | 'dangerouslySetInnerHTML'
> &
  RefuseGenerated<Generated> & {
    /** The button's content and accessible name. */
    children: ReactNode
    /** The tooltip's text, which describes the button. */
    content: string
    /** The side of the button the tooltip prefers to open on. */
    position?: 'top' | 'bottom' | 'left' | 'right'
    /** Utility classes added after the component classes on the button. */
    className?: string
    /** A ref to the button element. */
    ref?: Ref<HTMLButtonElement>
  }

/**
 * A button with a short description that opens while the pointer is over the
 * button or the description, or while the button has focus, and closes on
 * Escape. The server renders the description closed.
 */
export function Tooltip(props: TooltipProps) {
  const bodyId = useId()
  const { children, content, position = 'top', ref, ...rest } = props

  return (
    <span className="pathable-tooltip">
      <TooltipControl
        attributes={stripGenerated(rest, GENERATED)}
        bodyId={bodyId}
        content={content}
        position={position}
        ref={ref}
      >
        {children}
      </TooltipControl>
    </span>
  )
}
