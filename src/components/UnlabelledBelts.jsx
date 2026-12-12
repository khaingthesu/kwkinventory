import { useState } from 'react'
import { Alert, Badge, Button, Form, ListGroup, Modal, Table } from 'react-bootstrap'
import { useOutletContext } from 'react-router-dom'
import { getNextBelt } from '../data/belts.js'
import { inventorySizes, studentsNeedingBelt } from '../data/unlabelledBelts.js'
import BeltBadge from './BeltBadge.jsx'

const MAX_COUNT = 999

function UnlabelledBelts() {
  const { students, unlabelled, saveUnlabelledCount, assignUnlabelledBelt } = useOutletContext()
  // Drafts hold in-progress edits per cell; a cell falls back to the saved count.
  // Each draft is cleared when its edit commits (saved, reverted, or rejected).
  const [drafts, setDrafts] = useState({})
  const [saving, setSaving] = useState({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  // The decrement in progress: { belt, size } whose assign popup is open.
  const [assign, setAssign] = useState(null)
  const [assigning, setAssigning] = useState(false)
  const [assignError, setAssignError] = useState('')

  const clearDraft = (key) => setDrafts((previous) => {
    if (!(key in previous)) return previous
    const next = { ...previous }
    delete next[key]
    return next
  })

  const cellValue = (belt, size, count) => {
    const key = `${belt}|${size}`
    return key in drafts ? drafts[key] : String(count)
  }

  const rowTotal = (row) => row.counts.reduce((sum, cell) => sum + cell.count, 0)
  const grandTotal = unlabelled.reduce((sum, row) => sum + rowTotal(row), 0)

  // Students waiting for the belt/size currently being decremented.
  const waiting = assign
    ? studentsNeedingBelt(students, assign.belt, assign.size, getNextBelt)
    : []

  function openAssign(belt, size) {
    setError('')
    setNotice('')
    setAssignError('')
    setAssign({ belt, size })
  }

  // Direct save for increments and typed-up edits (no student involved).
  async function save(belt, size, value) {
    const key = `${belt}|${size}`
    setSaving((previous) => ({ ...previous, [key]: true }))
    setError('')
    setNotice('')
    try {
      await saveUnlabelledCount(belt, size, value)
      setNotice('Inventory updated.')
      clearDraft(key)
    } catch (err) {
      setError(err.code ? 'Unable to save. Check your connection and publish the latest Firestore rules.' : err.message)
      clearDraft(key)
    } finally {
      setSaving((previous) => ({ ...previous, [key]: false }))
    }
  }

  // Blur/Enter on a cell: route an increase to a direct save and a decrease to
  // the assign popup (one unit at a time), so every removal records who got it.
  function commit(belt, size, raw, current) {
    const key = `${belt}|${size}`
    const trimmed = raw.trim()
    const normalized = trimmed === '' ? '0' : trimmed
    if (!/^\d{1,3}$/.test(normalized)) {
      clearDraft(key)
      setError('Enter a whole number from 0 to 999.')
      return
    }
    const value = Number(normalized)
    clearDraft(key)
    if (value === current) return
    if (value > current) { save(belt, size, value); return }
    // Decrease: a removal means a belt left the shelf for a student.
    openAssign(belt, size)
  }

  // Confirm the decrement. With a studentId, also mark that student's next-belt
  // stock "Yes"; without one, just remove the belt from stock.
  async function confirmAssign(studentId) {
    if (!assign || assigning) return
    setAssigning(true)
    setAssignError('')
    try {
      await assignUnlabelledBelt(assign.belt, assign.size, studentId || null)
      setNotice(studentId ? 'Belt assigned, marked In stock: Yes, and added to the list to label and put in the girls room.' : 'Belt removed from stock.')
      setAssign(null)
    } catch (err) {
      setAssignError(err.code ? 'Unable to save. Check your connection and publish the latest Firestore rules.' : err.message)
    } finally {
      setAssigning(false)
    }
  }

  return (
    <section className="students-panel" aria-labelledby="unlabelled-heading">
      <div className="students-header">
        <div>
          <span className="eyebrow">DOJO STOCK</span>
          <h1 id="unlabelled-heading">Unlabelled Belts</h1>
          <p className="small text-body-secondary mb-0">Loose belts not yet assigned to a student. Use the arrows or type a count to match your dojo inventory. Removing a belt asks which student it is for.</p>
        </div>
        <Badge className="students-count">{grandTotal} {grandTotal === 1 ? 'belt' : 'belts'} in stock</Badge>
      </div>
      {error && <Alert variant="danger" role="alert">{error}</Alert>}
      {notice && <p role="status" className="text-success small">{notice}</p>}
      <Table responsive className="students-table unlabelled-table">
        <caption className="visually-hidden">Unassigned belt counts by belt level and size (1 to 7)</caption>
        <thead>
          <tr>
            <th scope="col">Belt</th>
            {inventorySizes.map((size) => <th scope="col" key={size} className="text-center">Size {size}</th>)}
            <th scope="col" className="text-center">Total</th>
          </tr>
        </thead>
        <tbody>
          {unlabelled.map((row) => (
            <tr key={row.belt}>
              <th scope="row"><BeltBadge belt={row.belt} /></th>
              {row.counts.map((cell) => {
                const key = `${row.belt}|${cell.size}`
                const busy = Boolean(saving[key])
                return (
                  <td key={cell.size} className="text-center">
                    <div className="count-stepper">
                      <Form.Control
                        className="unlabelled-count"
                        inputMode="numeric"
                        pattern="[0-9]{1,3}"
                        maxLength={3}
                        aria-label={`${row.belt}, size ${cell.size} count`}
                        disabled={busy}
                        value={cellValue(row.belt, cell.size, cell.count)}
                        onChange={(event) => {
                          const digits = event.target.value.replace(/[^0-9]/g, '').slice(0, 3)
                          setDrafts((previous) => ({ ...previous, [key]: digits }))
                        }}
                        onFocus={(event) => event.target.select()}
                        onBlur={(event) => commit(row.belt, cell.size, event.target.value, cell.count)}
                        onKeyDown={(event) => { if (event.key === 'Enter') event.target.blur() }}
                      />
                      <span className="count-arrows">
                        <button
                          type="button"
                          className="count-arrow"
                          aria-label={`Add one ${row.belt}, size ${cell.size}`}
                          disabled={busy || cell.count >= MAX_COUNT}
                          onClick={() => save(row.belt, cell.size, cell.count + 1)}
                        >▲</button>
                        <button
                          type="button"
                          className="count-arrow"
                          aria-label={`Remove one ${row.belt}, size ${cell.size}`}
                          disabled={busy || cell.count <= 0}
                          onClick={() => openAssign(row.belt, cell.size)}
                        >▼</button>
                      </span>
                    </div>
                  </td>
                )
              })}
              <td className="text-center fw-semibold">{rowTotal(row)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total in stock</th>
            <td colSpan={inventorySizes.length} />
            <td className="text-center fw-semibold">{grandTotal}</td>
          </tr>
        </tfoot>
      </Table>

      <Modal show={assign !== null} onHide={() => { if (!assigning) setAssign(null) }} centered aria-labelledby="assign-belt-title">
        <Modal.Header closeButton={!assigning}>
          <Modal.Title id="assign-belt-title">Who is this belt for?</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {assignError && <Alert variant="danger" role="alert">{assignError}</Alert>}
          {assign && (
            <div className="mb-3">
              <BeltBadge belt={assign.belt} />
              <div className="small text-body-secondary mt-2">Size {assign.size} · removing one from stock</div>
            </div>
          )}
          {waiting.length === 0 ? (
            <p className="text-body-secondary mb-0">No students need this belt at size {assign?.size} with stock marked No or Unmarked. You can still remove it from stock.</p>
          ) : (
            <>
              <p className="small text-body-secondary">Students who need this belt and size, with stock marked No or Unmarked. Selecting one marks their next belt In stock: Yes.</p>
              <ListGroup>
                {waiting.map((student) => (
                  <ListGroup.Item
                    key={student.id}
                    action
                    disabled={assigning}
                    onClick={() => confirmAssign(student.id)}
                    className="d-flex justify-content-between align-items-center"
                  >
                    <span>
                      <span className="fw-semibold">{student.name}</span>
                      <span className="program-badge ms-2">{student.program}</span>
                    </span>
                    <span className="small text-body-secondary">{student.currentBelt}</span>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" disabled={assigning} onClick={() => setAssign(null)}>Cancel</Button>
          <Button variant="outline-danger" disabled={assigning} onClick={() => confirmAssign(null)}>
            {assigning ? 'Saving…' : 'Remove without assigning'}
          </Button>
        </Modal.Footer>
      </Modal>
    </section>
  )
}

export default UnlabelledBelts
