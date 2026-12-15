import { useState } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'
import { visibleGearFields } from '../lib/gearLog.js'
import { saveGearRecord } from '../lib/gearLogStore.js'
import GearPicker from './GearPicker.jsx'

function GearRecordModal({ record, onClose, onSaved }) {
  const [draft, setDraft] = useState(record)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSave(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    try {
      await saveGearRecord(draft)
      onSaved()
    } catch (err) {
      setError(err.code ? 'Unable to save gear. Check your connection and publish the latest Firestore rules. Your entries are kept so you can retry.' : err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal show onHide={() => { if (!saving) onClose() }} centered size="lg" aria-labelledby="gear-record-title" backdrop={saving ? 'static' : true} keyboard={!saving}>
      <Form onSubmit={handleSave} aria-busy={saving}>
        <Modal.Header closeButton={!saving}><Modal.Title id="gear-record-title">{record.version ? 'Edit gear record' : 'Record student gear'}</Modal.Title></Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          {visibleGearFields.map(([field, label, limit]) => field === 'gear' ? (
            <GearPicker key={field} value={draft.gear} disabled={saving} onChange={(gear) => setDraft({ ...draft, gear })} />
          ) : (
            <Form.Group key={field} controlId={`gear-${field}`} className="mb-3">
              <Form.Label>{label}</Form.Label>
              <Form.Control as={limit === 3000 ? 'textarea' : 'input'} rows={limit === 3000 ? 2 : undefined}
                required={field === 'name'} maxLength={limit} value={draft[field]} disabled={saving}
                onChange={(event) => setDraft({ ...draft, [field]: event.target.value })} />
            </Form.Group>
          ))}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save gear record'}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default GearRecordModal
