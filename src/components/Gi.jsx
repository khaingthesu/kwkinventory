import { Table } from 'react-bootstrap'

const giSizes = [1, 2, 3, 4, 5, 6, 7]

function Gi() {
  return (
    <section className="students-panel" aria-labelledby="gi-heading">
      <div className="students-header">
        <div>
          <span className="eyebrow">DOJO STOCK</span>
          <h1 id="gi-heading">GI</h1>
        </div>
      </div>
      <Table responsive className="students-table">
        <caption className="visually-hidden">GI inventory by size, counts not yet entered</caption>
        <thead>
          <tr>
            <th scope="col">Size</th>
            <th scope="col">Count</th>
          </tr>
        </thead>
        <tbody>
          {giSizes.map((size) => (
            <tr key={size}>
              <th scope="row">Size {size}</th>
              <td><span className="visually-hidden">Not entered</span></td>
            </tr>
          ))}
        </tbody>
      </Table>
    </section>
  )
}

export default Gi
