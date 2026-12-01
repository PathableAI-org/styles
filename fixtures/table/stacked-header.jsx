import { Table } from '@pathableai/react'

;<Table layout="stacked-header">
  <caption>Upcoming appointments by participant, stacked with headers</caption>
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
      <th data-label="Participant" scope="row">
        Maria Alvarez
      </th>
      <td data-label="Case worker">Devon Clarke</td>
      <td data-label="Next appointment">Mar 18, 10:00 am</td>
      <td data-label="Status">Intake complete</td>
    </tr>
    <tr>
      <th data-label="Participant" scope="row">
        James Okafor
      </th>
      <td data-label="Case worker">Priya Nair</td>
      <td data-label="Next appointment">Mar 19, 1:30 pm</td>
      <td data-label="Status">Employment plan in review</td>
    </tr>
    <tr>
      <th data-label="Participant" scope="row">
        Linh Tran
      </th>
      <td data-label="Case worker">Devon Clarke</td>
      <td data-label="Next appointment">Mar 21, 9:15 am</td>
      <td data-label="Status">Benefits application pending</td>
    </tr>
    <tr>
      <th data-label="Participant" scope="row">
        Samuel Reyes
      </th>
      <td data-label="Case worker">Priya Nair</td>
      <td data-label="Next appointment">Mar 25, 11:00 am</td>
      <td data-label="Status">Job placement confirmed</td>
    </tr>
  </tbody>
</Table>
