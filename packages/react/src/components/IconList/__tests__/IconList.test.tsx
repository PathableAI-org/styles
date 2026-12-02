import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { IconList } from '../IconList'

describe('IconList', () => {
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
})
