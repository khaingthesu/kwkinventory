import { getBeltLevels, getNextBelt, getProgramGroup } from '../data/belts.js'

export function sortStudents(students) {
  return [...students].sort((a, b) => a.name.localeCompare(b.name, 'en', {
    sensitivity: 'base', ignorePunctuation: true,
  }))
}

export function resetBeltStockMarks(students) {
  return students.map((student) => {
    const updated = { ...student }
    delete updated.nextBeltStock
    return updated
  })
}

function validateStudent(students, student, excludedId) {
  const name = student.name.trim().replace(/\s+/g, ' ')
  const enteredProgram = student.program.trim().replace(/\s+/g, ' ')
  const program = students.find((entry) => entry.program.toLowerCase() === enteredProgram.toLowerCase())?.program || enteredProgram
  let currentBelt = (student.currentBelt || '').trim().replace(/\s+/g, ' ')
  if (getProgramGroup(program) !== 'Existing programs') {
    const normalize = (value) => value.toLowerCase().replace(/\bbelt\b/g, '').replace(/\s+/g, '')
    const level = getBeltLevels(program).find((belt) => normalize(belt.label) === normalize(currentBelt || 'White'))
    if (!level) throw new Error('Choose a belt from this program’s rank sequence.')
    currentBelt = level.label
  }
  const beltSize = String(student.beltSize ?? '').trim()
  if (beltSize && !/^\d{1,3}$/.test(beltSize)) throw new Error('Enter a numeric belt size (up to 3 digits), or leave it blank.')
  if (!name || !program) throw new Error('Enter a student name and program.')
  if (name.length > 120 || program.length > 80) throw new Error('The name or program is too long.')
  if (currentBelt.length > 80) throw new Error('Current belt must be 80 characters or fewer.')
  if (students.some((entry) => entry.id !== excludedId && entry.name.toLowerCase() === name.toLowerCase()
    && entry.program.toLowerCase() === program.toLowerCase())) {
    throw new Error('This student is already in that program.')
  }
  return { name, program, currentBelt, beltSize }
}

export function addStudentToRoster(students, student) {
  if (students.length >= 2000) throw new Error('The roster has reached its student limit.')
  return [...students, { id: student.id, ...validateStudent(students, student) }]
}

export function updateStudentInRoster(students, id, changes) {
  const existing = students.find((student) => student.id === id)
  if (!existing) throw new Error('This student was removed. Close this form and refresh the roster.')
  const updated = { ...existing, ...validateStudent(students, { ...existing, ...changes }, id) }
  if (existing.currentBelt !== updated.currentBelt || existing.program !== updated.program) delete updated.promotion
  if (existing.program !== updated.program) {
    delete updated.nextBeltStock
    delete updated.orderPostponed
  }
  if (getNextBelt(existing.currentBelt, existing.program) !== getNextBelt(updated.currentBelt, updated.program)
    || String(existing.beltSize ?? '') !== updated.beltSize) {
    delete updated.nextBeltStock
  }
  return students.map((student) => student.id === id ? updated : student)
}

export function updateNextBeltStock(students, id, belt, size, value) {
  const existing = students.find((student) => student.id === id)
  if (!existing) throw new Error('This student was removed. Refresh the roster.')
  if (!belt || getNextBelt(existing.currentBelt, existing.program) !== belt || String(existing.beltSize ?? '') !== size) {
    throw new Error('The student’s belt or size changed. Please check the row and try again.')
  }
  if (!['yes', 'no', ''].includes(value)) throw new Error('Choose Yes or No.')
  const updated = { ...existing }
  if (value) updated.nextBeltStock = { belt, size, value }
  else delete updated.nextBeltStock
  return students.map((student) => student.id === id ? updated : student)
}

// Postpones a student's next-belt order (or edits its note). Guarded against a
// belt/size mismatch so a hold is only placed on the order the row represents.
// `note` is trimmed and capped. `date` is the ISO day the hold was set.
export function setPostpone(students, id, belt, size, note, date) {
  const existing = students.find((student) => student.id === id)
  if (!existing) throw new Error('This student was removed. Refresh the roster.')
  if (!belt || getNextBelt(existing.currentBelt, existing.program) !== belt || String(existing.beltSize ?? '') !== size) {
    throw new Error('The student’s belt or size changed. Please check the row and try again.')
  }
  const cleanNote = String(note ?? '').trim().slice(0, 300)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('A valid date is required to postpone.')
  const updated = { ...existing, orderPostponed: { belt, size, note: cleanNote, date } }
  return students.map((student) => student.id === id ? updated : student)
}

// Releases a postponed student back to the active ordering list.
export function clearPostpone(students, id) {
  const existing = students.find((student) => student.id === id)
  if (!existing) throw new Error('This student was removed. Refresh the roster.')
  if (!existing.orderPostponed) return students
  const updated = { ...existing }
  delete updated.orderPostponed
  return students.map((student) => student.id === id ? updated : student)
}
