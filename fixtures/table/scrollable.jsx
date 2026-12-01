import { Table } from '@pathableai/react'

;<Table scrollable>
  <caption>Participant case summary</caption>
  <thead>
    <tr>
      <th scope="col">Participant</th>
      <th scope="col">Case worker</th>
      <th scope="col">Intake date</th>
      <th scope="col">Next appointment</th>
      <th scope="col">Employment plan</th>
      <th scope="col">Benefits application</th>
      <th scope="col">Employer</th>
      <th scope="col">Status</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Maria Alvarez</th>
      <td>Devon Clarke</td>
      <td>Feb 3</td>
      <td>Mar 18, 10:00 am</td>
      <td>Approved Mar 1</td>
      <td>Submitted Feb 10</td>
      <td>Northwind Logistics</td>
      <td>Intake complete</td>
    </tr>
    <tr>
      <th scope="row">James Okafor</th>
      <td>Priya Nair</td>
      <td>Feb 12</td>
      <td>Mar 19, 1:30 pm</td>
      <td>In review</td>
      <td>Approved Feb 28</td>
      <td>Not yet placed</td>
      <td>Employment plan in review</td>
    </tr>
    <tr>
      <th scope="row">Linh Tran</th>
      <td>Devon Clarke</td>
      <td>Feb 20</td>
      <td>Mar 21, 9:15 am</td>
      <td>Draft</td>
      <td>Pending documents</td>
      <td>Not yet placed</td>
      <td>Benefits application pending</td>
    </tr>
  </tbody>
</Table>
