import { List, Prose } from '@pathableai/react'

;<Prose as="section">
  <h2 id="list-inside-prose-contact-heading">Your case worker</h2>
  <p>Contact the office if you need to change an appointment.</p>
  <List marker="unstyled" aria-labelledby="list-inside-prose-contact-heading">
    <li>Sara Mitchell, case worker</li>
    <li>Cascade Employment Services</li>
    <li>Monday to Thursday, 9:00 AM to 4:00 PM</li>
  </List>
</Prose>
