import { useState } from 'react'
import { Alert, Badge, Button, Form, ListGroup, Modal, Tab, Table, Tabs } from 'react-bootstrap'
import { Link, useOutletContext } from 'react-router-dom'
import { inventoryBelts, inventorySizes } from '../data/unlabelledBelts.js'
import { buildOrderingList, buildPostponedList, formatOrderEmail } from '../lib/ordering.js'
import BeltBadge from './BeltBadge.jsx'
import ProgramTabs from './ProgramTabs.jsx'
import { getProgramGroup } from '../data/belts.js'
import OrderHistory from './OrderHistory.jsx'

// A belt+size can go to loose stock only if the Unlabelled tab tracks it.
function stockable(belt, size) {
  return inventoryBelts.includes(belt) && inventorySizes.includes(Number(size))
}

function OrderingList() {
  const { students, receiveBelt, stockReceivedBelt, undoReceived, postponeOrder, releaseOrder } = useOutletContext()
  const [programGroup, setProgramGroup] = useState('Existing programs')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showEmail, setShowEmail] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')

  // Receiving walks one belt at a time through a group: a queue of pending belts.
  const [receiving, setReceiving] = useState(null) // { belt, size, students: [...], index }
  // Search text for the "choose any student" picker in the receive modal.
  const [studentSearch, setStudentSearch] = useState('')
  // Postpone modal: choose individual students within a belt/size group.
  const [postponing, setPostponing] = useState(null) // { belt, size, students: [...], selectedIds: [...], note }
  // Editing a postponed student's note.
  const [editNote, setEditNote] = useState(null) // { id, name, belt, size, note }

  const programStudents = students.filter((student) => getProgramGroup(student.program) === programGroup)
  const orders = buildOrderingList(programStudents)
  const postponed = buildPostponedList(programStudents)
  const emailText = formatOrderEmail(orders)
  const total = orders.reduce((sum, order) => sum + order.quantity, 0)
  const missingSizes = orders.filter((order) => !order.size).reduce((sum, order) => sum + order.quantity, 0)

  const current = receiving ? receiving.students[receiving.index] : null

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(emailText)
      setCopyStatus('Copied. Paste into your email.')
    } catch {
      setCopyStatus('Select the text below and copy it to paste into your email.')
    }
  }

  function startReceiving(order) {
    setError('')
    setNotice('')
    setStudentSearch('')
    setReceiving({ belt: order.belt, size: order.size, students: order.students, index: 0 })
  }

  // Any student in the roster, filtered by the search box, for free assignment.
  const query = studentSearch.trim().toLowerCase()
  const waitingIds = new Set(receiving ? receiving.students.map((s) => s.id) : [])
  const otherStudents = receiving
    ? programStudents
      .filter((student) => !waitingIds.has(student.id))
      .filter((student) => !query
        || `${student.name} ${student.program} ${student.currentBelt || ''}`.toLowerCase().includes(query))
      .slice(0, 25)
    : []

  function advanceReceiving() {
    setStudentSearch('')
    setReceiving((previous) => {
      if (!previous) return null
      const next = previous.index + 1
      return next >= previous.students.length ? null : { ...previous, index: next }
    })
  }

  // Receive the current belt to a chosen waiting student, then move to the next.
  async function receiveToStudent(studentId) {
    if (!receiving || busy) return
    setBusy(true)
    setError('')
    try {
      await receiveBelt(receiving.belt, receiving.size, studentId)
      setNotice('Belt received and recorded in history.')
      advanceReceiving()
    } catch (err) {
      setError(err.code ? 'Unable to save. Check your connection and publish the latest Firestore rules.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  // Receive the current belt into loose (Unlabelled) stock, then move on.
  async function receiveToStock() {
    if (!receiving || busy) return
    setBusy(true)
    setError('')
    try {
      await stockReceivedBelt(receiving.belt, receiving.size)
      setNotice('Belt added to Unlabelled stock.')
      advanceReceiving()
    } catch (err) {
      setError(err.code ? 'Unable to save. Check your connection and publish the latest Firestore rules.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  // Apply the hold and shared note only to the selected students.
  async function confirmPostpone() {
    if (!postponing || busy || postponing.selectedIds.length === 0) return
    setBusy(true)
    setError('')
    try {
      for (const student of postponing.students.filter((student) => postponing.selectedIds.includes(student.id))) {
        await postponeOrder(student.id, postponing.belt, postponing.size, postponing.note)
        setPostponing((previous) => ({
          ...previous,
          students: previous.students.filter((entry) => entry.id !== student.id),
          selectedIds: previous.selectedIds.filter((id) => id !== student.id),
        }))
      }
      setNotice('Selected students’ orders postponed until you release them.')
      setPostponing(null)
    } catch (err) {
      setError(err.code ? 'Unable to save. Check your connection and publish the latest Firestore rules.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  async function saveEditedNote() {
    if (!editNote || busy) return
    setBusy(true)
    setError('')
    try {
      await postponeOrder(editNote.id, editNote.belt, editNote.size, editNote.note)
      setNotice('Note updated.')
      setEditNote(null)
    } catch (err) {
      setError(err.code ? 'Unable to save. Check your connection and publish the latest Firestore rules.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  async function release(student) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await releaseOrder(student.id)
      setNotice(`${student.name} released back to the ordering list.`)
    } catch (err) {
      setError(err.code ? 'Unable to save. Check your connection and publish the latest Firestore rules.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="students-panel" aria-labelledby="ordering-heading">
      <div className="students-header">
        <div>
          <span className="eyebrow">TO ORDER</span>
          <h1 id="ordering-heading">Ordering List</h1>
        </div>
        <Badge className="students-count">{total} {total === 1 ? 'belt' : 'belts'} to order</Badge>
      </div>
      {error && <Alert variant="danger" role="alert">{error}</Alert>}
      {notice && <p role="status" className="text-success small">{notice}</p>}

      <ProgramTabs value={programGroup} onChange={setProgramGroup} />
      <Tabs defaultActiveKey="to-order" className="mb-3">
        <Tab eventKey="to-order" title={`To order (${orders.length})`}>
          {orders.length > 0 && <Button variant="outline-primary" className="mb-3"
            onClick={() => { setCopyStatus(''); setShowEmail(true) }}>Copy for email</Button>}
          {missingSizes > 0 && <Alert variant="warning" className="mt-3">
            {missingSizes} {missingSizes === 1 ? 'student missing a belt size.' : 'students missing belt sizes.'}
          </Alert>}
          {orders.length === 0 ? (
            <div className="ordering-empty mt-3">
              <h2>Nothing to order yet</h2>
              <Link to="/" className="btn btn-primary">Check belt stock</Link>
            </div>
          ) : (
            <Table responsive className="students-table ordering-table">
              <caption className="visually-hidden">Belts to order, grouped by belt level and size</caption>
              <thead><tr>
                <th scope="col">Belt to order</th><th scope="col">Size</th><th scope="col">Quantity</th><th scope="col">For students</th><th scope="col">Actions</th>
              </tr></thead>
              <tbody>{orders.map((order) => (
                <tr key={order.key}>
                  <th scope="row"><BeltBadge belt={order.belt} /></th>
                  <td>{order.size || <span className="text-danger">Size needed</span>}</td>
                  <td><span className="order-quantity">{order.quantity}</span></td>
                  <td><ul className="order-students">{order.students.map((student) => <li key={student.id}>{student.name}</li>)}</ul></td>
                  <td><div className="student-actions">
                    <Button variant="outline-success" size="sm" disabled={busy}
                      aria-label={`Receive ${order.belt}, size ${order.size || 'not set'}`}
                      onClick={() => startReceiving(order)}>Received</Button>
                    <Button variant="outline-secondary" size="sm" disabled={busy}
                      aria-label={`Postpone ${order.belt}, size ${order.size || 'not set'}`}
                      onClick={() => { setError(''); setNotice(''); setPostponing({ belt: order.belt, size: order.size, students: order.students, selectedIds: [], note: '' }) }}>Postpone</Button>
                  </div></td>
                </tr>
              ))}</tbody>
              <tfoot><tr><th scope="row" colSpan={2}>Total belts</th><td className="fw-semibold">{total}</td><td colSpan={2} /></tr></tfoot>
            </Table>
          )}
        </Tab>

        <Tab eventKey="postponed" title={`Postponed (${postponed.length})`}>
          {postponed.length === 0 ? (
            <p className="text-body-secondary mt-3">No postponed orders. Postpone a belt from the To order tab to hold it off the list.</p>
          ) : (
            <Table responsive className="students-table ordering-table">
              <caption className="visually-hidden">Postponed orders with notes</caption>
              <thead><tr>
                <th scope="col">Belt</th><th scope="col">Size</th><th scope="col">Student</th><th scope="col">Note</th><th scope="col">Postponed</th><th scope="col">Actions</th>
              </tr></thead>
              <tbody>{postponed.map((item) => (
                <tr key={item.id}>
                  <th scope="row"><BeltBadge belt={item.belt} /></th>
                  <td>{item.size || 'Not set'}</td>
                  <td>{item.name}<span className="program-badge ms-2">{item.program}</span></td>
                  <td className="postpone-note">{item.note || <span className="text-body-secondary">No note</span>}</td>
                  <td className="text-nowrap">{item.date || '—'}</td>
                  <td><div className="student-actions">
                    <Button variant="outline-primary" size="sm" disabled={busy}
                      onClick={() => { setError(''); setNotice(''); setEditNote({ id: item.id, name: item.name, belt: item.belt, size: item.size, note: item.note }) }}>Edit note</Button>
                    <Button variant="outline-success" size="sm" disabled={busy}
                      onClick={() => release(item)}>Release</Button>
                  </div></td>
                </tr>
              ))}</tbody>
            </Table>
          )}
        </Tab>

        <Tab eventKey="history" title="History">
          <OrderHistory onUndo={undoReceived} />
        </Tab>
      </Tabs>

      <Modal show={showEmail} onHide={() => setShowEmail(false)} centered size="lg" aria-labelledby="email-order-title">
        <Modal.Header closeButton><Modal.Title id="email-order-title">Order for email</Modal.Title></Modal.Header>
        <Modal.Body>
          <Form.Group controlId="email-order-text">
            <Form.Label>Belt rank, size, and count</Form.Label>
            <Form.Control as="textarea" readOnly value={emailText} rows={Math.min(18, orders.length + 3)}
              className="font-monospace" style={{ whiteSpace: 'pre', overflowWrap: 'normal' }}
              onFocus={(event) => event.target.select()} />
          </Form.Group>
          {copyStatus && <p role="status" className="mt-3 mb-0">{copyStatus}</p>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowEmail(false)}>Close</Button>
          <Button onClick={copyEmail} disabled={orders.length === 0}>Copy plain text</Button>
        </Modal.Footer>
      </Modal>

      {/* Receive one belt at a time: assign to a waiting student or add to stock. */}
      <Modal show={receiving !== null} onHide={() => { if (!busy) setReceiving(null) }} centered aria-labelledby="receive-title">
        <Modal.Header closeButton={!busy}><Modal.Title id="receive-title">Receive belt</Modal.Title></Modal.Header>
        <Modal.Body>
          {receiving && <>
            <div className="mb-3">
              <BeltBadge belt={receiving.belt} />
              <div className="small text-body-secondary mt-2">
                Size {receiving.size || 'not set'} · belt {receiving.index + 1} of {receiving.students.length}
              </div>
            </div>
            <p className="small text-body-secondary">Choose who this belt is for, or add it to Unlabelled stock if no one needs it.</p>
            <p className="eyebrow mb-1">Waiting for this belt</p>
            <ListGroup className="mb-3">
              {receiving.students.map((student) => (
                <ListGroup.Item key={student.id} action disabled={busy} onClick={() => receiveToStudent(student.id)}>
                  {student.name}
                </ListGroup.Item>
              ))}
            </ListGroup>
            <Form.Group controlId="receive-student-search" className="mb-2">
              <Form.Label className="eyebrow mb-1">Or choose any student</Form.Label>
              <Form.Control type="search" placeholder="Search students by name…" value={studentSearch}
                disabled={busy} onChange={(event) => setStudentSearch(event.target.value)} />
            </Form.Group>
            {otherStudents.length > 0 ? (
              <ListGroup className="mb-3 receive-roster">
                {otherStudents.map((student) => (
                  <ListGroup.Item key={student.id} action disabled={busy} onClick={() => receiveToStudent(student.id)}
                    className="d-flex justify-content-between align-items-center">
                    <span><span className="fw-semibold">{student.name}</span><span className="program-badge ms-2">{student.program}</span></span>
                    <span className="small text-body-secondary">{student.currentBelt}</span>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            ) : query ? (
              <p className="small text-body-secondary">No other students match “{studentSearch}”.</p>
            ) : null}
            <p className="small text-body-secondary">Assigning a student who is not promoting into this belt only records history; it does not change their stock status.</p>
            {current && !stockable(receiving.belt, receiving.size) && (
              <p className="small text-body-secondary">This belt or size is not tracked in the Unlabelled tab, so it cannot be added to stock.</p>
            )}
          </>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" disabled={busy || !stockable(receiving?.belt, receiving?.size)} onClick={receiveToStock}>
            {busy ? 'Saving…' : 'Add to Unlabelled stock'}
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => setReceiving(null)}>Done</Button>
        </Modal.Footer>
      </Modal>

      {/* Choose whose orders to postpone within this belt/size group. */}
      <Modal show={postponing !== null} onHide={() => { if (!busy) setPostponing(null) }} centered aria-labelledby="postpone-title">
        <Form onSubmit={(event) => { event.preventDefault(); confirmPostpone() }}>
          <Modal.Header closeButton={!busy}><Modal.Title id="postpone-title">Postpone order</Modal.Title></Modal.Header>
          <Modal.Body>
            {error && <Alert variant="danger" role="alert">{error}</Alert>}
            {postponing && <>
              <div className="mb-3"><BeltBadge belt={postponing.belt} /><div className="small text-body-secondary mt-2">Size {postponing.size || 'not set'} · {postponing.students.length} {postponing.students.length === 1 ? 'student' : 'students'}</div></div>
              <fieldset className="mb-3" disabled={busy}>
                <legend className="fs-6">Select students to postpone</legend>
                {postponing.students.map((student) => (
                  <Form.Check
                    key={student.id}
                    id={`postpone-student-${student.id}`}
                    type="checkbox"
                    label={student.name}
                    checked={postponing.selectedIds.includes(student.id)}
                    onChange={(event) => {
                      const checked = event.target.checked
                      setPostponing((previous) => ({
                        ...previous,
                        selectedIds: checked
                          ? [...previous.selectedIds, student.id]
                          : previous.selectedIds.filter((id) => id !== student.id),
                      }))
                    }}
                  />
                ))}
              </fieldset>
              <Form.Group controlId="postpone-note">
                <Form.Label>Note (why is this on hold?)</Form.Label>
                <Form.Control as="textarea" rows={3} maxLength={300} disabled={busy}
                  value={postponing.note} onChange={(event) => setPostponing({ ...postponing, note: event.target.value })}
                  placeholder="e.g. waiting on supplier, check with student first" />
              </Form.Group>
            </>}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" disabled={busy} onClick={() => setPostponing(null)}>Cancel</Button>
            <Button type="submit" disabled={busy || !postponing?.selectedIds.length}>{busy ? 'Saving…' : `Postpone selected (${postponing?.selectedIds.length || 0})`}</Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Edit a postponed student's note. */}
      <Modal show={editNote !== null} onHide={() => { if (!busy) setEditNote(null) }} centered aria-labelledby="edit-note-title">
        <Form onSubmit={(event) => { event.preventDefault(); saveEditedNote() }}>
          <Modal.Header closeButton={!busy}><Modal.Title id="edit-note-title">Edit note</Modal.Title></Modal.Header>
          <Modal.Body>
            {editNote && <>
              <div className="mb-3"><BeltBadge belt={editNote.belt} /><div className="small text-body-secondary mt-2">{editNote.name} · size {editNote.size || 'not set'}</div></div>
              <Form.Group controlId="edit-postpone-note">
                <Form.Label>Note</Form.Label>
                <Form.Control as="textarea" rows={3} maxLength={300} disabled={busy}
                  value={editNote.note} onChange={(event) => setEditNote({ ...editNote, note: event.target.value })} />
              </Form.Group>
            </>}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" disabled={busy} onClick={() => setEditNote(null)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save note'}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </section>
  )
}

export default OrderingList
