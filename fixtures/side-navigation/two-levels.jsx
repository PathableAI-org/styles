import { SideNavigation } from '@pathableai/react'

;<SideNavigation
  aria-label="Learning pathways"
  items={[
    { href: '/pathways', label: 'All pathways' },
    {
      href: '/pathways/healthcare',
      label: 'Healthcare support',
      items: [
        {
          href: '/pathways/healthcare/certified-nursing-assistant',
          label: 'Certified nursing assistant',
        },
        {
          href: '/pathways/healthcare/medical-billing',
          label: 'Medical billing and coding',
        },
        {
          href: '/pathways/healthcare/patient-care-technician',
          label: 'Patient care technician',
          current: true,
        },
      ],
    },
    { href: '/pathways/logistics', label: 'Logistics and warehousing' },
  ]}
/>
