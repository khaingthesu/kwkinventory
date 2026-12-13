import { useState } from 'react'
import { Alert, Button, Form, Modal, Table } from 'react-bootstrap'
import { useOutletContext } from 'react-router-dom'
import { getBeltLevels, getProgramGroup, separatePrograms, getBeltRank, getNextBelt, getNextBeltStock, getPreviousBelt } from '../data/belts.js'
import { getPromotion } from '../lib/promotions.js'
import BeltBadge from './BeltBadge.jsx'
import ProgramTabs from './ProgramTabs.jsx'

function Belts() {
const { students, saveNextBeltStock, resetAllBeltStock, updateStudent, removeStudent, savePromotion } = useOutletContext()
const [confirmReset, setConfirmReset] = useState(false)
const [resetting, setResetting] = useState(false)
const [resetError, setResetError] = useState('')
const [programGroup, setProgramGroup] = useState('Existing programs')
const [search, setSearch] = useState('')
const [stockFilter, setStockFilter] = useState('all')
const [saving, setSaving] = useState({})
const [error, setError] = useState('')
const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState(null)
  const [updating, setUpdating] = useState(false)
  const [editError, setEditError] = useState('')
  const [removing, setRemoving] = useState(false)
  const [selected, setSelected] = useState(null)
const programs = [...new Set(['Junior Basic', ...separatePrograms, ...students.map((student) => student.program)])].sort((a, b) => a.localeCompare(b))
const query = search.trim().toLowerCase()
// Stock filter: 'all', or match getNextBeltStock — 'yes', 'no', or '' (unmarked).
// Students with no next belt have no stock status, so they only show under 'all'.
const matchesStock = (student) => {
    if (stockFilter === 'all') return true
    if (!getNextBelt(student.currentBelt, student.program)) return false
    const status = getNextBeltStock(student)
    return stockFilter === 'unmarked' ? status === '' : status === stockFilter
}
const programStudents = students.filter((student) => getProgramGroup(student.program) === programGroup)
const visibleStudents = programStudents
.filter((student) =>
`${student.name} ${student.program} ${student.currentBelt || ''} ${getNextBelt(student.currentBelt, student.program) || ''}`.toLowerCase().includes(query),
)
.filter(matchesStock)
// Sort by belt level (lowest rank first); students on the same belt stay alphabetical.
// A promotion changes currentBelt in Firestore, so the next load re-sorts the student.
.sort((a, b) => getBeltRank(a.currentBelt, a.program) - getBeltRank(b.currentBelt, b.program)
|| a.name.localeCompare(b.name, 'en', { sensitivity: 'base', ignorePunctuation: true }))

async function handleStockChange(student, value) {
    if (resetting) return
    setSaving((previous) => ({ ...previous, [student.id]: true }))
    setError('')
    setNotice('')
    try {
        await saveNextBeltStock(student.id, getNextBelt(student.currentBelt, student.program), String(student.beltSize ?? ''), value)
        setNotice(value === 'no' ? `${student.name} added to the Ordering List.` : `Stock status saved for ${student.name}.`)
    } catch (err) {
        setError(err.code ? 'Unable to save stock status. Check your connection and try again.' : err.message)
    } finally {
        setSaving((previous) => ({ ...previous, [student.id]: false }))
    }
}

  async function handleEmailChange(student, checked, action = 'emailSent') {
    if (resetting || !checked || saving[student.id]) return
    setSaving((previous) => ({ ...previous, [student.id]: true }))
    setError('')
    setNotice('')
    try {
      await savePromotion(student.id, getPromotion(student), action, checked)
      setNotice(action === 'undo'
        ? `${student.name}: moved down one belt level.`
        : `${student.name}: belt advanced. Promotion email and stock checks reset for the next belt.`)
    } catch (err) {
      setError(err.code ? 'Unable to save. Check your connection and try again.' : err.message)
    } finally {
      setSaving((previous) => ({ ...previous, [student.id]: false }))
    }
  }

  async function handleEdit(event) {
    event.preventDefault()
    if (!editing || updating) return
    setUpdating(true)
    setEditError('')
    setNotice('')
    try {
      await updateStudent(editing.id, editing)
      setEditing(null)
      setNotice('Student updated.')
    } catch (err) {
      setEditError(err.code ? 'Unable to save changes. Check your connection and access, then try again.' : err.message)
    } finally { setUpdating(false) }
  }

  async function handleRemove() {
    if (!selected || removing) return
    setRemoving(true)
    setError('')
    setNotice('')
    try {
      await removeStudent(selected.id)
      setNotice(`${selected.name} removed.`)
      setSelected(null)
    } catch {
      setError('Unable to remove the student. Check your connection and access, then try again.')
      setSelected(null)
    } finally { setRemoving(false) }
  }


async function handleReset() {
    if (resetting || Object.values(saving).some(Boolean)) return
    setResetting(true)
    setResetError('')
    setNotice('')
    try {
        await resetAllBeltStock(programGroup)
        setConfirmReset(false)
        setStockFilter('all')
        setNotice(`${programGroup} belt stock marks reset to Unmarked.`)
    } catch {
        setResetError('Unable to reset belt marks. Check your connection and try again.')
    } finally {
        setResetting(false)
    }
}

return (
<section className="students-panel" aria-labelledby="belts-heading">
    <div className="students-header"><div>
    <span className="eyebrow">KEN WA KAN</span>
    <h1 id="belts-heading">Belts Check for Promotion</h1>
    </div></div>
    <ProgramTabs value={programGroup} onChange={setProgramGroup} />
    <div className="belt-filters">
    <Form.Group controlId="belt-search" className="student-search mb-0">
    <Form.Label>Search students, programs, or belts</Form.Label>
    <Form.Control type="search" placeholder="Search by name, program, or belt…" value={search} onChange={(event) => setSearch(event.target.value)} />
    </Form.Group>
    <Form.Group controlId="belt-stock-filter" className="stock-filter mb-0">
    <Form.Label>In stock?</Form.Label>
    <Form.Select value={stockFilter} onChange={(event) => setStockFilter(event.target.value)}>
        <option value="all">All</option>
        <option value="yes">Yes</option>
        <option value="no">No</option>
        <option value="unmarked">Unmarked</option>
    </Form.Select>
    </Form.Group>
    </div>
    <p className="small text-body-secondary" role="status">Showing {visibleStudents.length} of {programStudents.length} students</p>
    {error && <Alert variant="danger" role="alert">{error}</Alert>}
    {notice && <p role="status" className="text-success small">{notice}</p>}
    <Table responsive hover className="students-table">
    <caption className="visually-hidden">Students, programs, and current belts, alphabetically by first name</caption>
    <thead><tr><th scope="col">Student</th><th scope="col" className="mobile-hide">Program</th><th scope="col" className="mobile-hide">Current belt</th><th scope="col" className="mobile-hide">Belt size</th><th scope="col" className="mobile-hide">Next belt</th><th scope="col">In stock?</th><th scope="col" className="mobile-hide">Promotion email sent</th><th scope="col" className="mobile-hide">Actions</th></tr></thead>
    <tbody>
        {visibleStudents.map((student) => <tr key={student.id}>
        <th scope="row">{student.name}</th><td className="mobile-hide"><span className="program-badge">{student.program}</span></td>
        <td className="mobile-hide"><BeltBadge belt={student.currentBelt} /></td>
        <td className="mobile-hide">{String(student.beltSize ?? '') || 'Not set'}</td>
        <td className="mobile-hide">{getNextBelt(student.currentBelt, student.program)
            ? <BeltBadge belt={getNextBelt(student.currentBelt, student.program)} />
            : <span className="text-body-secondary">No next belt defined</span>}</td>
        <td>{getNextBelt(student.currentBelt, student.program) ? <>
            <div className="stock-checks">
                <Form.Check type="checkbox" id={`stock-yes-${student.id}`} label="Yes"
                    aria-label={`Next belt in stock for ${student.name}`}
                    checked={getNextBeltStock(student) === 'yes'} disabled={Boolean(saving[student.id])}
                    onChange={(event) => handleStockChange(student, event.target.checked ? 'yes' : '')} />
                <Form.Check type="checkbox" id={`stock-no-${student.id}`} label="No"
                    aria-label={`Next belt not in stock for ${student.name}`}
                    checked={getNextBeltStock(student) === 'no'} disabled={Boolean(saving[student.id])}
                    onChange={(event) => handleStockChange(student, event.target.checked ? 'no' : '')} />
            </div>
            {saving[student.id] && <small role="status">Saving…</small>}
        </> : <span className="text-body-secondary">—</span>}</td>
        <td className="mobile-hide"><Form.Check type="checkbox" aria-label={`Promotion email sent for ${student.name}`}
            checked={getPromotion(student).emailSent} disabled={Boolean(saving[student.id]) || (!getPromotion(student).emailSent && !getPromotion(student).to)}
            onChange={(event) => handleEmailChange(student, event.target.checked)} />
            {getPreviousBelt(student.currentBelt, student.program) && <Button variant="outline-secondary" size="sm" className="mt-2"
                disabled={Boolean(saving[student.id])} aria-label={`Move ${student.name} down one belt level`}
                onClick={() => handleEmailChange(student, true, 'undo')}>Level down</Button>}
        </td>
        <td className="mobile-hide"><div className="student-actions">
            <Button variant="outline-primary" size="sm" disabled={Boolean(saving[student.id])} aria-label={`Edit ${student.name}`} onClick={() => {
                setError('')
                setEditError('')
                setEditing({ id: student.id, name: student.name, program: student.program, currentBelt: student.currentBelt || '', beltSize: String(student.beltSize ?? '') })
            }}>Edit</Button>
            <Button variant="outline-danger" size="sm" disabled={Boolean(saving[student.id])} aria-label={`Remove ${student.name}`} onClick={() => setSelected(student)}>Remove</Button>
        </div></td>
        </tr>)}
        {visibleStudents.length === 0 && <tr><td colSpan={8} className="text-center py-4">
        {students.length ? 'No students match your search.' : 'No students yet.'}
        </td></tr>}
    </tbody>
    </Table>
    <div className="mt-4 pt-3 border-top">
      <Button variant="outline-danger" disabled={resetting || students.length === 0 || Object.values(saving).some(Boolean)}
        onClick={() => { setResetError(''); setConfirmReset(true) }}>Reset program belt marks</Button>
    </div>
      <Modal show={confirmReset} onHide={() => { if (!resetting) setConfirmReset(false) }} centered aria-labelledby="reset-belts-title">
        <Modal.Header closeButton={!resetting}><Modal.Title id="reset-belts-title">Reset program belt marks?</Modal.Title></Modal.Header>
        <Modal.Body>
          {resetError && <Alert variant="danger" role="alert">{resetError}</Alert>}
          <p>This clears the In stock Yes/No marks for every student in {programGroup}, including students hidden by your search or filter. Their stock status will become Unmarked and their active orders will leave the Ordering List until marked No again.</p>
          <p className="mb-0">Current belts, promotion email records, postponed orders, and inventory counts will stay unchanged.</p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" disabled={resetting} onClick={() => setConfirmReset(false)}>Cancel</Button>
          <Button variant="danger" disabled={resetting} onClick={handleReset}>{resetting ? 'Resetting…' : 'Reset all to Unmarked'}</Button>
        </Modal.Footer>
      </Modal>
      <Modal show={editing !== null} onHide={() => { if (!updating) setEditing(null) }} centered aria-labelledby="edit-student-title">
        <Form onSubmit={handleEdit} aria-busy={updating}>
          <Modal.Header closeButton={!updating}><Modal.Title id="edit-student-title">Edit student</Modal.Title></Modal.Header>
          <Modal.Body>
            {editError && <Alert variant="danger" role="alert">{editError}</Alert>}
            <Form.Group controlId="edit-student-name" className="mb-3">
              <Form.Label>Student name</Form.Label>
              <Form.Control required maxLength={120} disabled={updating} value={editing?.name || ''} onChange={(event) => setEditing({ ...editing, name: event.target.value })} />
            </Form.Group>
            <Form.Group controlId="edit-student-program" className="mb-3">
              <Form.Label>Program</Form.Label>
              <Form.Control required maxLength={80} list="edit-program-options" disabled={updating} value={editing?.program || ''} onChange={(event) => setEditing({ ...editing, program: event.target.value })} />
              <datalist id="edit-program-options">{programs.map((entry) => <option key={entry} value={entry} />)}</datalist>
            </Form.Group>
            <Form.Group controlId="edit-student-belt">
              <Form.Label>Current belt</Form.Label>
              <Form.Control list="edit-belt-options" maxLength={80} disabled={updating} value={editing?.currentBelt || ''} onChange={(event) => setEditing({ ...editing, currentBelt: event.target.value })} placeholder="Choose or enter a belt" />
              <datalist id="edit-belt-options">{getBeltLevels(editing?.program).map((belt) => <option key={belt.label} value={belt.label} />)}</datalist>
              {editing?.currentBelt && <div className="mt-2"><BeltBadge belt={editing.currentBelt} /></div>}
                </Form.Group>
            <Form.Group controlId="edit-student-size" className="mt-3">
              <Form.Label>Belt size</Form.Label>
              <Form.Control value={editing?.beltSize ?? ''} onChange={(event) => setEditing({ ...editing, beltSize: event.target.value })} inputMode="numeric" pattern="[0-9]{1,3}" maxLength={3} disabled={updating} placeholder="Not set" />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" disabled={updating} onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" disabled={updating}>{updating ? 'Saving…' : 'Save changes'}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
      <Modal show={selected !== null} onHide={() => { if (!removing) setSelected(null) }} centered aria-labelledby="remove-student-title">
        <Modal.Header closeButton={!removing}><Modal.Title id="remove-student-title">Remove student?</Modal.Title></Modal.Header>
        <Modal.Body>Remove {selected?.name} from {selected?.program}?</Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" disabled={removing} onClick={() => setSelected(null)}>Cancel</Button>
          <Button variant="danger" disabled={removing} onClick={handleRemove}>{removing ? 'Removing…' : 'Remove student'}</Button>
        </Modal.Footer>
      </Modal>
</section>
)
}

export default Belts
