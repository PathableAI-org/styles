import { Collection, Link, Prose } from '@pathableai/react'

;<Prose as="section">
  <h2 id="collection-inside-prose-guides-heading">
    Guides for your first month
  </h2>
  <p>Read these before your first day, then keep them to hand.</p>
  <Collection
    aria-labelledby="collection-inside-prose-guides-heading"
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
  <h2 id="collection-inside-prose-updates-heading">Recent updates</h2>
  <Collection
    aria-labelledby="collection-inside-prose-updates-heading"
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
          { label: 'Topics', items: [{ content: 'New', tag: true }] },
        ],
      },
    ]}
  />
  <p>Check back each week for new guides and notices.</p>
</Prose>
