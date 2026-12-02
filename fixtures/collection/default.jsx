import { Collection, Link } from '@pathableai/react'

;<Collection
  aria-label="Guides and notices"
  headingLevel={3}
  items={[
    {
      heading: (
        <Link href="/guides/workplace-adjustments">
          Asking for workplace adjustments
        </Link>
      ),
      description:
        'What to say, who to ask and what happens next when you need changes to your hours, equipment or tasks.',
      meta: [
        {
          label: 'More information',
          items: [
            { content: 'By Priya Raman, case worker' },
            { content: <time dateTime="2026-11-03">3 November 2026</time> },
          ],
        },
        {
          label: 'Topics',
          items: [
            { content: 'New', tag: true },
            { content: 'Employment', tag: true },
          ],
        },
      ],
    },
    {
      heading: (
        <Link href="/guides/benefits-and-earnings">
          How earnings affect your benefits
        </Link>
      ),
      description:
        'A worked example of how part-time pay changes the support you receive, and who to call before you accept an offer.',
      meta: [
        {
          label: 'More information',
          items: [
            { content: 'By Marcus Bell, benefits counsellor' },
            { content: <time dateTime="2026-10-21">21 October 2026</time> },
          ],
        },
        { label: 'Topics', items: [{ content: 'Benefits', tag: true }] },
      ],
    },
  ]}
/>
