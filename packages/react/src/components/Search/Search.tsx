import { useId } from 'react'
import type {
  FormHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  Ref,
} from 'react'
import { Button } from '../Button/index.js'
import { Icon } from '../Icon/index.js'
import '@pathableai/styles/css/shared-form-control.css'
import '@pathableai/styles/css/shared-form-control-box.css'
import '@pathableai/styles/css/sr-only.css'
import '@pathableai/styles/css/shared-input.css'
import '@pathableai/styles/css/input.css'
import '@pathableai/styles/css/search.css'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** The size axis of the Search component page. */
export type SearchSize = 'default' | 'big' | 'small'

/** Attributes of the `<input>` that Search owns, so the types refuse them. */
type OwnedInputAttributes =
  'id' | 'type' | 'name' | 'className' | 'children' | 'dangerouslySetInnerHTML'

export type SearchInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  OwnedInputAttributes
>

export type SearchProps = Omit<
  FormHTMLAttributes<HTMLFormElement>,
  'children' | 'role' | 'name'
> & {
  /** The text of the visually hidden label that names the field. */
  label: ReactNode
  /** The field's `name` (not the form's), which the server reads the query by. */
  name: string
  /** The size. `big` is for a prominent search, `small` for a toolbar. */
  size?: SearchSize
  /** The submit button's text. Default "Search". */
  submitText?: string
  /** The field's ID, used as given. Generated when left out. */
  inputId?: string
  /** Merged after `pathable-input` on the field. */
  inputClassName?: string
  /** Other native `<input>` attributes. */
  inputProps?: SearchInputProps
  /** The URL the icon sprite is served from, passed to `Icon`. */
  sprite?: string
  ref?: Ref<HTMLFormElement>
}

/**
 * A search form: a visually hidden label, a search field and a submit button
 * in one row. The consumer wraps it in a `<section aria-label>`. Other
 * `<form>` attributes pass through.
 */
export function Search({
  label,
  name,
  size = 'default',
  submitText = 'Search',
  inputId,
  inputClassName,
  inputProps,
  sprite,
  className,
  ...attributes
}: SearchProps) {
  const generatedId = useId()
  const id = inputId || generatedId
  // The types refuse these; strip them for callers that bypass the types.
  const {
    id: _id,
    type: _type,
    name: _name,
    className: _className,
    children: _children,
    dangerouslySetInnerHTML: _html,
    ...input
  } = (inputProps ?? {}) as SearchInputProps & Record<string, unknown>
  const {
    role: _role,
    children: _formChildren,
    ...form
  } = attributes as typeof attributes & {
    role?: unknown
    children?: unknown
  }

  const icon = (
    <Icon
      name="search"
      className="pathable-search__submit-icon"
      {...(sprite === undefined ? {} : { sprite })}
    />
  )

  return (
    <form
      {...form}
      className={mergeClasses(
        'pathable-search',
        size === 'big' ? 'pathable-search--big' : undefined,
        size === 'small' ? 'pathable-search--small' : undefined,
        className,
      )}
      role="search"
    >
      <label className="pathable-sr-only" htmlFor={id}>
        {label}
      </label>{' '}
      <input
        {...input}
        className={mergeClasses('pathable-input', inputClassName)}
        id={id}
        type="search"
        name={name}
      />
      <Button type="submit">
        {size === 'small' ? (
          <>
            {icon}
            <span className="pathable-sr-only">{submitText}</span>
          </>
        ) : (
          <>
            <span className="pathable-search__submit-text">{submitText}</span>
            {icon}
          </>
        )}
      </Button>
    </form>
  )
}
