import { Collection, Icon, Link } from '@pathableai/react'

;<Collection
  aria-label="Updates"
  density="condensed"
  headingLevel={3}
  items={[
    {
      heading: (
        <Link href="/updates/new-intake-form">
          A shorter intake form for new participants
        </Link>
      ),
      meta: [
        { label: 'More information', items: [{ content: 'Programme news' }] },
      ],
    },
    {
      heading: (
        <Link href="/updates/office-hours">
          Winter office hours for case workers
        </Link>
      ),
      meta: [
        { label: 'More information', items: [{ content: 'Staff notice' }] },
      ],
    },
    {
      heading: (
        <Link
          destination="external"
          rel="noreferrer"
          href="https://www.careeronestop.org/"
        >
          Find a local American Job Center
        </Link>
      ),
      meta: [
        {
          label: 'More information',
          items: [
            {
              content: (
                <>
                  <Icon name="public" />
                  CareerOneStop
                </>
              ),
            },
          ],
        },
      ],
    },
  ]}
/>
