'use client'

// The combo box's classes are internal to `@pathableai/styles`: they are in no
// CSS module or bundle, so the component imports their stylesheet itself.
import '@pathableai/styles/dist/internal/combo-box.css'
import {
  FilteredListField,
  type FilteredListFieldProps,
} from '../../internal/filtered-list-field/filtered-list-field.js'

/** What the server-safe `ComboBox` passes to its client part. */
export type ComboBoxControlProps = FilteredListFieldProps & {
  options: readonly string[]
}

/** The options whose text holds `query`, in any case. */
function containing(
  options: readonly string[],
  query: string,
): readonly string[] {
  const wanted = query.toLowerCase()
  return options.filter((option) => option.toLowerCase().includes(wanted))
}

/** Internal client part of `ComboBox`, never exported from the package. */
export function ComboBoxControl(props: ComboBoxControlProps) {
  return (
    <FilteredListField
      {...props}
      component="ComboBox"
      block="pathable-combo-box"
      filter={containing}
      optionKey={(option) => String(props.options.indexOf(option))}
    />
  )
}
