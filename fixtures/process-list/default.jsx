import { ProcessList } from '@pathableai/react'

;<ProcessList
  headingLevel={3}
  items={[
    {
      heading: 'Complete your intake',
      description: (
        <>
          <p>
            Meet your case worker to talk about your goals and what support you
            need.
          </p>
          <ul>
            <li>Bring photo identification.</li>
            <li>Bring proof of your current address.</li>
            <li>Tell us about any accommodations you use.</li>
          </ul>
        </>
      ),
    },
    {
      heading: 'Agree your employment plan',
      description: (
        <p>
          Your case worker writes the plan with you, including the training and
          job search steps you will take and the dates for each one.
        </p>
      ),
    },
    {
      heading: 'Attend your first review',
      description: (
        <p>We check in after four weeks to see how the plan is going.</p>
      ),
    },
  ]}
/>
