import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
  Ref,
} from 'react'
import '@pathableai/styles/css/button.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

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
      variant?: Exclude<ButtonVariant, 'outline'>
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

type ButtonElementProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children'
> &
  ButtonCommonProps & {
    href?: never
    ref?: Ref<HTMLButtonElement>
  }

type ButtonLinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  'children' | 'href'
> &
  ButtonCommonProps & {
    /** With `href`, Button renders an `<a>` with the same classes. */
    href: string
    ref?: Ref<HTMLAnchorElement>
  } & { [Name in ButtonOnlyAttributes]?: never }

export type ButtonProps = ButtonElementProps | ButtonLinkProps

/**
 * A control that starts an action, drawn as a filled or outlined button.
 * Renders a native `<button>`, or an `<a>` with the same classes when given
 * `href`. It sets no `type`: the consumer owns it.
 */
export function Button({
  variant,
  size,
  surface,
  className,
  children,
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

  if (typeof attributes.href === 'string') {
    const { ref, ...anchor } = attributes as ButtonLinkProps
    return (
      <a {...anchor} ref={ref} className={classes}>
        {children}
      </a>
    )
  }
  return (
    <button {...(attributes as ButtonElementProps)} className={classes}>
      {children}
    </button>
  )
}
