import { Header } from '@pathableai/react'

;<Header
  defaultMenuOpen
  defaultOpenSubmenu="care"
  logo={{ href: '/', name: 'PathAble Care' }}
  navLabel="Primary navigation"
  items={[
    {
      key: 'care',
      label: 'Care team',
      columns: [
        [
          { href: '/care-team/roster', label: 'Care team roster' },
          { href: '/care-team/messages', label: 'Team messages' },
          { href: '/care-team/handoffs', label: 'Shift handoffs' },
        ],
        [
          { href: '/assessments/intake', label: 'Intake assessment' },
          { href: '/assessments/mobility', label: 'Mobility review' },
          { href: '/assessments/care-plan', label: 'Care plan review' },
        ],
        [
          { href: '/schedule/appointments', label: 'Appointments' },
          { href: '/schedule/visits', label: 'Home visits' },
          { href: '/schedule/transport', label: 'Transport requests' },
        ],
      ],
    },
    { href: '/assessments', label: 'Assessments' },
    { href: '/help', label: 'Help' },
  ]}
  search={{ label: 'Search participants', name: 'search' }}
/>
