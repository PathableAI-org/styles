import { useId, type HTMLAttributes, type Ref } from 'react'
// The language selector's classes are internal to `@pathableai/styles`: they
// are in no CSS module or bundle, so the component imports their stylesheet
// itself.
import '@pathableai/styles/dist/internal/language-selector.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'
import type { ControllableStateProps } from '../../internal/controllable-state/controllable-state.js'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import { LanguageSelectorMenu } from './LanguageSelectorMenu.js'

/** One language the site is also in. */
export type LanguageSelectorLanguage = {
  /** The URL of the site in this language. */
  href: string
  /** The language's tag, such as `es`: the link's `hreflang` and the name's `lang`. */
  lang: string
  /** The language's name in the language itself, such as `Español`. */
  name: string
  /**
   * The language's name in the page's language, such as `Spanish`, shown
   * after `name` in the list. The single link of a two-language site does
   * not show it.
   */
  translatedName?: string
}

/** The state props: uncontrolled with `defaultExpanded`, or controlled with `expanded`. */
type StateProps = ControllableStateProps<
  {
    /** Whether the list is shown at first, when the selector holds its own state. */
    defaultExpanded?: boolean
    /** Whether the list is shown now, when the application holds the state. */
    expanded?: boolean
    /** Called with the new state each time the list is shown or hidden. */
    onExpandedChange?: (expanded: boolean) => void
  },
  'defaultExpanded',
  'expanded',
  'onExpandedChange'
>

/** Attributes the language selector generates, refused in the types. */
type Generated = 'aria-expanded' | 'aria-controls' | 'hidden'

export type LanguageSelectorProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'defaultValue' | Generated
> &
  RefuseGenerated<Generated> & {
    /**
     * The other languages the site is in. With one, the selector is a single
     * link to it; with two or more, a button that shows and hides a list of
     * links.
     */
    languages: readonly LanguageSelectorLanguage[]
    /** The button's text. The default is `Languages`. */
    label?: string
    /**
     * The list's ID, used as given. An empty or missing value falls back to a
     * generated ID; the button's `aria-controls` always names it.
     */
    listId?: string
    /** Added after the component classes on the root `<div>`. */
    className?: string
    ref?: Ref<HTMLDivElement>
  } & StateProps

/**
 * Attributes the language selector generates, dropped when a caller passes
 * them anyway despite the types, with any children.
 */
const GENERATED = [
  'aria-expanded',
  'aria-controls',
  'hidden',
  'children',
] as const

/**
 * A link's text: the language's own name, which alone carries its `lang`,
 * then its name in the page's language.
 */
function LanguageName({ language }: { language: LanguageSelectorLanguage }) {
  return (
    <>
      <strong lang={language.lang}>{language.name}</strong>
      {language.translatedName === undefined || language.translatedName === ''
        ? null
        : ` ${language.translatedName}`}
    </>
  )
}

/**
 * The language selector: links to the site in other languages. For a site in
 * two languages it is one link, named in the other language, with no
 * behaviour. For three or more it is a button that shows and hides a list of
 * links, each named in its own language and then in the page's language. It
 * is server-safe: the links render on the server, and only the menu part (the
 * button and the list's visibility) is client code. It owns whether the list
 * is shown (uncontrolled, from `defaultExpanded`) or reports each change to
 * the application that owns it (controlled, with `expanded` and
 * `onExpandedChange`). Attributes it generates are never taken from props.
 */
export function LanguageSelector(props: LanguageSelectorProps) {
  const {
    languages,
    label,
    listId,
    defaultExpanded,
    expanded,
    onExpandedChange,
    className,
    ...rest
  } = props
  const attributes = stripGenerated(rest, GENERATED)
  const generatedId = useId()
  const menuId =
    listId === undefined || listId === '' ? `${generatedId}-languages` : listId
  const rootClassName = mergeClasses('pathable-language-selector', className)
  const only = languages.length === 1 ? languages[0] : undefined

  if (only !== undefined) {
    return (
      <div {...attributes} className={rootClassName}>
        <a
          className="pathable-language-selector__link"
          href={only.href}
          hrefLang={only.lang}
          lang={only.lang}
        >
          {only.name}
        </a>
      </div>
    )
  }

  return (
    <div {...attributes} className={rootClassName}>
      <LanguageSelectorMenu
        listId={menuId}
        label={label === undefined || label === '' ? 'Languages' : label}
        defaultExpanded={defaultExpanded}
        expanded={expanded}
        onExpandedChange={onExpandedChange}
      >
        {languages.map((language) => (
          <li
            key={`${language.lang} ${language.href}`}
            className="pathable-language-selector__submenu-item"
          >
            <a href={language.href} hrefLang={language.lang}>
              <LanguageName language={language} />
            </a>
          </li>
        ))}
      </LanguageSelectorMenu>
    </div>
  )
}
