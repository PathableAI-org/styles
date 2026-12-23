@target:react-file-input
Feature: File input
  The file input's behaviour: choosing one or several files, showing what is
  selected, replacing a selection, refusing a file whose type the field does
  not accept, reaching the field with the keyboard, and the invariants every
  state must keep. What is selected is observed twice: as the files the field
  holds, and as the text of its status, a polite live region that takes the
  field's label as its name. The field keeps its label as its name in every
  state. The file input has no controlled variant: a browser lets no
  application set the files a reader chose, so no prop holds them. The
  examples are the canonical file input fixtures: default (one file, any type),
  multiple (several files, any type) and accepted-types (one file, a PDF or a
  JPG or PNG photo).

  References, cited for behaviour and not for code:
  - U.S. Web Design System, File input:
    https://designsystem.digital.gov/components/file-input/
  - HTML Living Standard, the file upload state of the input element:
    https://html.spec.whatwg.org/multipage/input.html#file-upload-state-(type=file)

  Deviations from the references, each with its reason:
  - The Authoring Practices have no file input pattern; the native input
    element carries the semantics and the keyboard, so none is cited.
  - The field keeps its label as its accessible name. USWDS replaces the name
    with the instruction text, "Change file" or the error message through
    aria-label, which drops the label the reader was given (WCAG 1.3.1 and
    2.5.3). The instructions stay hidden from assistive technology, and the
    status says what is selected.
  - The status says what is selected as soon as the selection changes. USWDS
    waits a second to help a screen reader announce it; what a screen reader
    announces is out of scope, and the delay is timing the steps do not
    observe.
  - A refused file marks the field invalid with aria-invalid and points
    aria-describedby at the message, and the status repeats the message. USWDS
    hides the message from assistive technology and puts it in the aria-label.
  - A preview shows the file's name and an icon for its type, with no image
    thumbnail. USWDS reads each image with FileReader to draw a thumbnail,
    which is asynchronous and puts a data URL in the markup; it adds no
    behaviour the steps can observe. Proposed for the maintainer's decision.
  - Dragging files onto the drop zone is native to the input and is not
    specified: no step drags. The drag highlight is a client-only state with
    its own fixture, so the markup contract still holds it.
  - Whether the instructions offer dragging follows the pointer through a CSS
    media query, not script, so the server and the client render the same
    markup. USWDS rebuilds the text in script when the pointer changes.

  Scenario: Choosing a file shows it as selected
    Given the "default" example
    Then the "Proof of income" field holds no files
    And the "Proof of income" live region says "No file selected."
    When I choose the file "pay-stub-june.pdf" in the "Proof of income" field
    Then the "Proof of income" field holds the file "pay-stub-june.pdf"
    And the "Proof of income" live region says "You have selected the file: pay-stub-june.pdf"

  Scenario: Choosing several files shows them all
    Given the "multiple" example
    Then the "Supporting documents" live region says "No files selected."
    When I choose the files "lease-2026.pdf, utility-bill-november.docx" in the "Supporting documents" field
    Then the "Supporting documents" field holds the files "lease-2026.pdf, utility-bill-november.docx"
    And the "Supporting documents" live region says "You have selected 2 files: lease-2026.pdf, utility-bill-november.docx"

  Scenario: Choosing again replaces the selection
    Given the "default" example
    When I choose the file "pay-stub-may.pdf" in the "Proof of income" field
    And I choose the file "pay-stub-june.pdf" in the "Proof of income" field
    Then the "Proof of income" field holds the file "pay-stub-june.pdf"
    And the "Proof of income" live region says "You have selected the file: pay-stub-june.pdf"

  Scenario: A file of a type the field does not accept is refused
    Given the "accepted-types" example
    Then the "Proof of identity" field is not invalid
    When I choose the file "notes.txt" in the "Proof of identity" field
    Then the "Proof of identity" field holds no files
    And the "Proof of identity" field is invalid
    And the "Proof of identity" live region says "Error: This is not a valid file type."

  Scenario: A file of an accepted type clears the error
    Given the "accepted-types" example
    When I choose the file "notes.txt" in the "Proof of identity" field
    And I choose the file "id-card.jpg" in the "Proof of identity" field
    Then the "Proof of identity" field holds the file "id-card.jpg"
    And the "Proof of identity" field is not invalid
    And the "Proof of identity" live region says "You have selected the file: id-card.jpg"

  Scenario: Tab reaches the field
    Given the "default" example
    When I press Tab
    Then focus is on the "Proof of income" field
    When I choose the file "pay-stub-june.pdf" in the "Proof of income" field
    Then focus is on the "Proof of income" field

  @invariant
  Scenario: The default field's status is polite
    Given the "default" example
    Then the "Proof of income" live region is polite

  @invariant
  Scenario: The multiple field's status is polite
    Given the "multiple" example
    Then the "Supporting documents" live region is polite

  @invariant
  Scenario: The accepted-types field's status is polite
    Given the "accepted-types" example
    Then the "Proof of identity" live region is polite

  @invariant
  Scenario: Focus never leaves the page without a cause
    Then focus is not lost
