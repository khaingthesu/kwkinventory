import { useContext, useEffect, useRef, useState } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'
import { useBlocker, useOutletContext } from 'react-router-dom'
import BeltBadge from './BeltBadge.jsx'
import { getBeltLevels, separatePrograms } from '../data/belts.js'
import GearPicker from './GearPicker.jsx'
import { UnsavedChangesContext } from '../lib/unsavedChangesContext.js'

function Students() {
  const { students, addStudent } = useOutletContext()
  const [name, setName] = useState('')
  const [program, setProgram] = useState('Junior Basic')
  const [currentBelt, setCurrentBelt] = useState('')
  const [beltSize, setBeltSize] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [gear, setGear] = useState('')
  const [promisedGear, setPromisedGear] = useState('')
  const [misc, setMisc] = useState('')
  const [formVersion, setFormVersion] = useState(0)
  const [pendingExit, setPendingExit] = useState(null)
  const formRef = useRef(null)
  const savePending = useRef(false)
  const exitingAction = useRef(null)
  const registerLeaveGuard = useContext(UnsavedChangesContext)
  const dirty = Boolean(name || currentBelt || beltSize || gear || promisedGear || misc || program !== 'Junior Basic')
  const blocker = useBlocker(dirty || saving)
  const showWarning = blocker.state === 'blocked' || Boolean(pendingExit)

  useEffect(() => {
    if (dirty || saving) return
    if (blocker.state === 'blocked') blocker.proceed()
    if (pendingExit && exitingAction.current !== pendingExit) {
      exitingAction.current = pendingExit
      Promise.resolve(pendingExit()).finally(() => setPendingExit(null))
    }
  }, [dirty, saving, blocker, pendingExit])

  useEffect(() => {
    if (!dirty && !saving) return
    function warnBeforeUnload(event) {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [dirty, saving])

  useEffect(() => {
    if (!registerLeaveGuard || (!dirty && !saving)) return
    registerLeaveGuard((action) => setPendingExit(() => action))
    return () => registerLeaveGuard(null)
  }, [dirty, saving, registerLeaveGuard])

  function clearForm() {
    setName('')
    setProgram('Junior Basic')
    setCurrentBelt('')
    setBeltSize('')
    setGear('')
    setPromisedGear('')
    setMisc('')
    setFormVersion((value) => value + 1)
  }

  function leavePage() {
    if (blocker.state === 'blocked') blocker.proceed()
    if (pendingExit) pendingExit()
    setPendingExit(null)
  }

  function stayHere() {
    if (blocker.state === 'blocked') blocker.reset()
    setPendingExit(null)
  }
  const programs = [...new Set(['Junior Basic', ...separatePrograms, ...students.map((student) => student.program)])]
    .sort((a, b) => a.localeCompare(b))

  async function saveStudent() {
    if (savePending.current) return false
    if (!formRef.current.reportValidity()) {
      setError('Complete the required fields and check the belt size before saving.')
      return false
    }
    savePending.current = true
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const existingProgram = programs.find((entry) => entry.toLowerCase() === program.trim().toLowerCase())
      await addStudent(name, existingProgram || program, currentBelt, beltSize, { gear, promisedGear, misc })
      clearForm()
      setNotice('Student and gear entry saved.')
      return true
    } catch (err) {
      setError(err.code ? 'Unable to save the student and gear entry. Check your connection and publish the latest Firestore rules, then try again.' : err.message)
      return false
    } finally { savePending.current = false; setSaving(false) }
  }

  return (
    <section className="students-panel" aria-labelledby="students-heading">
      <div className="students-header">
        <div><span className="eyebrow">KEN WA KAN</span><h1 id="students-heading">Add New Student</h1>
          </div>
      </div>
      {error && <Alert variant="danger" role="alert">{error}</Alert>}
      {notice && <p role="status" className="text-success">{notice}</p>}
      <Form ref={formRef} onSubmit={(event) => { event.preventDefault(); saveStudent() }} className="student-add-form" aria-busy={saving}>
        <Form.Group controlId="new-student-name">
          <Form.Label>Student name</Form.Label>
          <Form.Control value={name} onChange={(event) => setName(event.target.value)} required maxLength={120} disabled={saving} placeholder="Full name" />
        </Form.Group>
        <Form.Group controlId="new-student-program">
          <Form.Label>Program</Form.Label>
          <Form.Control list="program-options" value={program} onChange={(event) => setProgram(event.target.value)} required maxLength={80} disabled={saving} />
          <datalist id="program-options">{programs.map((entry) => <option key={entry} value={entry} />)}</datalist>
        </Form.Group>
        <Form.Group controlId="new-student-belt">
          <Form.Label>Current belt</Form.Label>
          <Form.Control list="new-belt-options" value={currentBelt} onChange={(event) => setCurrentBelt(event.target.value)} maxLength={80} disabled={saving} placeholder="Choose or enter a belt" />
          <datalist id="new-belt-options">{getBeltLevels(program).map((belt) => <option key={belt.label} value={belt.label} />)}</datalist>
          {currentBelt && <div className="mt-2"><BeltBadge belt={currentBelt} /></div>}
        </Form.Group>
        <Form.Group controlId="new-student-size">
          <Form.Label>Belt size</Form.Label>
          <Form.Control value={beltSize} onChange={(event) => setBeltSize(event.target.value)} inputMode="numeric" pattern="[0-9]{1,3}" maxLength={3} disabled={saving} placeholder="Not set" />
        </Form.Group>
        <div className="w-100 border-top pt-3">
          <GearPicker key={formVersion} value={gear} onChange={setGear} disabled={saving} />
          <Form.Group controlId="new-student-promised-gear" className="mb-3">
            <Form.Label>Gear promised / receipt uncertain</Form.Label>
            <Form.Control as="textarea" rows={2} maxLength={3000} value={promisedGear} disabled={saving} onChange={(event) => setPromisedGear(event.target.value)} />
          </Form.Group>
          <Form.Group controlId="new-student-misc" className="mb-3">
            <Form.Label>Misc</Form.Label>
            <Form.Control as="textarea" rows={2} maxLength={3000} value={misc} disabled={saving} onChange={(event) => setMisc(event.target.value)} />
          </Form.Group>
        </div>
        <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
        {dirty && <span className="small text-body-secondary" role="status">Unsaved entry</span>}
      </Form>
      <Modal show={showWarning} onHide={() => { if (!saving) stayHere() }} centered backdrop="static" keyboard={!saving} aria-labelledby="unsaved-student-title">
        <Modal.Header closeButton={!saving}><Modal.Title id="unsaved-student-title">Entry not saved</Modal.Title></Modal.Header>
        <Modal.Body>
          <p className="mb-0">Save this student and their gear before leaving, or ignore the entry to discard it.</p>
          {error && <Alert variant="danger" className="mt-3 mb-0">{error}</Alert>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" disabled={saving} onClick={stayHere}>Keep editing</Button>
          <Button variant="outline-danger" disabled={saving} onClick={() => { clearForm(); leavePage() }}>Ignore</Button>
          <Button disabled={saving} onClick={saveStudent}>{saving ? 'Saving…' : 'Save'}</Button>
        </Modal.Footer>
      </Modal>
    </section>
  )
}

export default Students
