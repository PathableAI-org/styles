import { useId, type HTMLAttributes, type Ref } from 'react'
// The banner's classes are internal to `@pathableai/styles`: they are in no
// CSS module or bundle, so the component imports their stylesheet itself.
import '@pathableai/styles/dist/internal/banner.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'
import type { ControllableStateProps } from '../../internal/controllable-state/controllable-state.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import { Icon } from '../Icon/index.js'
import { BannerDisclosure } from './BannerDisclosure.js'

/** The state props: uncontrolled with `defaultExpanded`, or controlled with `expanded`. */
type StateProps = ControllableStateProps<
  {
    /** Whether the guidance is shown at first, when the banner holds its own state. */
    defaultExpanded?: boolean
    /** Whether the guidance is shown now, when the application holds the state. */
    expanded?: boolean
    /** Called with the new state each time the guidance is shown or hidden. */
    onExpandedChange?: (expanded: boolean) => void
  },
  'defaultExpanded',
  'expanded',
  'onExpandedChange'
>

/** Attributes the banner generates or fixes, refused in the types. */
type Generated =
  | 'aria-expanded'
  | 'aria-controls'
  | 'hidden'
  | 'aria-label'
  | 'aria-labelledby'

export type BannerProps = Omit<
  HTMLAttributes<HTMLElement>,
  'children' | 'defaultValue' | Generated
> &
  RefuseGenerated<Generated> & {
    /**
     * The guidance panel's ID, used as given. An empty or missing value falls
     * back to a generated ID; the button's `aria-controls` always names it.
     */
    guidanceId?: string
    /**
     * The URL the icon sprite is served from. The application serves the
     * file; the banner adds no entry point for it.
     */
    sprite?: string
    /** Added after the component classes on the `<section>`. */
    className?: string
    ref?: Ref<HTMLElement>
  } & StateProps

/**
 * Attributes the banner generates or fixes, dropped when a caller passes them
 * anyway despite the types, with any children.
 */
const GENERATED = [
  'aria-expanded',
  'aria-controls',
  'hidden',
  'aria-label',
  'aria-labelledby',
  'children',
] as const

/**
 * Strings of PathAble's chosen banner wording; the rest is inline in the
 * markup below. All of it must match the banner fixtures.
 */
const TEXT = {
  label: 'Official PathAble website',
  header: 'An official website of PathAble',
  action: 'Here’s how you know',
  domainHeading: 'Official PathAble websites use pathable.ai',
  domainDomain: 'pathable.ai',
  httpsHeading: 'Secure PathAble websites use HTTPS',
} as const

/**
 * The banner at the top of a page that says it is an official PathAble
 * website, with a button that shows or hides how to tell. It is server-safe:
 * the text and the guidance render on the server, and only the disclosure
 * part (the header's button and the guidance panel's visibility) is client
 * code. It owns whether the guidance is shown (uncontrolled, from
 * `defaultExpanded`) or reports each change to the application that owns it
 * (controlled, with `expanded` and `onExpandedChange`). Attributes it
 * generates are never taken from props.
 */
export function Banner(props: BannerProps) {
  const {
    guidanceId,
    sprite,
    defaultExpanded,
    expanded,
    onExpandedChange,
    className,
    ...rest
  } = props
  const attributes = stripGenerated(rest, GENERATED)
  const generatedId = useId()
  const panelId =
    guidanceId === undefined || guidanceId === ''
      ? `${generatedId}-guidance`
      : guidanceId
  const iconSprite = sprite === undefined ? {} : { sprite }

  return (
    <section
      {...attributes}
      className={mergeClasses('pathable-banner', className)}
      aria-label={TEXT.label}
    >
      <BannerDisclosure
        guidanceId={panelId}
        defaultExpanded={defaultExpanded}
        expanded={expanded}
        onExpandedChange={onExpandedChange}
        headerText={
          <div
            className="pathable-banner__header-text-group"
            aria-hidden="true"
          >
            <p className="pathable-banner__header-text">{TEXT.header}</p>
            <p className="pathable-banner__header-action">{TEXT.action}</p>
          </div>
        }
        buttonText={
          <span className="pathable-banner__button-text">{TEXT.action}</span>
        }
      >
        <div className="pathable-banner__guidance">
          <Icon
            name="verified"
            {...iconSprite}
            className="pathable-banner__icon"
          />
          <p className="pathable-banner__guidance-text">
            <strong>{TEXT.domainHeading}</strong>
            <br />A web address ending in <strong>
              {TEXT.domainDomain}
            </strong>{' '}
            belongs to PathAble.
          </p>
        </div>
        <div className="pathable-banner__guidance">
          <Icon name="lock" {...iconSprite} className="pathable-banner__icon" />
          <p className="pathable-banner__guidance-text">
            <strong>{TEXT.httpsHeading}</strong>
            <br />A lock or <strong>https://</strong> means you have safely
            connected to the website. Share sensitive information only on
            official, secure websites.
          </p>
        </div>
      </BannerDisclosure>
    </section>
  )
}
