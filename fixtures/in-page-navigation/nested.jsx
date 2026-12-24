import { InPageNavigation } from '@pathableai/react'

;<InPageNavigation
  sections={[
    { id: 'in-page-navigation-nested-eligibility', label: 'Eligibility' },
    { id: 'in-page-navigation-nested-documents', label: 'Documents to bring' },
    {
      id: 'in-page-navigation-nested-identity',
      label: 'Proof of identity',
      subsection: true,
    },
    {
      id: 'in-page-navigation-nested-income',
      label: 'Proof of income',
      subsection: true,
    },
    { id: 'in-page-navigation-nested-apply', label: 'How to apply' },
    {
      id: 'in-page-navigation-nested-appeal',
      label: 'How to appeal a decision',
    },
  ]}
>
  <h2 id="in-page-navigation-nested-eligibility" tabIndex={-1}>
    Eligibility
  </h2>
  <p>
    You can apply for home care support if you live in the service area, you are
    18 or older, and you need help with at least two daily activities such as
    bathing, dressing or preparing meals.
  </p>
  <p>
    Your household income must be below the program limit for your household
    size. The limit changes each April, and your care coordinator can tell you
    the current figure.
  </p>
  <p>
    If you already receive support from another program, you can still apply. We
    review both programs together so that you do not receive the same service
    twice.
  </p>
  <p>
    A family member, guardian or advocate can apply for you if you give them
    permission in writing.
  </p>
  <h2 id="in-page-navigation-nested-documents" tabIndex={-1}>
    Documents to bring
  </h2>
  <p>
    Bring these documents to your intake assessment. Copies are fine; we do not
    keep the originals.
  </p>
  <h3 id="in-page-navigation-nested-identity" tabIndex={-1}>
    Proof of identity
  </h3>
  <p>
    Bring a photo ID, such as a driving licence, passport or state ID card. If
    you do not have one, bring two documents that show your name and date of
    birth.
  </p>
  <p>
    Bring proof of address dated within the last three months, such as a utility
    bill, a lease or a letter from a government office.
  </p>
  <h3 id="in-page-navigation-nested-income" tabIndex={-1}>
    Proof of income
  </h3>
  <p>
    Bring proof of income for everyone in your household: recent pay stubs, a
    benefits letter or last year's tax return.
  </p>
  <p>
    If someone in your household has no income, bring a signed statement that
    says so.
  </p>
  <h2 id="in-page-navigation-nested-apply" tabIndex={-1}>
    How to apply
  </h2>
  <p>
    Call your local care office or complete the online form. A care coordinator
    contacts you within five working days to arrange an intake assessment.
  </p>
  <p>
    The intake assessment takes about an hour. It can take place at your home,
    at the care office or by video call, whichever suits you.
  </p>
  <p>
    After the assessment, your coordinator writes a care plan with you and sends
    you a copy. You can ask for changes before you sign it.
  </p>
  <p>
    Most applicants receive a decision within 30 days of their assessment. You
    can check the status of your application at any time by calling the care
    office.
  </p>
  <h2 id="in-page-navigation-nested-appeal" tabIndex={-1}>
    How to appeal a decision
  </h2>
  <p>
    If you disagree with a decision, you can ask for a review within 60 days of
    the date on your decision letter.
  </p>
  <p>
    Write to the care office and say which decision you disagree with and why.
    Include any documents that support your request.
  </p>
  <p>
    A reviewer who was not part of the original decision looks at your case and
    writes to you with the outcome within 30 days.
  </p>
  <p>
    If you still disagree after the review, the outcome letter explains how to
    ask for a hearing with an independent officer.
  </p>
</InPageNavigation>
