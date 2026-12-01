import { Breadcrumb } from '@pathableai/react'

;<Breadcrumb
  aria-label="Breadcrumb"
  overflow="truncate"
  links={[
    { href: '/', label: 'Home' },
    { href: '/benefits', label: 'Benefits and supports' },
    {
      href: '/benefits/childcare',
      label: 'Childcare assistance programs for working parents',
    },
  ]}
  current="Eligibility review for participants enrolled in the summer employment training program"
/>
