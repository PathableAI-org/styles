import type { HTMLAttributes, ReactNode, Ref } from 'react'
// The modal's classes are internal to `@pathableai/styles`: they are in no
// CSS module or bundle, so the component imports their stylesheet itself.
import '@pathableai/styles/dist/internal/modal.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'
import type { ControllableStateProps } from '../../internal/controllable-state/controllable-state.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import type { ButtonVariant } from '../Button/Button.js'
import { Icon } from '../Icon/index.js'
import { ModalDialog, type ModalDialogAction } from './ModalDialog.js'

/** One footer button of the modal. */
export type ModalAction = {
  /** The button's text. */
  label: string
  /** The button's colour style, as on `Button`. The default is the main action. */
  variant?: Exclude<ButtonVariant, 'outline'>
  /**
   * Called when the button is pressed, before the modal closes. A function
   * crosses only from a client component.
   */
  onClick?: () => void
}

/** The heading levels the modal's heading may take. */
export type ModalHeadingLevel = 2 | 3 | 4 | 5 | 6

/** The size axis of the Modal component page. */
export type ModalSize = 'default' | 'large'

/** The state props: uncontrolled with `defaultOpen`, or controlled with `open`. */
type StateProps = ControllableStateProps<
  {
    /** Whether the modal is open at first, when it holds its own state. Opening needs the client, so the server renders it closed. */
    defaultOpen?: boolean
    /** Whether the modal is open now, when the application holds the state. */
    open?: boolean
    /** Called with the new state each time the modal opens or closes. */
    onOpenChange?: (open: boolean) => void
  },
  'defaultOpen',
  'open',
  'onOpenChange'
>

/** Attributes the modal generates or fixes on its dialog, refused in the types. */
type Generated =
  | 'role'
  | 'aria-modal'
  | 'aria-labelledby'
  | 'aria-describedby'
  | 'aria-label'
  | 'data-force-action'
  | 'hidden'

/** The same attributes, with any children, dropped when a caller passes them anyway. */
const GENERATED = [
  'role',
  'aria-modal',
  'aria-labelledby',
  'aria-describedby',
  'aria-label',
  'data-force-action',
  'hidden',
  'children',
  'dangerouslySetInnerHTML',
] as const

export type ModalProps = Omit<
  HTMLAttributes<HTMLDialogElement>,
  'children' | 'dangerouslySetInnerHTML' | 'id' | 'defaultValue' | Generated
> &
  RefuseGenerated<Generated | 'children'> & {
    /**
     * The dialog's `id`, unique on the page. Required. The opener's
     * `aria-controls` names it, and the heading's and text's IDs derive from
     * it, as `<id>-heading` and `<id>-description`.
     */
    id: string
    /** The text of the button that opens the modal. */
    openerLabel: ReactNode
    /** The opener's colour style, as on `Button`. The default is the main action. */
    openerVariant?: Exclude<ButtonVariant, 'outline'>
    /** The heading, which names the dialog. */
    heading: ReactNode
    /** The heading's level, `2` to `6`. Required, with no default; choose the level that fits the page outline. */
    headingLevel: ModalHeadingLevel
    /** The text under the heading, which describes the dialog. */
    description: ReactNode
    /** The footer buttons, in order. Each one closes the modal. Put the least destructive first: focus moves to it when the modal opens. At least one is required, so that a forced-action modal can always be closed. */
    actions: readonly [ModalAction, ...ModalAction[]]
    /** The size. `large` is wider, for content that needs the width. */
    size?: ModalSize
    /** A forced-action modal has no close button and closes only from a footer button. */
    forceAction?: boolean
    /**
     * The URL the icon sprite is served from, for the close button's icon.
     * The application serves the file; the modal adds no entry point for it.
     */
    sprite?: string
    /** Added after the component classes on the `<dialog>`. */
    className?: string
    ref?: Ref<HTMLDialogElement>
  } & StateProps

/** The classes of a button with `variant`. */
function buttonClasses(variant: ButtonVariant | undefined): string {
  return variant === undefined || variant === 'default'
    ? 'pathable-button'
    : `pathable-button pathable-button--${variant}`
}

/** The footer button `action` as the dialog part takes it. */
function dialogAction(action: ModalAction): ModalDialogAction {
  return {
    label: action.label,
    className: buttonClasses(action.variant),
    onClick: action.onClick,
  }
}

/**
 * A button and the modal dialog it opens, over a dimmed page, that asks the
 * reader to respond before going on. It is server-safe: the heading, the text
 * and the close icon render on the server, and the opener and the dialog's
 * opening, closing and focus are client code. The server, and the page before
 * hydration, show the opener and the closed dialog; opening needs
 * `showModal()`, so only the client reaches the open state. It owns whether
 * the modal is open (uncontrolled, from `defaultOpen`) or reports each change
 * to the application that owns it (controlled, with `open` and
 * `onOpenChange`). Attributes it generates are never taken from props.
 */
export function Modal(props: ModalProps) {
  const {
    id,
    openerLabel,
    openerVariant,
    heading,
    headingLevel,
    description,
    actions,
    size,
    forceAction,
    sprite,
    defaultOpen,
    open,
    onOpenChange,
    className,
    ref,
    ...rest
  } = props
  const attributes = stripGenerated(
    rest,
    GENERATED,
  ) as HTMLAttributes<HTMLDialogElement>
  const [firstAction, ...otherActions] = actions
  const Heading = `h${String(headingLevel)}` as `h${ModalHeadingLevel}`
  const forced = forceAction === true

  return (
    <ModalDialog
      id={id}
      openerLabel={openerLabel}
      openerClassName={buttonClasses(openerVariant)}
      className={mergeClasses(
        'pathable-modal',
        size === 'large' ? 'pathable-modal--lg' : undefined,
        className,
      )}
      forceAction={forced}
      actions={[dialogAction(firstAction), ...otherActions.map(dialogAction)]}
      closeIcon={
        forced ? null : (
          <Icon name="close" {...(sprite === undefined ? {} : { sprite })} />
        )
      }
      attributes={attributes}
      defaultOpen={defaultOpen}
      open={open}
      onOpenChange={onOpenChange}
      dialogRef={ref}
    >
      <Heading className="pathable-modal__heading" id={`${id}-heading`}>
        {heading}
      </Heading>
      <div className="pathable-prose">
        <p id={`${id}-description`}>{description}</p>
      </div>
    </ModalDialog>
  )
}
