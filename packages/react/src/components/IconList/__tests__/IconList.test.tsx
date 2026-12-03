import { afterEach, describe, it, expect } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { IconList } from '../IconList'
import type { IconListProps } from '../IconList'

/** Props as a plain JavaScript caller or a spread object could pass them. */
function untyped(props: Record<string, unknown>): IconListProps {
  return props as unknown as IconListProps
}

describe('IconList', () => {
  afterEach(cleanup)

  it('renders a heading only for an item with title text', () => {
    const { queryAllByRole } = render(
      <IconList
        aria-label="Steps"
        headingLevel={3}
        items={[
          { icon: 'help', title: 'Bring documents.', content: 'One' },
          { icon: 'help', title: null, content: 'Two' },
          { icon: 'help', title: false, content: 'Three' },
          { icon: 'help', title: '', content: 'Four' },
          { icon: 'help', content: 'Five' },
        ]}
      />,
    )
    const headings = queryAllByRole('heading')
    expect(headings).toHaveLength(1)
    expect(headings[0].tagName).toBe('H3')
    expect(headings[0].textContent).toBe('Bring documents.')
  })

  it('never carries passed dangerouslySetInnerHTML', () => {
    const { getByRole } = render(
      <IconList
        {...untyped({
          'aria-label': 'Steps',
          items: [{ icon: 'help', content: 'One' }],
          dangerouslySetInnerHTML: { __html: '<b>Injected</b>' },
        })}
      />,
    )
    const list = getByRole('list')
    expect(list.textContent).toBe('One')
    expect(list.querySelector('b')).toBeNull()
  })
})
