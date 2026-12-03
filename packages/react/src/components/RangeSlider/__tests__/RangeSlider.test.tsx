import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { RangeSlider } from '../RangeSlider'
import type { RangeSliderProps } from '../RangeSlider'

/** Props as a plain JavaScript caller or a spread object could pass them. */
function untyped(props: Record<string, unknown>): RangeSliderProps {
  return props as unknown as RangeSliderProps
}

const owned = {
  type: 'text',
  'aria-describedby': 'mine',
  'aria-invalid': 'true',
  dangerouslySetInnerHTML: { __html: 'Injected' },
}

describe('RangeSlider', () => {
  afterEach(cleanup)

  it('renders a bare field with no group', () => {
    const { container, getByRole } = render(
      <RangeSlider label="Hours" name="hours" min={0} max={40} step={1} />,
    )
    const slider = getByRole('slider', { name: 'Hours' })
    expect(slider.getAttribute('type')).toBe('range')
    expect(slider.className).toBe('pathable-range')
    expect(slider.getAttribute('name')).toBe('hours')
    expect(slider.getAttribute('max')).toBe('40')
    expect(container.querySelector('.pathable-form-group')).toBeNull()
    expect(container.querySelector('label')?.getAttribute('for')).toBe(
      slider.id,
    )
    expect(slider.id).not.toBe('')
  })

  it('generates an id when the given one is empty', () => {
    const { getByRole } = render(<RangeSlider label="Hours" id="" />)
    expect(getByRole('slider').id).not.toBe('')
  })

  it('wraps a hinted field in a form group and describes it', () => {
    const { container, getByRole } = render(
      <RangeSlider label="Hours" id="hours" hint="Change it later." />,
    )
    expect(container.querySelector('.pathable-form-group')).not.toBeNull()
    const slider = getByRole('slider', { name: 'Hours' })
    expect(slider.getAttribute('aria-describedby')).toBe('hours-hint')
    expect(container.querySelector('#hours-hint')?.textContent).toBe(
      'Change it later.',
    )
    expect(slider.hasAttribute('aria-invalid')).toBe(false)
  })

  it('merges className last and forwards native attributes and ref', () => {
    const ref = createRef<HTMLInputElement>()
    const { getByRole } = render(
      <RangeSlider
        label="Hours"
        className="mine"
        disabled
        aria-valuetext="10 hours"
        defaultValue={10}
        ref={ref}
      />,
    )
    const slider = getByRole('slider')
    expect(slider.className).toBe('pathable-range mine')
    expect(slider.hasAttribute('disabled')).toBe(true)
    expect(slider.getAttribute('aria-valuetext')).toBe('10 hours')
    expect((slider as HTMLInputElement).value).toBe('10')
    expect(ref.current).toBe(slider)
  })

  it('keeps aria-disabled on the input', () => {
    const { getByRole } = render(<RangeSlider label="Hours" aria-disabled />)
    expect(getByRole('slider').getAttribute('aria-disabled')).toBe('true')
  })

  it('drops the attributes it owns when passed anyway', () => {
    const { container, getByRole } = render(
      <RangeSlider {...untyped({ label: 'Hours', ...owned })} />,
    )
    const slider = getByRole('slider')
    expect(slider.getAttribute('type')).toBe('range')
    expect(slider.hasAttribute('aria-describedby')).toBe(false)
    expect(slider.hasAttribute('aria-invalid')).toBe(false)
    expect(container.textContent).not.toContain('Injected')
  })

  it('drops children', () => {
    const { getByRole } = render(
      <RangeSlider {...untyped({ label: 'Hours', children: 'x' })} />,
    )
    expect(getByRole('slider').childNodes).toHaveLength(0)
  })
})
