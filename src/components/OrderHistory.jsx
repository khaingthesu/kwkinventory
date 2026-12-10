import { collection, onSnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { Alert, Button, Modal, Table } from 'react-bootstrap'
import { db } from '../../firebase.js'
import BeltBadge from './BeltBadge.jsx'

function displayDate(value) {
  const [year, month, day] = value.split('-')
  return `${month}/${day}/${year}`
}

function OrderHistory({ onUndo }) {
  const [records, setRecords] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [removing, setRemoving] = useState(null) // the record pending removal
  const [busy, setBusy] = useState(false)

  useEffect(() => onSnapshot(collection(db, 'orders'), (snapshot) => {
    // Newer records store receivedDate; older ones used deliveredDate/orderedDate.
    const received = (record) => record.receivedDate || record.deliveredDate || record.orderedDate || ''
    setRecords(snapshot.docs.map((document) => ({ ...document.data(), id: document.id }))
      .sort((a, b) => received(b).localeCompare(received(a)) || a.id.localeCompare(b.id)))
    setError('')
  }, () => setError('Unable to load order history. Check your connection and publish the updated Firestore rules.')), [attempt])

  async function confirmRemove() {
    if (!removing || busy || !onUndo) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await onUndo(removing.id)
      setNotice('Received entry removed. The belt is back on the ordering list.')
      setRemoving(null)
    } catch (err) {
      setError(err.code ? 'Unable to remove. Check your connection and publish the latest Firestore rules.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mt-5" aria-labelledby="order-history-heading">
      <h2 id="order-history-heading" className="h4 mb-3">Order History</h2>
      {notice && <p role="status" className="text-success small">{notice}</p>}
      {error ? <Alert variant="danger" role="alert">{error} <Button size="sm" variant="outline-danger" onClick={() => {
        setError('')
        setRecords(null)
        setAttempt((value) => value + 1)
      }}>Retry</Button></Alert> : records === null ? <p role="status">Loading history…</p> : records.length === 0 ? <p className="text-body-secondary">No received orders.</p> : (
        <Table responsive className="students-table ordering-table">
          <thead><tr><th scope="col">Belt</th><th scope="col">Size</th><th scope="col">Quantity</th><th scope="col">Students</th><th scope="col">Received</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
          <tbody>{records.map((record) => {
            const received = record.receivedDate || record.deliveredDate || record.orderedDate || ''
            return <tr key={record.id}>
              <th scope="row"><BeltBadge belt={record.belt} /></th>
              <td>{record.size || 'Not set'}</td><td>{record.quantity}</td>
              <td><ul className="order-students">{record.students.map((student) => <li key={student.id}>{student.name}</li>)}</ul></td>
              <td className="text-nowrap">{received ? <time dateTime={received}>{displayDate(received)}</time> : '—'}</td>
              <td><span className="badge text-bg-success">Received</span></td>
              <td>{onUndo && <Button variant="outline-danger" size="sm" disabled={busy}
                aria-label={`Undo received ${record.belt}, size ${record.size || 'not set'}`}
                onClick={() => { setError(''); setNotice(''); setRemoving(record) }}>Undo</Button>}</td>
            </tr>
          })}</tbody>
        </Table>
      )}
      <Modal show={removing !== null} onHide={() => { if (!busy) setRemoving(null) }} centered aria-labelledby="undo-received-title">
        <Modal.Header closeButton={!busy}><Modal.Title id="undo-received-title">Undo received belt?</Modal.Title></Modal.Header>
        <Modal.Body>
          {removing && <>
            <div className="mb-2"><BeltBadge belt={removing.belt} /><div className="small text-body-secondary mt-2">Size {removing.size || 'not set'} · {removing.students.map((s) => s.name).join(', ')}</div></div>
            <p className="mb-0">This removes the history entry. If it had marked the student in stock, they go back on the ordering list so you can receive it again.</p>
          </>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" disabled={busy} onClick={() => setRemoving(null)}>Cancel</Button>
          <Button variant="danger" disabled={busy} onClick={confirmRemove}>{busy ? 'Removing…' : 'Undo received'}</Button>
        </Modal.Footer>
      </Modal>
    </section>
  )
}

export default OrderHistory
