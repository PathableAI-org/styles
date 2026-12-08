import { SideNavigation } from '@pathableai/react'

;<SideNavigation
  aria-label="Account settings"
  items={[
    { href: '/account/profile', label: 'Profile', current: true },
    { href: '/account/notifications', label: 'Notifications' },
    { href: '/account/accessibility', label: 'Accessibility preferences' },
    { href: '/account/privacy', label: 'Privacy' },
  ]}
/>
