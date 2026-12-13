import { Nav } from 'react-bootstrap'
import { separatePrograms } from '../data/belts.js'

export default function ProgramTabs({ value, onChange }) {
  return <Nav variant="pills" className="mb-3 gap-2" aria-label="Program" activeKey={value} onSelect={onChange}>
    {['Existing programs', ...separatePrograms].map((program) => (
      <Nav.Item key={program}><Nav.Link as="button" type="button" eventKey={program}>{program}</Nav.Link></Nav.Item>
    ))}
  </Nav>
}
