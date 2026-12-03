import { Footer } from '@pathableai/react'

;<Footer
  size="slim"
  navLabel="Footer navigation"
  logo={{ src: '/assets/img/hero.jpg', alt: '', name: 'PathAble' }}
  contactLinks={[
    { href: 'tel:+18005550142', label: '(800) 555‑0142' },
    {
      href: 'mailto:support@pathable.example',
      label: 'support@pathable.example',
    },
  ]}
  links={[
    { href: '/pathways', label: 'Learning pathways' },
    { href: '/jobs', label: 'Job search' },
    { href: '/accessibility', label: 'Accessibility' },
    { href: '/help', label: 'Help centre' },
  ]}
/>
