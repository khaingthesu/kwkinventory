import { useEffect, useRef, useState } from 'react'
import { collection, doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore'
import { Alert, Button, Form, Modal, Tab, Table, Tabs } from 'react-bootstrap'
import { useOutletContext } from 'react-router-dom'
import { db } from '../../firebase.js'
import { completionDate } from '../lib/labelling.js'
import BeltBadge from './BeltBadge.jsx'
import { beltLevels, juniorBeltLevels } from '../data/belts.js'

function LabelBelts() {
  const { students } = useOutletContext()
  const [editing, setEditing] = useState(null)
  const [editBusy, setEditBusy] = useState(false)
  const [editError, setEditError] = useState('')
  const [records, setRecords] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState({})
  const [attempt, setAttempt] = useState(0)
  const pending = useRef(new Set())
  const editPending = useRef(false)

  async function saveEntry(event) {
    event.preventDefault()
    if (!editing || editPending.current) return
    const studentName = editing.studentName.trim()
    const belt = editing.belt.trim()
    if (!studentName || studentName.length > 120 || !belt || belt.length > 80 || !/^[1-7]$/.test(editing.size)) {
      setEditError('Enter a name, belt to label, and size from 1 to 7.')
      return
    }
    editPending.current = true
    setEditBusy(true)
    setEditError('')
    try {
      const matches = students.filter((student) => student.name === studentName)
      const studentId = editing.studentName === editing.originalName
        ? editing.studentId : matches.length === 1 ? matches[0].id : ''
      const details = { studentName, studentId: studentId || '', belt, size: editing.size }
      const ref = doc(db, 'labelTasks', editing.id || crypto.randomUUID())
      await runTransaction(db, async (transaction) => {
        if (editing.id) {
          const snapshot = await transaction.get(ref)
          if (!snapshot.exists() || snapshot.data().status !== 'pending') {
            throw new Error('This belt is no longer pending. Close the editor and check History.')
          }
          transaction.update(ref, details)
        } else {
          transaction.set(ref, { ...details, status: 'pending' })
        }
      })
      setNotice(editing.id ? 'Labelling entry updated.' : 'Belt added to the labelling list.')
      setEditing(null)
    } catch (err) {
      setEditError(err.code ? 'Unable to save. Check your connection and publish the latest Firestore rules.' : err.message)
    } finally {
      editPending.current = false
      setEditBusy(false)
    }
  }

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
        <thead><tr><th scope="col">Name</th><th scope="col">Belt to label</th><th scope="col">Size</th><th scope="col">{completed ? 'Completed on' : 'Actions'}</th></tr></thead>
        <tbody>{rows.map((record) => (
          <tr key={record.id}>
            <th scope="row">{record.studentName}</th>
            <td><BeltBadge belt={record.belt} /></td>
            <td>{record.size}</td>
            <td>{completed
              ? <time dateTime={record.completedDate}>{record.completedDate}</time>
              : <div className="student-actions"><Button size="sm" variant="outline-primary" disabled={saving[record.id]}
                aria-label={`Edit labelling entry for ${record.studentName}`}
                onClick={() => { setEditError(''); setEditing({ ...record, originalName: record.studentName }) }}>Edit</Button>
                <Button size="sm" variant="success" disabled={saving[record.id]}
                aria-label={`Complete labelling and putting away ${record.studentName}’s belt`}
                onClick={() => complete(record)}>{saving[record.id] ? 'Completing…' : 'Complete'}</Button></div>}</td>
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
      <Button className="mb-3" onClick={() => { setEditError(''); setEditing({ studentName: '', studentId: '', belt: '', size: '' }) }}>Add belt manually</Button>
      {error && <Alert variant="danger" role="alert">{error} <Button size="sm" variant="outline-danger" onClick={() => { setError(''); setAttempt((value) => value + 1) }}>Retry</Button></Alert>}
      {notice && <p className="text-success small" role="status">{notice}</p>}
      {records === null ? <p role="status">Loading belts…</p> : (
        <Tabs defaultActiveKey="pending" id="label-belts-tabs">
          <Tab eventKey="pending" title={`To do (${waiting.length})`}>{renderTable(waiting, false)}</Tab>
          <Tab eventKey="history" title={`History (${history.length})`}>{renderTable(history, true)}</Tab>
        </Tabs>
      )}
      <Modal show={editing !== null} onHide={() => { if (!editBusy) setEditing(null) }} centered aria-labelledby="label-editor-title">
        <Form onSubmit={saveEntry}>
          <Modal.Header closeButton={!editBusy}><Modal.Title id="label-editor-title">{editing?.id ? 'Edit belt to label' : 'Add belt to label'}</Modal.Title></Modal.Header>
          <Modal.Body>
            {editError && <Alert variant="danger" role="alert">{editError}</Alert>}
            <p className="small text-body-secondary">Manual entries update this list only. Inventory counts and student stock marks stay unchanged.</p>
            <Form.Group controlId="label-student-name" className="mb-3">
              <Form.Label>Name</Form.Label>
              <Form.Control required maxLength={120} list="label-student-options" disabled={editBusy} value={editing?.studentName || ''}
                onChange={(event) => setEditing({ ...editing, studentName: event.target.value })} />
              <datalist id="label-student-options">{students.map((student) => <option key={student.id} value={student.name}>{student.program}</option>)}</datalist>
            </Form.Group>
            <Form.Group controlId="label-belt" className="mb-3">
              <Form.Label>Belt to label</Form.Label>
              <Form.Control required maxLength={80} list="label-belt-options" disabled={editBusy} value={editing?.belt || ''}
                onChange={(event) => setEditing({ ...editing, belt: event.target.value })} />
              <datalist id="label-belt-options">{[...beltLevels, ...juniorBeltLevels].map((belt) => <option key={belt.label} value={belt.label} />)}</datalist>
            </Form.Group>
            <Form.Group controlId="label-size">
              <Form.Label>Size</Form.Label>
              <Form.Select required disabled={editBusy} value={editing?.size || ''} onChange={(event) => setEditing({ ...editing, size: event.target.value })}>
                <option value="">Choose a size</option>
                {[1, 2, 3, 4, 5, 6, 7].map((size) => <option key={size} value={size}>{size}</option>)}
              </Form.Select>
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" disabled={editBusy} onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" disabled={editBusy}>{editBusy ? 'Saving…' : 'Save'}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </section>
  )
}

export default LabelBelts
