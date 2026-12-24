import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode, Ref } from 'react'
import {
  stripGenerated,
  type RefuseGenerated,
} from '../../internal/generated-attributes/generated-attributes.js'
import { FileInputField } from './FileInputField.js'

/**
 * Attributes the component generates, or that would hold the field's files,
 * so no caller sets them.
 */
const GENERATED = [
  'aria-describedby',
  'aria-invalid',
  'aria-label',
  'aria-labelledby',
  'defaultValue',
  'hidden',
  'role',
  'type',
  'value',
] as const

type Generated = (typeof GENERATED)[number]

export type FileInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  | Generated
  | 'id'
  | 'children'
  | 'dangerouslySetInnerHTML'
  // The native `prefix` attribute (RDFa) is not offered.
  | 'prefix'
> &
  RefuseGenerated<Generated | 'files' | 'onValueChange'> & {
    /** The visible label and the field's accessible name. */
    label: ReactNode
    /** Helper text, shown between the label and the field. */
    hint?: ReactNode
    /**
     * The field's ID. Defaults to a generated ID. The label, hint and message
     * IDs are derived from it.
     */
    id?: string
    /** An error your application found, such as a missing file. */
    error?: ReactNode
    /** The name the files are sent with in a form. */
    name?: string
    /** Lets the reader choose several files. */
    multiple?: boolean
    /** The file types the field takes, as the native attribute names them. */
    accept?: string
    /** Stops the reader from choosing a file. */
    disabled?: boolean
    /** Utility classes added after the component classes on the input. */
    className?: string
    /** A ref to the input element. */
    ref?: Ref<HTMLInputElement>
    children?: never
  }

/**
 * A field for choosing one or several files, with a drop zone, a preview of
 * what is selected and a status region that names it. A file of a type that
 * `accept` does not name is refused. The browser holds the files: read them
 * from the input, its `onChange` event or the form.
 */
export function FileInput(props: FileInputProps) {
  const generatedId = useId()
  const { label, hint, id, error, ref, ...rest } = props

  return (
    <FileInputField
      attributes={stripGenerated(rest, GENERATED)}
      // An empty id would leave the label pointing at nothing.
      id={id || generatedId}
      label={label}
      hint={hint}
      error={error}
      ref={ref}
    />
  )
}
