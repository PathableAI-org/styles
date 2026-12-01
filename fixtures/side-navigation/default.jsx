import { SideNavigation } from '@pathableai/react'

;<SideNavigation
  aria-label="Account settings"
  items={[
    { href: '/account/profile', label: 'Profile' },
    { href: '/account/notifications', label: 'Notifications', current: true },
    { href: '/account/accessibility', label: 'Accessibility preferences' },
    { href: '/account/privacy', label: 'Privacy' },
  ]}
/>
