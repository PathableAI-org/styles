/**
 * The built modules of `@pathableai/react`, relative to its package root, that
 * may hold client code: the accordion's state owner and its two internal
 * parts, and the toggle part of `Button`. The exceptions to the server-safe
 * rule (components/pages/accordion.md, components/pages/button.md). The server-safe check holds the built
 * package to this list, and the guidance check holds the packed tarball to it.
 */
export const ALLOWED_CLIENT_MODULES = [
  'dist/components/Accordion/Accordion.js',
  'dist/components/Accordion/AccordionButton.js',
  'dist/components/Accordion/AccordionPanel.js',
  'dist/components/Button/ButtonToggle.js',
]
