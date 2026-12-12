import { useEffect, useRef, useState } from 'react'
import { collection, doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore'
import { Alert, Button, Tab, Table, Tabs } from 'react-bootstrap'
import { db } from '../../firebase.js'
import { completionDate } from '../lib/labelling.js'
import BeltBadge from './BeltBadge.jsx'

function LabelBelts() {
  const [records, setRecords] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState({})
  const [attempt, setAttempt] = useState(0)
  const pending = useRef(new Set())

  useEffect(() => onSnapshot(collection(db, 'labelTasks'), (snapshot) => {
    setRecords(snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id })))
    setError('')
  }, () => setError('Unable to load the labelling list. Check your connection and publish the latest Firestore rules.')), [attempt])

  async function complete(record) {
    if (pending.current.has(record.id)) return
    pending.current.add(record.id)
    const date = completionDate()
    setSaving((previous) => ({ ...previous, [record.id]: true }))
    setError('')
    setNotice('')
    try {
      const ref = doc(db, 'labelTasks', record.id)
      await runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(ref)
        if (!snapshot.exists()) throw new Error('This task is no longer available.')
        if (snapshot.data().status === 'completed') return
        transaction.update(ref, { status: 'completed', completedDate: date, completedAt: serverTimestamp() })
      })
      setNotice(`${record.studentName}’s belt is complete and recorded in history.`)
    } catch {
      setError('Unable to complete this belt. Check your connection and publish the latest Firestore rules, then try again.')
    } finally {
      pending.current.delete(record.id)
      setSaving((previous) => ({ ...previous, [record.id]: false }))
    }
  }

  const waiting = (records || []).filter((record) => record.status === 'pending')
    .sort((a, b) => a.studentName.localeCompare(b.studentName))
  const history = (records || []).filter((record) => record.status === 'completed')
    .sort((a, b) => b.completedDate.localeCompare(a.completedDate)
      || (b.completedAt?.toMillis() || 0) - (a.completedAt?.toMillis() || 0))

  function renderTable(rows, completed) {
    if (!rows.length) return <p className="text-body-secondary mt-3">{completed ? 'No completed belts yet.' : 'No belts waiting to be labelled and put in the girls room.'}</p>
    return (
      <Table responsive className="students-table">
        <thead><tr><th scope="col">Student</th><th scope="col">Belt</th><th scope="col">Size</th><th scope="col">{completed ? 'Completed on' : 'Action'}</th></tr></thead>
        <tbody>{rows.map((record) => (
          <tr key={record.id}>
            <th scope="row">{record.studentName}</th>
            <td><BeltBadge belt={record.belt} /></td>
            <td>{record.size}</td>
            <td>{completed
              ? <time dateTime={record.completedDate}>{record.completedDate}</time>
              : <Button size="sm" variant="success" disabled={saving[record.id]}
                aria-label={`Complete labelling and putting away ${record.studentName}’s belt`}
                onClick={() => complete(record)}>{saving[record.id] ? 'Completing…' : 'Complete'}</Button>}</td>
          </tr>
        ))}</tbody>
      </Table>
    )
  }

  return (
    <section className="students-panel" aria-labelledby="label-belts-heading">
      <div className="students-header"><div>
        <span className="eyebrow">BELT PREPARATION</span>
        <h1 id="label-belts-heading">To label name &amp; put in girls room</h1>
        <p className="small text-body-secondary mb-0">Label each belt with the student’s name and put it in the girls room, then click Complete. History uses the completion date in New York time.</p>
      </div></div>
      {error && <Alert variant="danger" role="alert">{error} <Button size="sm" variant="outline-danger" onClick={() => { setError(''); setAttempt((value) => value + 1) }}>Retry</Button></Alert>}
      {notice && <p className="text-success small" role="status">{notice}</p>}
      {records === null ? <p role="status">Loading belts…</p> : (
        <Tabs defaultActiveKey="pending" id="label-belts-tabs">
          <Tab eventKey="pending" title={`To do (${waiting.length})`}>{renderTable(waiting, false)}</Tab>
          <Tab eventKey="history" title={`History (${history.length})`}>{renderTable(history, true)}</Tab>
        </Tabs>
      )}
    </section>
  )
}

export default LabelBelts
