import { Prose, Table } from '@pathableai/react'

;<Prose as="section">
  <h2>Support during your first three months</h2>
  <p>
    The programme offers different kinds of support as your employment plan
    develops. Your case worker will agree with you which ones to use.
  </p>
  <ul>
    <li>Help preparing a CV and applying for jobs</li>
    <li>Travel costs for interviews</li>
    <li>Workplace adjustments agreed with your employer</li>
  </ul>
  <Table scrollable>
    <caption>Support available by month</caption>
    <thead>
      <tr>
        <th scope="col">Support</th>
        <th scope="col">Who provides it</th>
        <th scope="col">Starts</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">Job search coaching</th>
        <td>Your case worker</td>
        <td>Month 1</td>
      </tr>
      <tr>
        <th scope="row">Travel allowance</th>
        <td>Cascade Employment Services</td>
        <td>Month 1</td>
      </tr>
      <tr>
        <th scope="row">Employer adjustments review</th>
        <td>Programme advisor</td>
        <td>Month 3</td>
      </tr>
    </tbody>
  </Table>
</Prose>
