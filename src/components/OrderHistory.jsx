import { useEffect, useState } from 'react'
import { Alert, Button, Table } from 'react-bootstrap'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../../firebase.js'
import BeltBadge from './BeltBadge.jsx'

function displayDate(value) {
  const [year, month, day] = value.split('-')
  return `${month}/${day}/${year}`
}

function OrderHistory() {
  const [records, setRecords] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => onSnapshot(collection(db, 'orders'), (snapshot) => {
    setRecords(snapshot.docs.map((document) => ({ ...document.data(), id: document.id }))
      .sort((a, b) => b.deliveredDate.localeCompare(a.deliveredDate) || b.orderedDate.localeCompare(a.orderedDate) || a.id.localeCompare(b.id)))
    setError('')
  }, () => setError('Unable to load order history. Check your connection and publish the updated Firestore rules.')), [attempt])

  return (
    <section className="mt-5" aria-labelledby="order-history-heading">
      <h2 id="order-history-heading" className="h4 mb-3">Order History</h2>
      {error ? <Alert variant="danger" role="alert">{error} <Button size="sm" variant="outline-danger" onClick={() => {
        setError('')
        setRecords(null)
        setAttempt((value) => value + 1)
      }}>Retry</Button></Alert> : records === null ? <p role="status">Loading history…</p> : records.length === 0 ? <p className="text-body-secondary">No received orders.</p> : (
        <Table responsive className="students-table ordering-table">
          <thead><tr><th scope="col">Belt</th><th scope="col">Size</th><th scope="col">Quantity</th><th scope="col">Students</th><th scope="col">Ordered</th><th scope="col">Delivered</th><th scope="col">Status</th></tr></thead>
          <tbody>{records.map((record) => <tr key={record.id}>
            <th scope="row"><BeltBadge belt={record.belt} /></th>
            <td>{record.size || 'Not set'}</td><td>{record.quantity}</td>
            <td><ul className="order-students">{record.students.map((student) => <li key={student.id}>{student.name}</li>)}</ul></td>
            <td className="text-nowrap"><time dateTime={record.orderedDate}>{displayDate(record.orderedDate)}</time></td>
            <td className="text-nowrap"><time dateTime={record.deliveredDate}>{displayDate(record.deliveredDate)}</time></td>
            <td><span className="badge text-bg-success">Received</span></td>
          </tr>)}</tbody>
        </Table>
      )}
    </section>
  )
}

export default OrderHistory
