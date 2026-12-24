import { act, createRef, useState } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { FileInput, type FileInputProps } from '../FileInput'

afterEach(cleanup)

const field = () =>
  screen.getByLabelText('Proof of income', {
    selector: 'input',
  }) as HTMLInputElement
const status = () => screen.getByRole('status', { name: 'Proof of income' })

const file = (name: string, type = '') => new File(['x'], name, { type })

/** Makes `files` the input's files, as a file picker does; emptying `value` clears them. */
function setFiles(input: HTMLInputElement, files: File[]) {
  let held = files
  Object.defineProperty(input, 'files', {
    configurable: true,
    get: () => held,
  })
  Object.defineProperty(input, 'value', {
    configurable: true,
    get: () => (held.length > 0 ? `C:\\fakepath\\${held[0]?.name ?? ''}` : ''),
    set: (value: string) => {
      if (value === '') held = []
    },
  })
}

function choose(input: HTMLInputElement, ...files: File[]) {
  setFiles(input, files)
  fireEvent.change(input)
}

const previews = (container: HTMLElement) =>
  [...container.querySelectorAll('.pathable-file-input__preview')].map(
    (preview) => preview.textContent,
  )

const element = (
  <FileInput
    id="file-input-default"
    label="Proof of income"
    hint="Upload a recent pay stub or benefit letter."
    name="proofOfIncome"
  />
)

describe('FileInput before hydration', () => {
  it('shows files chosen before the page hydrated', async () => {
    const container = document.createElement('div')
    container.innerHTML = renderToString(element)
    document.body.append(container)
    setFiles(container.querySelector('input') as HTMLInputElement, [
      file('pay-stub-june.pdf'),
    ])
    let root: Root | undefined
    try {
      root = await act(() => hydrateRoot(container, element))
      expect(status().textContent).toBe(
        'You have selected the file: pay-stub-june.pdf',
      )
    } finally {
      act(() => root?.unmount())
      container.remove()
    }
  })
})

describe('FileInput selection', () => {
  it('previews the chosen file and names it in the status', () => {
    const { container } = render(<FileInput label="Proof of income" />)
    expect(status().textContent).toBe('No file selected.')
    choose(field(), file('pay-stub-june.pdf'))
    expect(status().textContent).toBe(
      'You have selected the file: pay-stub-june.pdf',
    )
    expect(previews(container)).toEqual(['pay-stub-june.pdf'])
    expect(
      container.querySelector('.pathable-file-input__preview-heading')
        ?.textContent,
    ).toBe('Selected file Change file')
    expect(
      container
        .querySelector('.pathable-file-input__instructions')
        ?.hasAttribute('hidden'),
    ).toBe(true)
  })

  it('names several files and gives each the icon of its type', () => {
    const { container } = render(<FileInput label="Proof of income" multiple />)
    expect(status().textContent).toBe('No files selected.')
    const names = ['a.pdf', 'b.DOCX', 'c.pages', 'd.xlsx', 'e.mp4']
    choose(field(), ...names.map((name) => file(name)))
    expect(status().textContent).toBe(
      `You have selected 5 files: ${names.join(', ')}`,
    )
    expect(
      [...container.querySelectorAll('img')].map((image) =>
        image.className.replace(/.*--/, ''),
      ),
    ).toEqual(['pdf', 'word', 'word', 'generic', 'generic'])
    expect(
      container.querySelector('.pathable-file-input__preview-heading')
        ?.textContent,
    ).toBe('5 files selected Change files')
  })

  it('replaces the selection, and clears it when the choice is empty', () => {
    const { container } = render(<FileInput label="Proof of income" />)
    choose(field(), file('may.pdf'))
    choose(field(), file('june.pdf'))
    expect(previews(container)).toEqual(['june.pdf'])
    choose(field())
    expect(status().textContent).toBe('No file selected.')
    expect(previews(container)).toEqual([])
    expect(
      container.querySelector('.pathable-file-input__preview-heading'),
    ).toBeNull()
  })

  it('follows a form reset', () => {
    vi.useFakeTimers()
    try {
      const { container } = render(
        <form>
          <FileInput label="Proof of income" accept=".pdf" />
        </form>,
      )
      choose(field(), file('june.pdf'))
      act(() => (container.querySelector('form') as HTMLFormElement).reset())
      // The browser empties the field only after the reset event.
      setFiles(field(), [])
      act(() => vi.runAllTimers())
      expect(status().textContent).toBe('No file selected.')
    } finally {
      vi.useRealTimers()
    }
  })

  it('calls onChange with what the field then holds', () => {
    const held: number[] = []
    render(
      <FileInput
        label="Proof of income"
        accept=".pdf"
        onChange={(event) => held.push(event.target.files?.length ?? -1)}
      />,
    )
    choose(field(), file('june.pdf'))
    choose(field(), file('notes.txt'))
    expect(held).toEqual([1, 0])
  })
})

describe('FileInput refusal', () => {
  it('refuses a type that accept does not name, until an accepted choice', () => {
    const { container } = render(
      <FileInput
        id="id"
        label="Proof of income"
        hint="A PDF or a photo."
        accept=".pdf,.jpg,.png"
      />,
    )
    choose(field(), file('june.pdf'))
    choose(field(), file('photo.jpg'), file('notes.txt'))
    expect(field().files).toHaveLength(0)
    expect(field().getAttribute('aria-invalid')).toBe('true')
    expect(field().getAttribute('aria-describedby')).toBe('id-message id-hint')
    const message = document.getElementById('id-message')
    expect(message?.textContent).toBe('Error: This is not a valid file type.')
    expect(message?.className).toBe(
      'pathable-file-input__accepted-files-message',
    )
    expect(message?.closest('[hidden], [aria-hidden]')).toBeNull()
    expect(status().textContent).toBe('Error: This is not a valid file type.')
    expect(previews(container)).toEqual([])

    choose(field(), file('ID-CARD.JPG'))
    expect(field().hasAttribute('aria-invalid')).toBe(false)
    expect(field().getAttribute('aria-describedby')).toBe('id-hint')
    expect(document.getElementById('id-message')).toBeNull()
    expect(previews(container)).toEqual(['ID-CARD.JPG'])
  })

  it.each([
    ['image/*', 'a.heic', 'image/heic', true],
    ['image/*', 'a.pdf', 'application/pdf', false],
    ['application/pdf', 'a', 'application/pdf', true],
    ['application/pdf', 'a.pdf.txt', 'text/plain', false],
    [' .pdf , .png', 'a.png', '', true],
    ['.pdf', 'a.pdf.exe', '', false],
  ])('with accept "%s", judges %s (%s)', (accept, name, type, accepted) => {
    render(<FileInput label="Proof of income" accept={accept} />)
    choose(field(), file(name, type))
    expect(field().hasAttribute('aria-invalid')).toBe(!accepted)
  })
})

describe('FileInput application states', () => {
  it('shows the application error in the error form group', () => {
    const { container } = render(
      <FileInput id="id" label="Proof of income" error="Upload a pay stub." />,
    )
    expect(container.firstElementChild?.className).toBe(
      'pathable-form-group pathable-form-group--error',
    )
    expect(field().getAttribute('aria-invalid')).toBe('true')
    expect(field().getAttribute('aria-describedby')).toBe('id-error')
  })

  it('has no status, label ID or drag highlight when disabled', () => {
    const { container } = render(<FileInput label="Proof of income" disabled />)
    expect(field().disabled).toBe(true)
    expect(screen.queryByRole('status')).toBeNull()
    expect(container.querySelector('label')?.hasAttribute('id')).toBe(false)
    fireEvent.dragEnter(field())
    fireEvent.dragOver(field())
    expect(
      container.querySelector('.pathable-file-input__target--drag'),
    ).toBeNull()
  })

  it('highlights the drop zone while files are dragged over it', () => {
    const { container } = render(<FileInput label="Proof of income" />)
    const target = container.querySelector(
      '.pathable-file-input__target',
    ) as HTMLElement
    const dragging = () =>
      target.classList.contains('pathable-file-input__target--drag')
    fireEvent.dragEnter(field())
    expect(dragging()).toBe(true)
    fireEvent.dragLeave(field())
    expect(dragging()).toBe(false)
    fireEvent.dragOver(field())
    fireEvent.drop(field())
    expect(dragging()).toBe(false)
  })
})

describe('FileInput when the error changes', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  /** Gives every input, the new ones too, settable `files` as a browser does. */
  function holdFiles() {
    const held = new WeakMap<HTMLInputElement, ArrayLike<File>>()
    const prototype = HTMLInputElement.prototype
    vi.spyOn(prototype, 'files', 'get').mockImplementation(function (
      this: HTMLInputElement,
    ) {
      return (held.get(this) ?? []) as FileList
    })
    vi.spyOn(prototype, 'files', 'set').mockImplementation(function (
      this: HTMLInputElement,
      files: FileList | null,
    ) {
      held.set(this, files ?? [])
    })
    vi.spyOn(prototype, 'value', 'set').mockImplementation(function (
      this: HTMLInputElement,
      value: string,
    ) {
      if (value === '') held.delete(this)
    })
    return (input: HTMLInputElement, ...files: File[]) => {
      input.files = files as unknown as FileList
      fireEvent.change(input)
    }
  }

  function expectKept(ref: { current: HTMLInputElement | null }) {
    expect(ref.current).toBe(field())
    expect(ref.current?.isConnected).toBe(true)
    expect([...(field().files ?? [])].map(({ name }) => name)).toEqual([
      'june.pdf',
    ])
    expect(status().textContent).toBe('You have selected the file: june.pdf')
  }

  it('keeps the file, ref and focus when onChange clears the error', async () => {
    const pick = holdFiles()
    const ref = createRef<HTMLInputElement>()
    function Field() {
      const [error, setError] = useState('Upload a pay stub.')
      return (
        <FileInput
          ref={ref}
          label="Proof of income"
          error={error}
          onChange={() => setError('')}
        />
      )
    }
    render(<Field />)
    const before = field()
    act(() => before.focus())
    pick(before, file('june.pdf'))
    expect(field()).not.toBe(before)
    // The new status region takes its text on the next task.
    await act(() => new Promise((done) => setTimeout(done)))
    expectKept(ref)
    expect(document.activeElement).toBe(field())
  })

  it('gives the new status region its text after inserting it empty', () => {
    vi.useFakeTimers()
    try {
      const pick = holdFiles()
      function Field() {
        const [error, setError] = useState('Upload a pay stub.')
        return (
          <FileInput
            label="Proof of income"
            error={error}
            onChange={() => setError('')}
          />
        )
      }
      render(<Field />)
      const before = status()
      expect(before.textContent).toBe('No file selected.')
      pick(field(), file('june.pdf'))
      const region = status()
      expect(region).not.toBe(before)
      expect(region.textContent).toBe('')
      act(() => vi.runAllTimers())
      expect(status()).toBe(region)
      expect(region.textContent).toBe('You have selected the file: june.pdf')
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps the files when a prevented reset changes the error', () => {
    vi.useFakeTimers()
    try {
      const pick = holdFiles()
      function Form() {
        const [error, setError] = useState('')
        return (
          <form
            onReset={(event) => {
              event.preventDefault()
              setError('Too old.')
            }}
          >
            <FileInput label="Proof of income" error={error} />
          </form>
        )
      }
      const { container } = render(<Form />)
      const before = field()
      pick(before, file('june.pdf'))
      act(() => (container.querySelector('form') as HTMLFormElement).reset())
      expect(field()).not.toBe(before)
      act(() => vi.runAllTimers())
      expect([...(field().files ?? [])].map(({ name }) => name)).toEqual([
        'june.pdf',
      ])
      expect(status().textContent).toBe('You have selected the file: june.pdf')
    } finally {
      vi.useRealTimers()
    }
  })

  it('does not take focus back after the field has blurred', () => {
    const { rerender } = render(<FileInput label="Proof of income" />)
    const before = field()
    act(() => before.focus())
    act(() => before.blur())
    expect(document.activeElement).toBe(document.body)
    rerender(<FileInput label="Proof of income" error="Upload a pay stub." />)
    expect(field()).not.toBe(before)
    expect(document.activeElement).toBe(document.body)
  })

  it('keeps the file and ref when an error is set, and follows a reset', () => {
    vi.useFakeTimers()
    try {
      const pick = holdFiles()
      const ref = createRef<HTMLInputElement>()
      const form = (error?: string) => (
        <form>
          <FileInput ref={ref} label="Proof of income" error={error} />
        </form>
      )
      const { container, rerender } = render(form())
      pick(field(), file('june.pdf'))
      rerender(form('Too old.'))
      act(() => vi.runAllTimers())
      expectKept(ref)
      act(() => (container.querySelector('form') as HTMLFormElement).reset())
      field().value = ''
      act(() => vi.runAllTimers())
      expect(status().textContent).toBe('No file selected.')
    } finally {
      vi.useRealTimers()
    }
  })

  it('stays empty when the error changes during a reset', () => {
    vi.useFakeTimers()
    try {
      const pick = holdFiles()
      const form = (error?: string) => (
        <form>
          <FileInput label="Proof of income" error={error} />
        </form>
      )
      const { container, rerender } = render(form('Too old.'))
      pick(field(), file('june.pdf'))
      act(() => (container.querySelector('form') as HTMLFormElement).reset())
      rerender(form())
      act(() => vi.runAllTimers())
      expect(field().files).toHaveLength(0)
      expect(status().textContent).toBe('No file selected.')
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('FileInput attributes', () => {
  it('passes the ref, className and native attributes to the input', () => {
    const ref = createRef<HTMLInputElement>()
    render(
      <FileInput
        ref={ref}
        label="Proof of income"
        className="margin-top-0"
        required
      />,
    )
    expect(ref.current).toBe(field())
    expect(field().className).toBe('pathable-file-input__input margin-top-0')
    expect(field().required).toBe(true)
  })

  it('drops generated attributes passed despite the types', () => {
    const generated = {
      'aria-invalid': true,
      'aria-describedby': 'other',
      'aria-label': 'other',
      'aria-labelledby': 'other',
      hidden: true,
      role: 'button',
      type: 'text',
      value: 'other',
      defaultValue: 'other',
    } as unknown as FileInputProps
    render(<FileInput {...generated} label="Proof of income" />)
    for (const attribute of [
      'aria-invalid',
      'aria-describedby',
      'aria-label',
      'aria-labelledby',
      'hidden',
      'role',
      'value',
    ]) {
      expect(field().hasAttribute(attribute)).toBe(false)
    }
    expect(field().type).toBe('file')
  })
})
