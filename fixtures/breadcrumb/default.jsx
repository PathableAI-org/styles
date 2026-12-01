import { Breadcrumb } from '@pathableai/react'

;<Breadcrumb
  aria-label="Breadcrumb"
  links={[
    { href: '/', label: 'Home' },
    { href: '/participants', label: 'Participants' },
    { href: '/participants/maria-gonzalez', label: 'Maria Gonzalez' },
  ]}
  current="Employment plan"
/>
