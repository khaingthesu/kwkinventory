import { useState } from 'react'
import { Alert, Badge, Button, Form, Table } from 'react-bootstrap'
import { useOutletContext } from 'react-router-dom'
import { inventorySizes } from '../data/unlabelledBelts.js'
import BeltBadge from './BeltBadge.jsx'

const MAX_COUNT = 999

function UnlabelledBelts() {
  const { unlabelled, saveUnlabelledCount } = useOutletContext()
  // Drafts hold in-progress edits per cell; a cell falls back to the saved count.
  // Each draft is cleared when its edit commits (saved, reverted, or rejected).
  const [drafts, setDrafts] = useState({})
  const [saving, setSaving] = useState({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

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

  async function commit(belt, size, raw, current) {
    const key = `${belt}|${size}`
    const trimmed = raw.trim()
    const normalized = trimmed === '' ? '0' : trimmed
    // Invalid shape: revert to the saved value and flag it.
    if (!/^\d{1,3}$/.test(normalized)) {
      clearDraft(key)
      setError('Enter a whole number from 0 to 999.')
      return
    }
    const value = Number(normalized)
    // Unchanged: just drop the draft so the input snaps back to the saved count.
    if (value === current) {
      clearDraft(key)
      return
    }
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

  return (
    <section className="students-panel" aria-labelledby="unlabelled-heading">
      <div className="students-header">
        <div>
          <span className="eyebrow">DOJO STOCK</span>
          <h1 id="unlabelled-heading">Unlabelled Belts</h1>
          <p className="small text-body-secondary mb-0">Loose belts not yet assigned to a student. Edit any count to match your dojo inventory.</p>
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
                return (
                  <td key={cell.size} className="text-center">
                    <Form.Control
                      className="unlabelled-count"
                      inputMode="numeric"
                      pattern="[0-9]{1,3}"
                      maxLength={3}
                      aria-label={`${row.belt}, size ${cell.size} count`}
                      disabled={Boolean(saving[key])}
                      value={cellValue(row.belt, cell.size, cell.count)}
                      onChange={(event) => {
                        const digits = event.target.value.replace(/[^0-9]/g, '').slice(0, 3)
                        setDrafts((previous) => ({ ...previous, [key]: digits }))
                      }}
                      onFocus={(event) => event.target.select()}
                      onBlur={(event) => commit(row.belt, cell.size, event.target.value, cell.count)}
                      onKeyDown={(event) => { if (event.key === 'Enter') event.target.blur() }}
                    />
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
    </section>
  )
}

export default UnlabelledBelts
