import { Footer } from '@pathableai/react'

;<Footer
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
  socialLinks={[
    {
      href: 'https://example.com/pathable/linkedin',
      label: 'LinkedIn',
      icon: 'linkedin',
    },
    {
      href: 'https://example.com/pathable/facebook',
      label: 'Facebook',
      icon: 'facebook',
    },
    {
      href: 'https://example.com/pathable/youtube',
      label: 'YouTube',
      icon: 'youtube',
    },
    {
      href: 'https://example.com/pathable/instagram',
      label: 'Instagram',
      icon: 'instagram',
    },
    {
      href: 'https://example.com/pathable/rss',
      label: 'RSS',
      icon: 'rss_feed',
    },
  ]}
  contactHeading="PathAble Support"
/>
