import type { AnchorHTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/link.css'
// The dark-background example renders the styles-only `pathable-dark-background`
// container, which has no React component.
import '@pathableai/styles/css/dark-background.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The destination axis of the Link component page. */
export type LinkDestination = 'internal' | 'external'

/** The background axis of the Link component page. */
export type LinkBackground = 'light' | 'alt'

type LinkVariantProps =
  | {
      /** A link within the application (default), or to another website. */
      destination?: 'internal'
      /** The alt background applies only to an external link. */
      background?: 'light'
    }
  | {
      destination: 'external'
      /** `alt` is for an external link on a dark background. */
      background?: LinkBackground
    }

export type LinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  'children'
> &
  LinkVariantProps & {
    children?: ReactNode
    ref?: Ref<HTMLAnchorElement>
  }

/**
 * A text link in the PathAble link colour. Native anchor attributes pass
 * through; the stylesheet draws the external icon and hidden label.
 */
export function Link({
  destination,
  background,
  className,
  children,
  ...attributes
}: LinkProps) {
  return (
    <a
      {...attributes}
      className={mergeClasses(
        'pathable-link',
        destination === 'external' ? 'pathable-link--external' : undefined,
        background === 'alt' ? 'pathable-link--alt' : undefined,
        className,
      )}
    >
      {children}
    </a>
  )
}
