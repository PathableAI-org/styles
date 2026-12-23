import { Table } from '@pathableai/react'

;<Table
  scrollable
  sortableColumns={[0, 1]}
  defaultSort={{ column: 0, direction: 'ascending' }}
>
  <caption>Upcoming meetings by participant</caption>
  <thead>
    <tr>
      <th scope="col">Participant</th>
      <th scope="col">Next meeting</th>
      <th scope="col">Status</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">James Okafor</th>
      <td data-sort-value="2026-03-18T10:00">Mar 18, 10:00 am</td>
      <td>Plan in review</td>
    </tr>
    <tr>
      <th scope="row">Linh Tran</th>
      <td data-sort-value="2026-03-25T11:00">Mar 25, 11:00 am</td>
      <td>Benefits pending</td>
    </tr>
    <tr>
      <th scope="row">Maria Alvarez</th>
      <td data-sort-value="2026-03-21T09:15">Mar 21, 9:15 am</td>
      <td>Intake complete</td>
    </tr>
    <tr>
      <th scope="row">Samuel Reyes</th>
      <td data-sort-value="2026-03-19T13:30">Mar 19, 1:30 pm</td>
      <td>Job placed</td>
    </tr>
  </tbody>
</Table>
