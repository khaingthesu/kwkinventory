import { useState } from 'react'
import { Alert, Button, Form } from 'react-bootstrap'
import { useOutletContext } from 'react-router-dom'
import BeltBadge from './BeltBadge.jsx'
import { getBeltLevels, separatePrograms } from '../data/belts.js'

function Students() {
  const { students, addStudent } = useOutletContext()
  const [name, setName] = useState('')
  const [program, setProgram] = useState('Junior Basic')
  const [currentBelt, setCurrentBelt] = useState('')
  const [beltSize, setBeltSize] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const programs = [...new Set(['Junior Basic', ...separatePrograms, ...students.map((student) => student.program)])]
    .sort((a, b) => a.localeCompare(b))

  async function handleAdd(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const existingProgram = programs.find((entry) => entry.toLowerCase() === program.trim().toLowerCase())
      await addStudent(name, existingProgram || program, currentBelt, beltSize)
      setName('')
      setCurrentBelt('')
      setBeltSize('')
      setNotice('Student added.')
    } catch (err) {
      setError(err.code ? 'Unable to save the student. Check your connection and access, then try again.' : err.message)
    } finally { setSaving(false) }
  }

  return (
    <section className="students-panel" aria-labelledby="students-heading">
      <div className="students-header">
        <div><span className="eyebrow">KEN WA KAN</span><h1 id="students-heading">Add New Student</h1>
          </div>
      </div>
      {error && <Alert variant="danger" role="alert">{error}</Alert>}
      {notice && <p role="status" className="text-success">{notice}</p>}
      <Form onSubmit={handleAdd} className="student-add-form" aria-busy={saving}>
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
        <Button type="submit" disabled={saving}>{saving ? 'Adding…' : 'Add student'}</Button>
      </Form>
    </section>
  )
}

export default Students
