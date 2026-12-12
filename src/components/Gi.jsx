import { useEffect, useState } from 'react'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { Alert, Button, Form, Table } from 'react-bootstrap'
import { db } from '../../firebase.js'

const giSizes = [1, 2, 3, 4, 5, 6, 7]
const giRef = doc(db, 'inventory', 'gi')

function Gi() {
  const [counts, setCounts] = useState(null)
  const [drafts, setDrafts] = useState({})
  const [saving, setSaving] = useState({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => onSnapshot(giRef, (snapshot) => {
    setCounts(snapshot.exists() ? snapshot.data().counts || {} : {})
    setError('')
  }, () => {
    setCounts(null)
    setError('Unable to load GI counts. Check your connection and publish the latest Firestore rules.')
  }), [attempt])

  async function saveCount(size) {
    if (saving[size] || counts === null || !(size in drafts)) return
    const raw = drafts[size].trim()
    if (raw !== '' && !/^\d{1,3}$/.test(raw)) {
      setError('Enter a whole number from 0 to 999, or leave the count blank.')
      return
    }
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
      setSaving((previous) => ({ ...previous, [size]: false }))
    }
  }

  return (
    <section className="students-panel" aria-labelledby="gi-heading">
      <div className="students-header">
        <div>
          <span className="eyebrow">DOJO STOCK</span>
          <h1 id="gi-heading">GI</h1>
          <p className="small text-body-secondary mb-0">Use the arrows to adjust a count, then save the size. Leave uncounted sizes blank.</p>
        </div>
      </div>
      {error && <Alert variant="danger" role="alert">{error} {counts === null && <Button size="sm" variant="outline-danger" onClick={() => { setError(''); setAttempt((value) => value + 1) }}>Retry</Button>}</Alert>}
      {notice && <p role="status" className="text-success small">{notice}</p>}
      {counts === null && !error && <p role="status">Loading GI counts…</p>}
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
                  />
                  <span className="count-arrows">
                    <button
                      type="button"
                      className="count-arrow"
                      aria-label={`Add one GI, size ${size}`}
                      disabled={counts === null || saving[size] || Number(drafts[size] ?? counts?.[size] ?? 0) >= 999}
                      onClick={() => setDrafts((previous) => ({ ...previous, [size]: String(Math.min(999, (Number(previous[size] ?? counts?.[size]) || 0) + 1)) }))}
                    >▲</button>
                    <button
                      type="button"
                      className="count-arrow"
                      aria-label={`Remove one GI, size ${size}`}
                      disabled={counts === null || saving[size] || !(Number(drafts[size] ?? counts?.[size] ?? 0) > 0)}
                      onClick={() => setDrafts((previous) => ({ ...previous, [size]: String(Math.max(0, (Number(previous[size] ?? counts?.[size]) || 0) - 1)) }))}
                    >▼</button>
                  </span>
                  </div>
                  <Button type="submit" size="sm" disabled={counts === null || saving[size] || !(size in drafts)}>
                    {saving[size] ? 'Saving…' : 'Save'}
                  </Button>
                </Form>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </section>
  )
}

export default Gi
