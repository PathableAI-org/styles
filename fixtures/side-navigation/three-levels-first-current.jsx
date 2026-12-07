import { SideNavigation } from '@pathableai/react'

;<SideNavigation
  aria-label="Help centre"
  items={[
    { href: '/help', label: 'Help centre home', current: true },
    {
      href: '/help/applications',
      label: 'Applications',
      items: [
        {
          href: '/help/applications/start',
          label: 'Starting an application',
        },
        {
          href: '/help/applications/documents',
          label: 'Supporting documents',
          items: [
            {
              href: '/help/applications/documents/upload',
              label: 'Uploading a document',
            },
            {
              href: '/help/applications/documents/accepted-formats',
              label: 'Accepted file formats',
              current: true,
            },
          ],
        },
      ],
    },
    { href: '/help/accessibility', label: 'Accessibility support' },
  ]}
/>
