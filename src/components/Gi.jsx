import { useEffect, useRef, useState } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { Alert, Button, Form, Modal, Table } from 'react-bootstrap'
import { db } from '../../firebase.js'

const giSizes = ['0000', '000', '00', '0', '1', '2', '3', '4', '5', '6', '7']
const giRef = doc(db, 'inventory', 'gi')

function Gi() {
  const [counts, setCounts] = useState(null)
  const [drafts, setDrafts] = useState({})
  const [saving, setSaving] = useState({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [showEmail, setShowEmail] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')
  const pendingSizes = useRef(new Set())
  const inStockSizes = giSizes.filter((size) => counts?.[size] > 0)
  const stockText = inStockSizes.map((size) => `GI — Size: ${size} — Count: ${counts[size]}`).join('\n')
  const copyDisabled = counts === null || inStockSizes.length === 0
    || Object.values(saving).some(Boolean) || Object.keys(drafts).length > 0

  async function copyStock() {
    try {
      await navigator.clipboard.writeText(stockText)
      setCopyStatus('Copied. Paste into your email.')
    } catch {
      setCopyStatus('Select the text below and copy it to paste into your email.')
    }
  }

  useEffect(() => onSnapshot(giRef, (snapshot) => {
    setCounts(snapshot.exists() ? snapshot.data().counts || {} : {})
    setError('')
  }, () => {
    setCounts(null)
    setError('Unable to load GI counts. Check your connection and publish the latest Firestore rules.')
  }), [attempt])

  async function saveCount(size, value = drafts[size]) {
    if (pendingSizes.current.has(size) || counts === null || value === undefined) return
    const raw = String(value).trim()
    if (raw !== '' && !/^\d{1,3}$/.test(raw)) {
      setError('Enter a whole number from 0 to 999, or leave the count blank.')
      return
    }
    pendingSizes.current.add(size)
    setDrafts((previous) => ({ ...previous, [size]: raw }))
    setSaving((previous) => ({ ...previous, [size]: true }))
    setError('')
    setNotice('')
    try {
      await setDoc(giRef, { counts: { [size]: raw === '' ? null : Number(raw) } }, { merge: true })
      setDrafts((previous) => {
        const next = { ...previous }
        delete next[size]
        return next
      })
      setNotice(`Size ${size} count saved.`)
    } catch {
      setError('Unable to save GI counts. Check your connection and publish the latest Firestore rules. Your entry is kept so you can retry.')
    } finally {
      pendingSizes.current.delete(size)
      setSaving((previous) => ({ ...previous, [size]: false }))
    }
  }

  return (
    <section className="students-panel" aria-labelledby="gi-heading">
      <div className="students-header">
        <div>
          <span className="eyebrow">DOJO STOCK</span>
          <h1 id="gi-heading">GI</h1>
          <p className="small text-body-secondary mb-0">Use the arrows to adjust a count. Changes save automatically; typed counts save when you leave the field or press Enter.</p>
        </div>
      </div>
      {error && <Alert variant="danger" role="alert">{error} {counts === null && <Button size="sm" variant="outline-danger" onClick={() => { setError(''); setAttempt((value) => value + 1) }}>Retry</Button>}</Alert>}
      {notice && <p role="status" className="text-success small">{notice}</p>}
      {counts === null && !error && <p role="status">Loading GI counts…</p>}
      <Button variant="outline-primary" className="mb-3" disabled={copyDisabled}
        onClick={() => { setCopyStatus(''); setShowEmail(true) }}>Copy for email</Button>
      <Table responsive className="students-table">
        <caption className="visually-hidden">Editable GI inventory counts by size</caption>
        <thead>
          <tr>
            <th scope="col">Size</th>
            <th scope="col">Count</th>
          </tr>
        </thead>
        <tbody>
          {giSizes.map((size) => (
            <tr key={size}>
              <th scope="row">Size {size}</th>
              <td>
                <Form className="d-flex align-items-center gap-2" onSubmit={(event) => { event.preventDefault(); saveCount(size) }}>
                  <div className="count-stepper" style={{ margin: 0 }}>
                  <Form.Control
                    className="unlabelled-count"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{0,3}"
                    maxLength={3}
                    aria-label={`GI size ${size} count`}
                    placeholder="—"
                    disabled={counts === null || saving[size]}
                    value={drafts[size] ?? counts?.[size] ?? ''}
                    onChange={(event) => setDrafts((previous) => ({ ...previous, [size]: event.target.value }))}
                    onBlur={(event) => {
                      if (!event.relatedTarget?.classList.contains('count-arrow')) saveCount(size)
                    }}
                  />
                  <span className="count-arrows">
                    <button
                      type="button"
                      className="count-arrow"
                      aria-label={`Add one GI, size ${size}`}
                      disabled={counts === null || saving[size] || Number(drafts[size] ?? counts?.[size] ?? 0) >= 999}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => saveCount(size, Math.min(999, (Number(drafts[size] ?? counts?.[size]) || 0) + 1))}
                    >▲</button>
                    <button
                      type="button"
                      className="count-arrow"
                      aria-label={`Remove one GI, size ${size}`}
                      disabled={counts === null || saving[size] || !(Number(drafts[size] ?? counts?.[size] ?? 0) > 0)}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => saveCount(size, Math.max(0, (Number(drafts[size] ?? counts?.[size]) || 0) - 1))}
                    >▼</button>
                  </span>
                  </div>
                  {saving[size] && <span className="small text-body-secondary" role="status">Saving…</span>}
                </Form>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Modal show={showEmail} onHide={() => setShowEmail(false)} centered size="lg" aria-labelledby="email-gi-title">
        <Modal.Header closeButton><Modal.Title id="email-gi-title">GI stock for email</Modal.Title></Modal.Header>
        <Modal.Body>
          <Form.Group controlId="email-gi-text">
            <Form.Label>In-stock GI sizes and counts</Form.Label>
            <Form.Control as="textarea" readOnly value={stockText} rows={Math.min(18, inStockSizes.length + 3)}
              onFocus={(event) => event.target.select()} />
          </Form.Group>
          {copyStatus && <p role="status" className="mt-3 mb-0">{copyStatus}</p>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowEmail(false)}>Close</Button>
          <Button onClick={copyStock} disabled={copyDisabled}>Copy plain text</Button>
        </Modal.Footer>
      </Modal>
    </section>
  )
}

export default Gi
