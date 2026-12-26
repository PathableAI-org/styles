import { Header } from '@pathableai/react'

;<Header
  variant="extended"
  secondaryLinks={[
    { href: '/account', label: 'My account' },
    { href: '/sign-out', label: 'Sign out' },
  ]}
  logo={{ href: '/', name: 'PathAble Care' }}
  navLabel="Primary navigation"
  items={[
    {
      key: 'care',
      label: 'Care team',
      links: [
        { href: '/care-team/roster', label: 'Care team roster' },
        { href: '/care-team/messages', label: 'Team messages' },
        { href: '/care-team/handoffs', label: 'Shift handoffs' },
      ],
    },
    { href: '/assessments', label: 'Assessments' },
    { href: '/help', label: 'Help' },
  ]}
  search={{ label: 'Search participants', name: 'search' }}
/>
