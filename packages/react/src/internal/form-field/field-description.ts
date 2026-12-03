import type { ReactNode } from 'react'

export interface FieldDescriptionInput {
  id: string
  hint: ReactNode | undefined
  error: ReactNode | undefined
}

export interface FieldDescription {
  hintId: string | undefined
  errorId: string | undefined
  'aria-describedby': string | undefined
  'aria-invalid': true | undefined
}

export function isPresent(value: ReactNode | undefined): boolean {
  return (
    value !== undefined && value !== null && value !== false && value !== ''
  )
}

// Serves a group too: pass the group's id. Every control in the group takes
// the returned aria-describedby, and only each control in error takes
// aria-invalid.
export function fieldDescription({
  id,
  hint,
  error,
}: FieldDescriptionInput): FieldDescription {
  const hintId = isPresent(hint) ? `${id}-hint` : undefined
  const errorId = isPresent(error) ? `${id}-error` : undefined
  const ids = [hintId, errorId].filter((value) => value !== undefined)
  return {
    hintId,
    errorId,
    'aria-describedby': ids.length > 0 ? ids.join(' ') : undefined,
    'aria-invalid': errorId === undefined ? undefined : true,
  }
}
