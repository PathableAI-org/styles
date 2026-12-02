import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Prose } from '../Prose'

describe('Prose', () => {
  it('renders a div by default', () => {
    expect(renderToStaticMarkup(<Prose>Text</Prose>)).toBe(
      '<div class="pathable-prose">Text</div>',
    )
  })

  it('renders the chosen element and merges className last', () => {
    expect(
      renderToStaticMarkup(
        <Prose as="article" className="padding-2" id="guide" />,
      ),
    ).toBe('<article id="guide" class="pathable-prose padding-2"></article>')
  })
})
