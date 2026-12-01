import { ProcessList } from '@pathableai/react'

;<ProcessList
  headingLevel={3}
  items={[
    {
      heading: 'Submit your application',
      className: 'padding-bottom-4',
      headingClassName: 'font-sans-xl line-height-sans-1',
      description: (
        <p className="font-sans-lg margin-top-1 text-light">
          Share your income and household details online or at the front desk.
        </p>
      ),
    },
    {
      heading: 'Attend your eligibility interview',
      className: 'padding-bottom-4',
      headingClassName: 'font-sans-xl line-height-sans-1',
      description: (
        <p className="font-sans-lg margin-top-1 text-light">
          A case worker goes through your application with you by phone or in
          person.
        </p>
      ),
    },
    {
      heading: 'Receive your benefits decision',
      headingClassName: 'font-sans-xl line-height-sans-1',
      description: (
        <p className="font-sans-lg margin-top-1 text-light">
          We send the decision and your next steps within ten working days.
        </p>
      ),
    },
  ]}
/>
