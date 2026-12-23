import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// Source checks for the internal form-field parts. They read source text, so
// they can never kill a mutant; they live here, outside the parts' mutation
// unit (docs/testing/mutation-testing.md).
const here = resolve(__dirname, '../internal/form-field/__tests__')
const fieldDir = resolve(here, '..')

describe('form-field sources', () => {
  const parts = [
    'form-group.tsx',
    'label.tsx',
    'hint.tsx',
    'error-message.tsx',
    'fieldset.tsx',
    'legend.tsx',
    'required-marker.tsx',
  ]

  it.each([...parts, 'field-description.ts'])('%s imports no CSS', (file) => {
    expect(readFileSync(resolve(fieldDir, file), 'utf8')).not.toMatch(/\.css/)
  })

  it.each([...parts, 'field-description.ts'])(
    '%s is stateless and server-safe',
    (file) => {
      const source = readFileSync(resolve(fieldDir, file), 'utf8')
      expect(source).not.toMatch(/use client/)
      expect(source).not.toMatch(
        /useContext|createContext|useState|useReducer|useEffect|useLayoutEffect|useRef|\buse\(|\bon[A-Z]\w*\s*[=:]/,
      )
    },
  )

  it('is not exported from the package entry', () => {
    const entry = readFileSync(resolve(here, '../../../index.ts'), 'utf8')
    expect(entry).not.toMatch(/internal\/form-field/)
    for (const name of [
      'FormFieldGroup',
      'FormFieldLabel',
      'FormFieldHint',
      'FormFieldErrorMessage',
      'FormFieldFieldset',
      'FormFieldLegend',
      'FormFieldRequiredMarker',
      'fieldDescription',
    ]) {
      expect(entry).not.toContain(name)
    }
  })
})
