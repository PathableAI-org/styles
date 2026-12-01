import { useId } from 'react'
import type { Ref, SVGAttributes } from 'react'
import '@pathableai/styles/css/icon.css'
import { mergeClasses } from '../../../internal/resolvers/mergeClasses.js'

/** The size axis of the Icon component page. */
export type IconSize =
  | 'default'
  | 'size-3'
  | 'size-4'
  | 'size-5'
  | 'size-6'
  | 'size-7'
  | 'size-8'
  | 'size-9'

/** Attributes Icon owns, so a consumer cannot pass them to the SVG. */
type OwnedAttributes =
  | 'id'
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'role'
  | 'focusable'
  | 'aria-hidden'
  | 'aria-labelledby'
  | 'aria-label'

export type IconProps = Omit<SVGAttributes<SVGSVGElement>, OwnedAttributes> & {
  /** The name of the sprite symbol: the part of the reference after `#`. */
  name: string
  /**
   * The URL the sprite is served from. The application serves the file;
   * Icon adds no entry point for it.
   */
  sprite?: string
  /** The size modifier. The default is 1em square, the font size around it. */
  size?: IconSize
  /**
   * The accessible name of an icon that carries meaning on its own. Leave it
   * out for a decorative icon beside text that says the same thing.
   */
  label?: string
  /**
   * The SVG's ID. Defaults to none; the title's ID derives from it when it is
   * given.
   */
  id?: string
  ref?: Ref<SVGSVGElement>
}

/**
 * An inline SVG icon that references a named symbol of the PathAble sprite.
 * With a `label` it is named by a `<title>`; without one it is hidden from
 * assistive technology.
 */
export function Icon({
  name,
  sprite = '/assets/img/sprite.svg',
  size,
  label,
  id,
  className,
  ...attributes
}: IconProps) {
  const generatedId = useId()
  const titleId = id ? `${id}-title` : `${generatedId}-title`
  const labelled = label !== undefined && label !== ''
  return (
    <svg
      {...attributes}
      id={id || undefined}
      className={mergeClasses(
        'pathable-icon',
        size === undefined || size === 'default'
          ? undefined
          : `pathable-icon--${size}`,
        className,
      )}
      aria-label={undefined}
      aria-hidden={labelled ? undefined : true}
      aria-labelledby={labelled ? titleId : undefined}
      focusable="false"
      role="img"
    >
      {labelled ? <title id={titleId}>{label}</title> : null}
      <use href={`${sprite}#${name}`} />
    </svg>
  )
}
