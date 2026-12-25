import { Header } from '@pathableai/react'

;<Header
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
    {
      key: 'assessments',
      label: 'Assessments',
      links: [
        { href: '/assessments/intake', label: 'Intake assessment' },
        { href: '/assessments/mobility', label: 'Mobility review' },
        { href: '/assessments/care-plan', label: 'Care plan review' },
      ],
    },
    { href: '/help', label: 'Help' },
  ]}
  search={{ label: 'Search participants', name: 'search' }}
/>
