import { useState } from 'react'
import { Form } from 'react-bootstrap'
import { formatGear, gearOptions, parseGear } from '../lib/gearOptions.js'

export default function GearPicker({ value, onChange, disabled }) {
  const [items, setItems] = useState(() => parseGear(value))
  const [showSwag, setShowSwag] = useState(() => Boolean(parseGear(value).swag))
  const [showOther, setShowOther] = useState(() => Boolean(parseGear(value).other))

  function update(changes) {
    const next = { ...items, ...changes }
    setItems(next)
    onChange(formatGear(next))
  }

  return (
    <fieldset disabled={disabled} className="mb-3">
      <legend className="fs-6">Gear</legend>
      {gearOptions.map((option, index) => <Form.Check key={option} id={`gear-option-${index}`} label={option}
        checked={items.selected.includes(option)} onChange={(event) => update({
          selected: event.target.checked ? [...items.selected, option] : items.selected.filter((item) => item !== option),
        })} />)}
      <Form.Check id="gear-swag-enabled" label="Other Swag" checked={showSwag}
        onChange={(event) => { setShowSwag(event.target.checked); if (!event.target.checked) update({ swag: '' }) }} />
      {showSwag && <Form.Group controlId="gear-swag" className="mt-2 mb-3">
        <Form.Label>Swag items (one per line)</Form.Label>
        <Form.Control as="textarea" rows={3} maxLength={3000} value={items.swag}
          placeholder="T-shirt, notebook, or any custom swag" onChange={(event) => update({ swag: event.target.value })} />
      </Form.Group>}
      <Form.Check id="gear-other-enabled" label="Other" checked={showOther}
        onChange={(event) => { setShowOther(event.target.checked); if (!event.target.checked) update({ other: '' }) }} />
      {showOther && <Form.Group controlId="gear-other" className="mt-2">
        <Form.Label>Other gear or details</Form.Label>
        <Form.Control as="textarea" rows={3} maxLength={3000} value={items.other}
          placeholder="Type anything else you want to record" onChange={(event) => update({ other: event.target.value })} />
      </Form.Group>}
    </fieldset>
  )
}
