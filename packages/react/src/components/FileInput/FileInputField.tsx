'use client'

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type RefCallback,
} from 'react'
// The file input's classes are internal to `@pathableai/styles`: they are in no
// CSS module or bundle, so the component imports their stylesheet itself.
import '@pathableai/styles/dist/internal/file-input.css'
import { FormFieldErrorMessage } from '../../internal/form-field/error-message.js'
import { fieldDescription } from '../../internal/form-field/field-description.js'
import { FormFieldGroup } from '../../internal/form-field/form-group.js'
import { FormFieldHint } from '../../internal/form-field/hint.js'
import { FormFieldLabel } from '../../internal/form-field/label.js'
import { mergeClasses } from '../../internal/resolvers/mergeClasses.js'

/** What the server-safe `FileInput` passes to its client part. */
export type FileInputFieldProps = {
  /** The input's other attributes, without the generated ones. */
  attributes: InputHTMLAttributes<HTMLInputElement>
  id: string
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  ref?: Ref<HTMLInputElement> | undefined
}

const INVALID_TYPE_MESSAGE = 'Error: This is not a valid file type.'

/** A transparent pixel, so a preview image shows only its icon (as USWDS). */
const SPACER_GIF =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

/** The icon of each file name extension that has its own, as in USWDS. */
const ICONS = new Map([
  ['pdf', 'pdf'],
  ['doc', 'word'],
  ['docx', 'word'],
  ['pages', 'word'],
])

function iconOf(name: string): string {
  const extension = name.slice(name.lastIndexOf('.') + 1).toLowerCase()
  return ICONS.get(extension) ?? 'generic'
}

/**
 * Whether `accept` allows the file: by its name's extension, its MIME type or
 * a `type/*` wildcard. A file picker only suggests these types, and a dropped
 * file skips them.
 */
function isAccepted(file: File, accept: string | undefined): boolean {
  const allowed = (accept ?? '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry !== '')
  if (allowed.length === 0) return true
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return allowed.some((entry) => {
    if (entry.startsWith('.')) return name.endsWith(entry)
    if (entry.endsWith('/*')) return type.startsWith(entry.slice(0, -1))
    return type === entry
  })
}

type Selection = { names: string[]; refused: boolean }

const NOTHING: Selection = { names: [], refused: false }

/** What the input holds now. A refused choice is removed from it. */
function readSelection(input: HTMLInputElement): Selection {
  const files = Array.from(input.files ?? [])
  if (!files.every((file) => isAccepted(file, input.accept))) {
    input.value = ''
    return { names: [], refused: true }
  }
  return { names: files.map((file) => file.name), refused: false }
}

function statusMessage(
  { names, refused }: Selection,
  multiple: boolean,
): string {
  if (refused) return INVALID_TYPE_MESSAGE
  if (names.length === 0) {
    return `No ${multiple ? 'files' : 'file'} selected.`
  }
  if (names.length === 1) {
    return `You have selected the file: ${names.join()}`
  }
  return `You have selected ${String(names.length)} files: ${names.join(', ')}`
}

/**
 * Internal client part of `FileInput`, never exported from the package: the
 * label, hint and error, the drop zone and the status region. They follow what
 * the reader chooses.
 */
export function FileInputField({
  attributes,
  id,
  label,
  hint,
  error,
  ref,
}: FileInputFieldProps) {
  const [selection, setSelection] = useState(NOTHING)
  const [dragging, setDragging] = useState(false)

  const description = fieldDescription({ id, hint, error })
  const hasError = description.errorId !== undefined

  const input = useRef<HTMLInputElement>(null)
  // The files the input holds, and whether it has focus. Setting or clearing
  // the error moves the field into or out of its error group, which makes a new
  // input that has neither.
  const held = useRef<FileList | null>(null)
  const focused = useRef(false)

  // A change of the error makes a new status region too. A screen reader may
  // not announce the text a region is inserted with, so the new one is empty
  // until the next task.
  const [region, setRegion] = useState({ hasError, filled: true })
  if (region.hasError !== hasError) setRegion({ hasError, filled: false })
  useEffect(() => {
    if (region.filled) return
    const timer = setTimeout(() => {
      setRegion({ ...region, filled: true })
    })
    return () => {
      clearTimeout(timer)
    }
  }, [region])

  // The consumer's ref receives the same input, and follows a new one.
  const attach = useCallback(
    (node: HTMLInputElement) => {
      input.current = node
      let cleanup: ReturnType<RefCallback<HTMLInputElement>>
      if (typeof ref === 'function') cleanup = ref(node)
      else if (ref) ref.current = node
      return () => {
        input.current = null
        if (typeof cleanup === 'function') cleanup()
        else if (typeof ref === 'function') ref(null)
        else if (ref) ref.current = null
      }
    },
    [ref],
  )

  useLayoutEffect(() => {
    const field = input.current
    if (field === null) return
    if ((held.current?.length ?? 0) > 0 && (field.files?.length ?? 0) === 0) {
      field.files = held.current
    }
    if (
      focused.current &&
      field.ownerDocument.activeElement === field.ownerDocument.body
    ) {
      field.focus()
    }
  }, [hasError])

  const read = useCallback(() => {
    if (input.current === null) return
    setSelection(readSelection(input.current))
    held.current = input.current.files
  }, [])

  // Files chosen before the page hydrated raised no change event.
  useEffect(() => {
    if ((input.current?.files?.length ?? 0) > 0) read()
  }, [read])

  // A form reset empties the field without a change event.
  useEffect(() => {
    const page = input.current?.ownerDocument
    if (page === undefined) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const handleReset = (event: Event) => {
      const field = input.current
      if (field === null || event.target !== field.form) return
      // The event comes before the values are reset.
      timer = setTimeout(() => {
        // A new input, made since the event, was given the files held before.
        const current = input.current
        if (!event.defaultPrevented && current !== null && current !== field) {
          current.value = ''
        }
        read()
      })
    }
    page.addEventListener('reset', handleReset, true)
    return () => {
      page.removeEventListener('reset', handleReset, true)
      clearTimeout(timer)
    }
  }, [read])

  const { className, onChange, multiple = false, ...rest } = attributes
  const disabled = rest.disabled === true
  const { names, refused } = selection
  const selected = names.length > 0
  const labelId = `${id}-label`
  const messageId = `${id}-message`
  const describedBy = mergeClasses(
    refused ? messageId : undefined,
    description['aria-describedby'],
  )
  const items = multiple ? 'files' : 'file'

  const content = (
    <>
      <FormFieldLabel
        // Only the status refers to the label, and a disabled field has none.
        {...(disabled ? {} : { id: labelId })}
        htmlFor={id}
        error={hasError}
      >
        {label}
      </FormFieldLabel>{' '}
      {description.hintId === undefined ? null : (
        <>
          <FormFieldHint id={description.hintId}>{hint}</FormFieldHint>{' '}
        </>
      )}
      {description.errorId === undefined ? null : (
        <>
          <FormFieldErrorMessage id={description.errorId}>
            {error}
          </FormFieldErrorMessage>{' '}
        </>
      )}
      <div className="pathable-file-input">
        {disabled ? null : (
          <div
            className="pathable-sr-only"
            role="status"
            aria-labelledby={labelId}
          >
            {region.filled ? statusMessage(selection, multiple) : ''}
          </div>
        )}
        <div
          className={mergeClasses(
            'pathable-file-input__target',
            dragging ? 'pathable-file-input__target--drag' : undefined,
          )}
          onDragEnter={() => {
            setDragging(!disabled)
          }}
          onDragOver={() => {
            setDragging(!disabled)
          }}
          onDragLeave={() => {
            setDragging(false)
          }}
          onDrop={() => {
            setDragging(false)
          }}
        >
          <div className="pathable-file-input__box" />
          {selected ? (
            <div
              className="pathable-file-input__preview-heading"
              aria-hidden="true"
            >
              {names.length === 1
                ? 'Selected file'
                : `${String(names.length)} files selected`}{' '}
              <span className="pathable-file-input__choose">
                {names.length === 1 ? 'Change file' : 'Change files'}
              </span>
            </div>
          ) : null}
          {refused ? (
            <div
              className="pathable-file-input__accepted-files-message"
              id={messageId}
            >
              {INVALID_TYPE_MESSAGE}
            </div>
          ) : null}
          <div
            className="pathable-file-input__instructions"
            aria-hidden="true"
            hidden={selected}
          >
            <span className="pathable-file-input__drag-text">
              {`Drag ${items} here or`}
            </span>{' '}
            <span className="pathable-file-input__choose">
              choose from folder
            </span>
          </div>
          {names.map((name, index) => (
            <div
              // Two files may share a name.
              key={`${String(index)}-${name}`}
              className="pathable-file-input__preview"
              aria-hidden="true"
            >
              <img
                className={`pathable-file-input__preview-image pathable-file-input__preview-image--${iconOf(name)}`}
                src={SPACER_GIF}
                alt=""
              />
              {name}
            </div>
          ))}
          <input
            {...rest}
            ref={attach}
            className={mergeClasses('pathable-file-input__input', className)}
            id={id}
            type="file"
            multiple={multiple}
            aria-invalid={hasError || refused ? true : undefined}
            aria-describedby={describedBy}
            onFocus={(event) => {
              focused.current = true
              rest.onFocus?.(event)
            }}
            onBlur={(event) => {
              focused.current = false
              rest.onBlur?.(event)
            }}
            onChange={(event: ChangeEvent<HTMLInputElement>) => {
              read()
              onChange?.(event)
            }}
          />
        </div>
      </div>
    </>
  )

  return hasError ? <FormFieldGroup error>{content}</FormFieldGroup> : content
}
