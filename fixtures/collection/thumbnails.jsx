import { Collection, Link } from '@pathableai/react'

;<Collection
  aria-label="Upcoming workshops"
  headingLevel={3}
  items={[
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
          label: 'More information',
          items: [
            { content: 'Tuesdays, 10:00 am' },
            { content: 'Main Street office' },
          ],
        },
      ],
    },
    {
      thumbnail: {
        src: '/assets/img/hero.jpg',
        alt: 'A trainer helping a participant use a video call',
      },
      heading: (
        <Link href="/workshops/digital-skills">Digital skills class</Link>
      ),
      description:
        'Email, video calls and online forms with a trainer on hand.',
      meta: [
        {
          label: 'More information',
          items: [{ content: 'Thursdays, 1:00 pm' }, { content: 'Online' }],
        },
      ],
    },
  ]}
/>
