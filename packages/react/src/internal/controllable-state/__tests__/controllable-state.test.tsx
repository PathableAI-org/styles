import { describe, it, expect, vi, afterEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useControllableState } from '../controllable-state'

type Options = Parameters<typeof useControllableState<string>>[0]
const base: Options = {
  component: 'Thing',
  prop: 'value',
  value: undefined,
  defaultValue: 'a',
}

afterEach(() => vi.restoreAllMocks())

describe('useControllableState', () => {
  it('holds the default and updates it when uncontrolled', () => {
    const { result } = renderHook(() => useControllableState(base))
    expect(result.current[0]).toBe('a')
    act(() => result.current[1]('b'))
    expect(result.current[0]).toBe('b')
  })

  it('follows the controlled value and does not change by itself', () => {
    const { result, rerender } = renderHook(
      (props: Options) => useControllableState(props),
      { initialProps: { ...base, value: 'x' } as Options },
    )
    expect(result.current[0]).toBe('x')
    act(() => result.current[1]('y'))
    expect(result.current[0]).toBe('x')
    rerender({ ...base, value: 'z' })
    expect(result.current[0]).toBe('z')
  })

  it('calls onChange with each new value in either mode', () => {
    const onChange = vi.fn()
    const uncontrolled = renderHook(() =>
      useControllableState({ ...base, onChange }),
    )
    act(() => uncontrolled.result.current[1]('b'))
    const controlled = renderHook(() =>
      useControllableState({ ...base, value: 'x', onChange }),
    )
    act(() => controlled.result.current[1]('c'))
    expect(onChange.mock.calls).toEqual([['b'], ['c']])
  })

  it('keeps its first mode and logs once when the mode switches', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { result, rerender } = renderHook(
      (props: Options) => useControllableState(props),
      { initialProps: base },
    )
    rerender({ ...base, value: 'x' })
    rerender(base)
    rerender({ ...base, value: 'y' })
    expect(result.current[0]).toBe('a')
    expect(error).toHaveBeenCalledTimes(1)
    expect(error).toHaveBeenCalledWith(
      'Thing: switched from uncontrolled to controlled after mount. It keeps its first mode; pass `value` on every render or on none.',
    )
  })

  it('calls the latest onChange after it changes between renders', () => {
    const first = vi.fn()
    const second = vi.fn()
    const { result, rerender } = renderHook(
      (props: Options) => useControllableState(props),
      { initialProps: { ...base, onChange: first } },
    )
    rerender({ ...base, onChange: second })
    act(() => result.current[1]('b'))
    expect(second).toHaveBeenCalledWith('b')
    expect(first).not.toHaveBeenCalled()
  })

  it('logs the controlled to uncontrolled switch', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { rerender } = renderHook(
      (props: Options) => useControllableState(props),
      { initialProps: { ...base, value: 'x' } as Options },
    )
    rerender(base)
    expect(error).toHaveBeenCalledWith(
      'Thing: switched from controlled to uncontrolled after mount. It keeps its first mode; pass `value` on every render or on none.',
    )
  })

  it('does not log when the mode stays the same', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { rerender } = renderHook(
      (props: Options) => useControllableState(props),
      { initialProps: base },
    )
    rerender(base)
    expect(error).not.toHaveBeenCalled()
  })
})
