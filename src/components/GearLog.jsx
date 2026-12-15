import { useEffect, useState } from 'react'
import { onSnapshot } from 'firebase/firestore'
import { Alert, Button, Form, Table } from 'react-bootstrap'
import { visibleGearFields, newGearRecord, groupGearRecords } from '../lib/gearLog.js'
import { parseGear } from '../lib/gearOptions.js'
import { gearLogRef, initializeGearLog } from '../lib/gearLogStore.js'
import GearRecordModal from './GearRecordModal.jsx'

function GearList({ text }) {
  const { selected, swag, other } = parseGear(text)
  const items = [...selected, ...swag.split('\n').filter(Boolean).map((item) => `Swag: ${item}`), ...other.split('\n').filter(Boolean)]
  return items.length ? <ul className="gear-items">{items.map((item, index) => <li key={index}>{item}</li>)}</ul> : <span className="text-body-secondary">—</span>
}

function GearLog() {
  const [records, setRecords] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    let unsubscribe = () => {}
    const fail = () => {
      if (active) setError('Unable to load Gear log. Check your connection and publish the latest Firestore rules.')
    }
    initializeGearLog().then(() => {
      if (!active) return
      unsubscribe = onSnapshot(gearLogRef, (snapshot) => {
        setRecords(snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id })).sort((a, b) =>
          a.name.localeCompare(b.name, 'en', { sensitivity: 'base', ignorePunctuation: true })
          || a.id.localeCompare(b.id, 'en', { numeric: true })))
        setError('')
      }, fail)
    }).catch(fail)
    return () => { active = false; unsubscribe() }
  }, [attempt])

  const query = search.trim().toLowerCase()
  const grouped = groupGearRecords(records || [])
  const visible = grouped.filter((student) => student.conferences.some((conference) => conference.records.some((record) =>
    visibleGearFields.some(([field]) => record[field].toLowerCase().includes(query)))))

  return (
    <section className="students-panel" aria-labelledby="gear-log-heading">
      <div className="students-header">
        <div>
          <span className="eyebrow">KEN WA KAN</span>
          <h1 id="gear-log-heading">Gear log</h1>
          <p className="small text-body-secondary mb-0">Each student’s gear is grouped by conference, with promised items and notes alongside it.</p>
        </div>
        <Button disabled={records === null || Boolean(error)} onClick={() => { setNotice(''); setEditing(newGearRecord()) }}>Add gear record</Button>
      </div>
      {error && <Alert variant="danger">{error} <Button size="sm" variant="outline-danger" onClick={() => { setError(''); setAttempt((value) => value + 1) }}>Retry</Button></Alert>}
      {notice && <p role="status" className="text-success">{notice}</p>}
      <Form.Group controlId="gear-search" className="student-search">
        <Form.Label>Search gear records</Form.Label>
        <Form.Control type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, gear, conference, or notes…" />
      </Form.Group>
      {records === null ? !error && <p role="status">Loading gear records…</p> : <>
        <p className="small text-body-secondary" role="status">Showing {visible.length} of {grouped.length} students. Search keeps each matching student’s full conference history visible.</p>
        <div className="gear-table-scroll" role="region" aria-label="Gear log table" tabIndex={0}>
        <Table bordered className="students-table gear-log-table">
          <caption className="visually-hidden">Gear log with editable records from the original sheet</caption>
          <colgroup><col style={{ width: '20%' }} /><col style={{ width: '13%' }} /><col style={{ width: '25%' }} />
            <col style={{ width: '22%' }} /><col style={{ width: '12%' }} /><col style={{ width: '8%' }} /></colgroup>
          <thead><tr><th scope="col">Student</th><th scope="col">Conference</th><th scope="col">Gear</th>
            <th scope="col">Promised / receipt uncertain</th><th scope="col">Misc</th><th scope="col">Actions</th></tr></thead>
          {visible.map((student) => <tbody key={student.key}>
            {student.conferences.flatMap((conference, conferenceIndex) => conference.records.map((record, recordIndex) => <tr key={record.id}>
              {conferenceIndex === 0 && recordIndex === 0 && <th scope="rowgroup" rowSpan={student.count} className="gear-student-cell">
                <span className="d-block">{student.name}</span>
                <Button size="sm" variant="outline-secondary" className="mt-2" disabled={Boolean(error)}
                  onClick={() => { setNotice(''); setEditing(newGearRecord({ name: student.name })) }}>Add gear record</Button>
              </th>}
              {recordIndex === 0 && <td rowSpan={conference.records.length} className="gear-conference-cell">{conference.label === 'sign up' ? 'Sign up' : /^\d+$/.test(conference.label) ? `Conference ${conference.label}` : conference.label}</td>}
              <td><GearList text={record.gear} /></td>
              <td>{record.promisedGear || <span className="text-body-secondary">—</span>}</td><td>{record.misc || <span className="text-body-secondary">—</span>}</td>
              <td><Button size="sm" variant="outline-primary" disabled={Boolean(error)} aria-label={`Edit gear record for ${student.name}, ${conference.label}`}
                onClick={() => { setNotice(''); setEditing(record) }}>Edit</Button></td>
            </tr>))}
          </tbody>)}
          {visible.length === 0 && <tbody><tr><td colSpan={6} className="text-center py-4">No gear records match.</td></tr></tbody>}
        </Table>
        </div>
      </>}
      {editing && <GearRecordModal key={editing.id} record={editing} onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); setNotice('Gear record saved.') }} />}
    </section>
  )
}

export default GearLog
