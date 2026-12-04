import { useId } from 'react'
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import '@pathableai/styles/css/footer.css'
// The big example renders the styles-only `pathable-paragraph` in the sign-up
// area; it has no React component.
import '@pathableai/styles/css/paragraph.css'
import { List } from '../List/index.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The size axis of the Footer component page. */
export type FooterSize = 'default' | 'slim' | 'big'

/** The language-dependent text, with English defaults from the page's examples. */
export type FooterText = {
  /** The return-to-top link text. Default "Return to top". */
  returnToTop: string
}

const defaultText: FooterText = { returnToTop: 'Return to top' }
const defaultSprite = '/assets/img/sprite.svg'

/** A link of the footer. */
export type FooterLink = {
  /** The link target. */
  href: string
  /** The link text. */
  label: ReactNode
}

/** A social link: its icon comes from the sprite and its label names it. */
export type FooterSocialLink = {
  /** The link target. */
  href: string
  /** The accessible name of the icon, such as "LinkedIn". */
  label: string
  /** The name of the sprite symbol: the part of the reference after `#`. */
  icon: string
}

/** A headed group of links in the big footer. */
export type FooterGroup = {
  /** The group heading. */
  heading: ReactNode
  /** The heading's `id`, used as given. Empty or missing, one is generated. */
  headingId?: string
  /** The links of the group. */
  links: FooterLink[]
}

/** The logo of the organization. */
export type FooterLogo = {
  /** The image URL. */
  src: string
  /** The image text. Empty when the name beside it says the same. */
  alt: string
  /** The organization's name, beside the image. */
  name: ReactNode
}

/** The sign-up area of the big footer. */
export type FooterSignUp = {
  /** The sign-up heading. */
  heading: ReactNode
  /** The sign-up form, composed by the application. */
  form: ReactNode
}

type FooterCommonProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  /** The name of the footer's `<nav>`, such as "Footer navigation". */
  navLabel: string
  /** The logo and the organization's name. */
  logo: FooterLogo
  /** The contact links, in an `<address>`. Left out, there is no `<address>`. */
  contactLinks?: FooterLink[]
  /** The target of the return-to-top link. Default `#`. */
  returnToTopHref?: string
  /** Overrides of the default English text. */
  text?: Partial<FooterText>
  ref?: Ref<HTMLElement>
}

type FooterSecondaryProps = {
  /** The social links. Left out or empty, there is no social-links row. */
  socialLinks?: FooterSocialLink[]
  /** The heading above the contact details. */
  contactHeading?: ReactNode
  /** The URL the icon sprite is served from. */
  sprite?: string
}

type FooterNoSecondaryProps = {
  socialLinks?: never
  contactHeading?: never
  sprite?: never
}

type FooterDefaultProps = FooterCommonProps &
  FooterSecondaryProps & {
    size?: 'default'
    /** The primary links. */
    links: FooterLink[]
    groups?: never
    signUp?: never
  }

type FooterSlimProps = FooterCommonProps &
  FooterNoSecondaryProps & {
    size: 'slim'
    /** The primary links. */
    links: FooterLink[]
    groups?: never
    signUp?: never
  }

type FooterBigProps = FooterCommonProps &
  FooterSecondaryProps & {
    size: 'big'
    /** The headed groups of primary links. */
    groups: FooterGroup[]
    /** The sign-up heading and form. */
    signUp: FooterSignUp
    links?: never
  }

export type FooterProps = FooterDefaultProps | FooterSlimProps | FooterBigProps

function SocialLink({
  href,
  label,
  icon,
  sprite,
}: FooterSocialLink & { sprite: string }) {
  const titleId = useId()
  return (
    <a className="pathable-social-link" href={href}>
      <svg
        className="pathable-social-link__icon"
        role="img"
        focusable="false"
        aria-labelledby={titleId}
      >
        <title id={titleId}>{label}</title>
        <use href={`${sprite}#${icon}`} />
      </svg>
    </a>
  )
}

function BigGroup({ heading, headingId, links }: FooterGroup) {
  const generatedId = useId()
  const id = headingId ? headingId : generatedId
  return (
    <div className="mobile-lg:grid-col-6 desktop:grid-col-3">
      <section className="pathable-footer__primary-content pathable-footer__primary-content--collapsible">
        <h4 className="pathable-footer__primary-link" id={id}>
          {heading}
        </h4>
        <List marker="unstyled" aria-labelledby={id}>
          {links.map((link, index) => (
            <li key={index} className="pathable-footer__secondary-link">
              <a href={link.href}>{link.label}</a>
            </li>
          ))}
        </List>
      </section>
    </div>
  )
}

function Logo({
  logo,
  className,
  columnClass,
}: {
  logo: FooterLogo
  className: string
  columnClass: string
}) {
  return (
    <div className={className}>
      <div className={columnClass}>
        <img
          className="pathable-footer__logo-img"
          src={logo.src}
          alt={logo.alt}
        />
      </div>
      <div className={columnClass}>
        <p className="pathable-footer__logo-heading">{logo.name}</p>
      </div>
    </div>
  )
}

function SecondaryRow({
  logo,
  contactLinks,
  socialLinks,
  contactHeading,
  sprite,
}: {
  logo: FooterLogo
  contactLinks: FooterLink[]
  socialLinks: FooterSocialLink[]
  contactHeading: ReactNode
  sprite: string
}) {
  return (
    <div className="pathable-footer__secondary-section">
      <div className="grid-container">
        <div className="grid-row grid-gap">
          <Logo
            logo={logo}
            className="pathable-footer__logo grid-row mobile-lg:grid-col-6 mobile-lg:grid-gap-2"
            columnClass="mobile-lg:grid-col-auto"
          />
          <div className="pathable-footer__contact-links mobile-lg:grid-col-6">
            {socialLinks.length > 0 ? (
              <div className="pathable-footer__social-links grid-row grid-gap-1">
                {socialLinks.map((link, index) => (
                  <div key={index} className="grid-col-auto">
                    <SocialLink {...link} sprite={sprite} />
                  </div>
                ))}
              </div>
            ) : null}
            {contactHeading ? (
              <p className="pathable-footer__contact-heading">
                {contactHeading}
              </p>
            ) : null}
            {contactLinks.length > 0 ? (
              <address className="pathable-footer__address">
                <div className="pathable-footer__contact-info grid-row grid-gap">
                  {contactLinks.map((link, index) => (
                    <div key={index} className="grid-col-auto">
                      <a href={link.href}>{link.label}</a>
                    </div>
                  ))}
                </div>
              </address>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * The footer at the end of a page, in three sizes: `default`, `slim` and
 * `big`. The props are a union on `size`: `groups` and `signUp` belong to
 * `big` only, and `slim` takes no social links, contact heading or sprite.
 * Native `<footer>` attributes and `ref` pass through; `className` is added
 * after the component classes.
 */
export function Footer(props: FooterProps) {
  const {
    size = 'default',
    navLabel,
    logo,
    contactLinks = [],
    returnToTopHref = '#',
    text,
    className,
    links,
    groups,
    signUp,
    socialLinks,
    contactHeading,
    sprite,
    ...attributes
  } = props
  const returnToTop = text?.returnToTop ?? defaultText.returnToTop
  const iconSprite = sprite ?? defaultSprite

  const primaryLinks = (links ?? []).map((link, index) => (
    <li
      key={index}
      className={
        size === 'slim'
          ? 'mobile-lg:grid-col-6 desktop:grid-col-auto pathable-footer__primary-content'
          : 'mobile-lg:grid-col-4 desktop:grid-col-auto pathable-footer__primary-content'
      }
    >
      <a className="pathable-footer__primary-link" href={link.href}>
        {link.label}
      </a>
    </li>
  ))

  const returnLink = (
    <div className="grid-container pathable-footer__return-to-top">
      <a href={returnToTopHref}>{returnToTop}</a>
    </div>
  )

  let primary: ReactNode
  let secondary: ReactNode

  if (size === 'big') {
    primary = (
      <div className="pathable-footer__primary-section">
        <div className="grid-container">
          <div className="grid-row grid-gap">
            <div className="tablet:grid-col-8">
              <nav className="pathable-footer__nav" aria-label={navLabel}>
                <div className="grid-row mobile-lg:grid-gap-4">
                  {(groups ?? []).map((group, index) => (
                    <BigGroup key={index} {...group} />
                  ))}
                </div>
              </nav>
            </div>
            <div className="tablet:grid-col-4">
              <div className="pathable-sign-up">
                <h3 className="pathable-sign-up__heading">{signUp?.heading}</h3>
                {signUp?.form}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  } else if (size === 'slim') {
    primary = (
      <div className="pathable-footer__primary-section">
        <div className="pathable-footer__primary-container grid-row">
          <div className="mobile-lg:grid-col-8">
            <nav className="pathable-footer__nav" aria-label={navLabel}>
              <ul className="grid-row grid-gap">{primaryLinks}</ul>
            </nav>
          </div>
          {contactLinks.length > 0 ? (
            <div className="mobile-lg:grid-col-4">
              <address className="pathable-footer__address">
                <div className="grid-row grid-gap">
                  {contactLinks.map((link, index) => (
                    <div
                      key={index}
                      className="grid-col-auto mobile-lg:grid-col-12 desktop:grid-col-auto"
                    >
                      <div className="pathable-footer__contact-info">
                        <a href={link.href}>{link.label}</a>
                      </div>
                    </div>
                  ))}
                </div>
              </address>
            </div>
          ) : null}
        </div>
      </div>
    )
  } else {
    primary = (
      <div className="pathable-footer__primary-section">
        <nav className="pathable-footer__nav" aria-label={navLabel}>
          <ul className="grid-row grid-gap">{primaryLinks}</ul>
        </nav>
      </div>
    )
  }

  if (size === 'slim') {
    secondary = (
      <div className="pathable-footer__secondary-section">
        <div className="grid-container">
          <Logo
            logo={logo}
            className="pathable-footer__logo grid-row grid-gap-2"
            columnClass="grid-col-auto"
          />
        </div>
      </div>
    )
  } else {
    secondary = (
      <SecondaryRow
        logo={logo}
        contactLinks={contactLinks}
        socialLinks={socialLinks ?? []}
        contactHeading={contactHeading}
        sprite={iconSprite}
      />
    )
  }

  return (
    <footer
      {...attributes}
      className={mergeClasses(
        'pathable-footer',
        size === 'slim' ? 'pathable-footer--slim' : undefined,
        size === 'big' ? 'pathable-footer--big' : undefined,
        className,
      )}
    >
      {returnLink}
      {primary}
      {secondary}
    </footer>
  )
}
