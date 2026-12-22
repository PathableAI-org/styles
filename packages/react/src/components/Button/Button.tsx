import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
  Ref,
} from 'react'
import '@pathableai/styles/css/button.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'
import type { ControllableStateProps } from '../../internal/controllable-state/controllable-state.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import { ButtonToggle } from './ButtonToggle.js'

/** The style axis of the Button component page. */
export type ButtonVariant =
  | 'default'
  | 'secondary'
  | 'accent-cool'
  | 'accent-warm'
  | 'base'
  | 'outline'
  | 'unstyled'

/** The size axis of the Button component page. */
export type ButtonSize = 'default' | 'big'

/** The surface axis of the Button component page. */
export type ButtonSurface = 'default' | 'inverse'

type ButtonVariantProps =
  | {
      /** The colour style. The default is the main action. */
      variant?: ButtonVariant
      /** The inverse surface applies only to an outline button. */
      surface?: 'default'
    }
  | {
      variant: 'outline'
      /** `inverse` is for an outline button on a dark surface. */
      surface?: ButtonSurface
    }

type ButtonCommonProps = ButtonVariantProps & {
  /** The size. `big` is for a lone call to action. */
  size?: ButtonSize
  children?: ReactNode
}

/** Attributes only a `<button>` has; a link refuses them. */
type ButtonOnlyAttributes =
  | 'type'
  | 'disabled'
  | 'form'
  | 'formAction'
  | 'formEncType'
  | 'formMethod'
  | 'formNoValidate'
  | 'formTarget'
  | 'name'
  | 'value'
  | 'popover'
  | 'popoverTarget'
  | 'popoverTargetAction'

/** A Button that is not a toggle takes no toggle state props. */
type NoToggleProps = {
  defaultPressed?: never
  pressed?: never
  onPressedChange?: never
}

/**
 * The toggle state props: uncontrolled with `defaultPressed`, or controlled
 * with `pressed`. Either one makes the Button a toggle with `aria-pressed`.
 */
type ToggleProps = ControllableStateProps<
  {
    /** Makes the Button a toggle that holds its own state, pressed at first when `true`. */
    defaultPressed: boolean
    /** Makes the Button a toggle whose state the application holds: whether it is pressed now. */
    pressed: boolean
    /** Called with the new state each time the toggle is pressed, in both modes. */
    onPressedChange?: (pressed: boolean) => void
  },
  'defaultPressed',
  'pressed',
  'onPressedChange'
> &
  RefuseGenerated<'aria-pressed'>

type ButtonElementProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'aria-pressed'
> &
  ButtonCommonProps & {
    href?: never
    ref?: Ref<HTMLButtonElement>
  } & (
    | (NoToggleProps & {
        /** Set it yourself only on a Button that is not a toggle, such as in a segmented Button group. */
        'aria-pressed'?: ButtonHTMLAttributes<HTMLButtonElement>['aria-pressed']
      })
    | ToggleProps
  )

type ButtonLinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  'children' | 'href'
> &
  ButtonCommonProps & {
    /** With `href`, Button renders an `<a>` with the same classes. */
    href: string
    ref?: Ref<HTMLAnchorElement>
  } & { [Name in ButtonOnlyAttributes]?: never } & NoToggleProps

export type ButtonProps = ButtonElementProps | ButtonLinkProps

/** The attribute a toggle Button generates, dropped when a caller passes it anyway. */
const GENERATED = ['aria-pressed'] as const

/**
 * A control that starts an action, drawn as a filled or outlined button.
 * Renders a native `<button>`, or an `<a>` with the same classes when given
 * `href`. It sets no `type`: the consumer owns it. With `defaultPressed` or
 * `pressed` it is a toggle: its client part renders `aria-pressed` and turns
 * it on and off. Without them it renders on the server with no client code.
 */
export function Button({
  variant,
  size,
  surface,
  className,
  children,
  defaultPressed,
  pressed,
  onPressedChange,
  ...attributes
}: ButtonProps) {
  const classes = mergeClasses(
    'pathable-button',
    variant && variant !== 'default'
      ? `pathable-button--${variant}`
      : undefined,
    size === 'big' ? 'pathable-button--big' : undefined,
    surface === 'inverse' ? 'pathable-button--inverse' : undefined,
    className,
  )

  if (
    typeof attributes.href !== 'string' &&
    (defaultPressed !== undefined || pressed !== undefined)
  ) {
    const toggle = stripGenerated(attributes, GENERATED) as Omit<
      ButtonElementProps,
      'aria-pressed' | keyof ButtonCommonProps
    >
    return (
      <ButtonToggle
        {...toggle}
        className={classes}
        defaultPressed={defaultPressed}
        pressed={pressed}
        onPressedChange={onPressedChange}
      >
        {children}
      </ButtonToggle>
    )
  }

  if (typeof attributes.href === 'string') {
    const { ref, ...anchor } = attributes as ButtonLinkProps
    return (
      <a {...anchor} ref={ref} className={classes}>
        {children}
      </a>
    )
  }
  return (
    <button {...attributes} className={classes}>
      {children}
    </button>
  )
}
