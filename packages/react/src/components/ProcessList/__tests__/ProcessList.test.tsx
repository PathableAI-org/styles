import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { ProcessList } from '../ProcessList'
import type { ProcessListProps } from '../ProcessList'

/** Props as a plain JavaScript caller or a spread object could pass them. */
function untyped(props: Record<string, unknown>): ProcessListProps {
  return props as unknown as ProcessListProps
}

describe('ProcessList', () => {
  it('never carries passed dangerouslySetInnerHTML', () => {
    const { container } = render(
      <ProcessList
        {...untyped({
          items: [{ heading: 'Complete your intake' }],
          headingLevel: 3,
          dangerouslySetInnerHTML: { __html: '<b>Injected</b>' },
        })}
      />,
    )
    const list = container.querySelector('ol')
    expect(list?.textContent).toBe('Complete your intake')
    expect(list?.querySelector('b')).toBeNull()
  })
})
