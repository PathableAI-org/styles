import { Table } from '@pathableai/react'

;<Table scrollable density="compact">
  <caption>Upcoming appointments by participant, compact</caption>
  <thead>
    <tr>
      <th scope="col">Participant</th>
      <th scope="col">Case worker</th>
      <th scope="col">Next appointment</th>
      <th scope="col">Status</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Maria Alvarez</th>
      <td>Devon Clarke</td>
      <td>Mar 18, 10:00 am</td>
      <td>Intake complete</td>
    </tr>
    <tr>
      <th scope="row">James Okafor</th>
      <td>Priya Nair</td>
      <td>Mar 19, 1:30 pm</td>
      <td>Employment plan in review</td>
    </tr>
    <tr>
      <th scope="row">Linh Tran</th>
      <td>Devon Clarke</td>
      <td>Mar 21, 9:15 am</td>
      <td>Benefits application pending</td>
    </tr>
    <tr>
      <th scope="row">Samuel Reyes</th>
      <td>Priya Nair</td>
      <td>Mar 25, 11:00 am</td>
      <td>Job placement confirmed</td>
    </tr>
  </tbody>
</Table>
