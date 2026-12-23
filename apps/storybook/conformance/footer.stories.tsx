// The big Footer's conformance stories: what the behaviour harness's
// `react-footer` and `react-footer-controlled` targets load
// (packages/behaviour-harness/README.md). They are hidden from the docs and
// the sidebar.
//
// Footer's generated stories render the HTML fixtures, so these mount a real
// `@pathableai/react` Footer, and `packages/react/src` holds no test-only
// branch. The props repeat the JSX of `fixtures/footer/big.jsx`, except that
// every link targets a fragment of the story page, as the harness's own
// self-test pages do: following a link away from the page is not the Footer's
// behaviour, and a walk that pressed Enter on one would otherwise leave the
// story and lose focus. The markup contract reads no `href` values.

import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { Button, Footer, Form, TextInput } from '@pathableai/react'

// One React root per story: mounting a story again unmounts its previous root.
const roots = new Map<string, Root>()

// Mounts the element with React and returns the element Storybook shows.
const mount = (key: string, element: React.ReactElement) => {
  roots.get(key)?.unmount()
  const container = document.createElement('div')
  const root = createRoot(container)
  roots.set(key, root)
  flushSync(() => root.render(element))
  return container
}

const bigGroups = [
  {
    heading: 'Learn',
    links: [
      { href: '#pathways', label: 'Learning pathways' },
      { href: '#courses', label: 'Course catalogue' },
      { href: '#assessment', label: 'Skills assessment' },
    ],
  },
  {
    heading: 'Work',
    links: [
      { href: '#jobs', label: 'Job search' },
      { href: '#employers', label: 'Employer partners' },
      { href: '#interviews', label: 'Interview preparation' },
    ],
  },
  {
    heading: 'Support',
    links: [
      { href: '#help', label: 'Help centre' },
      { href: '#accessibility', label: 'Accessibility support' },
      { href: '#coaching', label: 'Contact a coach' },
    ],
  },
  {
    heading: 'About',
    links: [
      { href: '#about', label: 'Our mission' },
      { href: '#privacy', label: 'Privacy' },
      { href: '#terms', label: 'Terms of use' },
    ],
  },
]

type Groups = React.ComponentProps<typeof Footer>['groups']

function BigFooter({ groups }: { groups: NonNullable<Groups> }) {
  return (
    <Footer
      size="big"
      navLabel="Footer navigation"
      logo={{ src: '/assets/img/hero.jpg', alt: '', name: 'PathAble' }}
      contactLinks={[
        { href: '#phone', label: '(800) 555‑0142' },
        {
          href: '#email',
          label: 'support@pathable.example',
        },
      ]}
      socialLinks={[
        {
          href: '#linkedin',
          label: 'LinkedIn',
          icon: 'linkedin',
        },
        {
          href: '#facebook',
          label: 'Facebook',
          icon: 'facebook',
        },
        {
          href: '#youtube',
          label: 'YouTube',
          icon: 'youtube',
        },
        {
          href: '#instagram',
          label: 'Instagram',
          icon: 'instagram',
        },
        {
          href: '#rss',
          label: 'RSS',
          icon: 'rss_feed',
        },
      ]}
      contactHeading="PathAble Support"
      groups={groups}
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
  )
}

// A footer whose parent holds each group's state, through `expanded` and
// `onExpandedChange`.
function Controlled() {
  const [expanded, setExpanded] = useState<boolean[]>(() =>
    bigGroups.map(() => false),
  )
  return (
    <BigFooter
      groups={bigGroups.map((group, index) => ({
        ...group,
        expanded: expanded[index] ?? false,
        onExpandedChange: (next: boolean) =>
          setExpanded((current) =>
            current.map((value, other) => (other === index ? next : value)),
          ),
      }))}
    />
  )
}

export default {
  title: 'Conformance/footer',
  tags: ['!autodocs', '!dev'],
  parameters: { layout: 'fullscreen' },
}

export const Big = {
  name: 'big',
  render: () => mount('big', <BigFooter groups={bigGroups} />),
}

export const ControlledBig = {
  name: 'controlled big',
  render: () => mount('controlled-big', <Controlled />),
}
