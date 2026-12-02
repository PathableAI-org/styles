import { Collection, Link } from '@pathableai/react'

;<Collection
  aria-label="Open days and workshops"
  headingLevel={3}
  items={[
    {
      date: { dateTime: '2026-12-14', month: 'Dec', day: '14' },
      heading: (
        <Link href="/events/telecommunications-open-day">
          Telecommunications open day
        </Link>
      ),
      description:
        'Meet employers offering electrotechnology and telecommunications training. Bring photo identification.',
      meta: [
        {
          label: 'Topics',
          items: [{ content: 'Apprenticeships', tag: true }],
        },
      ],
    },
    {
      thumbnail: {
        src: '/assets/img/hero.jpg',
        alt: 'A trainer showing a group how to write a résumé',
      },
      heading: (
        <Link href="/workshops/job-readiness">Job readiness workshop</Link>
      ),
      description:
        'Résumés, interview practice and workplace expectations in one two-hour session.',
      meta: [
        {
          label: 'Topics',
          items: [
            { content: 'Employment', tag: true },
            { content: 'Apprenticeships', tag: true },
          ],
        },
      ],
    },
  ]}
/>
