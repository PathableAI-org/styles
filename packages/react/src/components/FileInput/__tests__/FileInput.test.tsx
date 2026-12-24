import { act, createRef } from 'react'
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

/** The markup as a tree of elements, attributes and text, without layout whitespace. */
function shape(node: Element): unknown {
  return {
    tag: node.tagName,
    attributes: Object.fromEntries(
      [...node.attributes]
        .map(({ name, value }) => [name, value] as const)
        .sort(([a], [b]) => a.localeCompare(b)),
    ),
    children: [...node.childNodes].flatMap((child) => {
      if (child instanceof Element) return [shape(child)]
      const text = child.textContent?.replace(/\s+/g, ' ').trim()
      return child.nodeType === Node.TEXT_NODE && text ? [text] : []
    }),
  }
}

function parse(html: string) {
  const container = document.createElement('div')
  container.innerHTML = html
  return [...container.children].map(shape)
}

const element = (
  <FileInput
    id="file-input-default"
    label="Proof of income"
    hint="Upload a recent pay stub or benefit letter."
    name="proofOfIncome"
  />
)

describe('FileInput before hydration', () => {
  it('has the markup of the default fixture', () => {
    // fixtures/file-input/default.html, with the IDs derived from the field's.
    const expected = `
      <label class="pathable-label" id="file-input-default-label" for="file-input-default">Proof of income</label>
      <span class="pathable-hint" id="file-input-default-hint">Upload a recent pay stub or benefit letter.</span>
      <div class="pathable-file-input">
        <div class="pathable-sr-only" role="status" aria-labelledby="file-input-default-label">No file selected.</div>
        <div class="pathable-file-input__target">
          <div class="pathable-file-input__box"></div>
          <div class="pathable-file-input__instructions" aria-hidden="true">
            <span class="pathable-file-input__drag-text">Drag file here or</span>
            <span class="pathable-file-input__choose">choose from folder</span>
          </div>
          <input class="pathable-file-input__input" id="file-input-default" type="file" name="proofOfIncome" aria-describedby="file-input-default-hint" />
        </div>
      </div>`
    expect(parse(renderToString(element))).toEqual(parse(expected))
  })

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
    const names = ['a.pdf', 'b.DOCX', 'c.xlsx', 'd.mp4', 'e.jpg']
    choose(field(), ...names.map((name) => file(name)))
    expect(status().textContent).toBe(
      `You have selected 5 files: ${names.join(', ')}`,
    )
    expect(
      [...container.querySelectorAll('img')].map((image) =>
        image.className.replace(/.*--/, ''),
      ),
    ).toEqual(['pdf', 'word', 'excel', 'video', 'generic'])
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
      setFiles(field(), [])
      act(() => (container.querySelector('form') as HTMLFormElement).reset())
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
    expect(document.getElementById('id-message')?.textContent).toBe(
      'Error: This is not a valid file type.',
    )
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

  it('has no status when disabled', () => {
    render(<FileInput label="Proof of income" disabled />)
    expect(field().disabled).toBe(true)
    expect(screen.queryByRole('status')).toBeNull()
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
