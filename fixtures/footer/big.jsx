import { Button, Footer, Form, TextInput } from '@pathableai/react'

;<Footer
  size="big"
  navLabel="Footer navigation"
  logo={{ src: '/assets/img/hero.jpg', alt: '', name: 'PathAble' }}
  contactLinks={[
    { href: 'tel:+18005550142', label: '(800) 555‑0142' },
    {
      href: 'mailto:support@pathable.example',
      label: 'support@pathable.example',
    },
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
  groups={[
    {
      heading: 'Learn',
      links: [
        { href: '/pathways', label: 'Learning pathways' },
        { href: '/courses', label: 'Course catalogue' },
        { href: '/assessment', label: 'Skills assessment' },
      ],
    },
    {
      heading: 'Work',
      links: [
        { href: '/jobs', label: 'Job search' },
        { href: '/employers', label: 'Employer partners' },
        { href: '/interviews', label: 'Interview preparation' },
      ],
    },
    {
      heading: 'Support',
      links: [
        { href: '/help', label: 'Help centre' },
        { href: '/accessibility', label: 'Accessibility support' },
        { href: '/coaching', label: 'Contact a coach' },
      ],
    },
    {
      heading: 'About',
      links: [
        { href: '/about', label: 'Our mission' },
        { href: '/privacy', label: 'Privacy' },
        { href: '/terms', label: 'Terms of use' },
      ],
    },
  ]}
  signUp={{
    heading: 'Get pathway updates',
    form: (
      <>
        <p className="pathable-paragraph">
          One email a month about new pathways. Unsubscribe at any time.
        </p>
        <Form>
          <TextInput
            id="footer-big-email"
            name="email"
            type="email"
            autoComplete="email"
            label="Your email address"
          />
          <Button type="submit">Sign up</Button>
        </Form>
      </>
    ),
  }}
/>
