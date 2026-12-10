import { getNextBelt } from '../data/belts.js'

export function sortStudents(students) {
  return [...students].sort((a, b) => a.name.localeCompare(b.name, 'en', {
    sensitivity: 'base', ignorePunctuation: true,
  }))
}

function validateStudent(students, student, excludedId) {
  const name = student.name.trim().replace(/\s+/g, ' ')
  const enteredProgram = student.program.trim().replace(/\s+/g, ' ')
  const program = students.find((entry) => entry.program.toLowerCase() === enteredProgram.toLowerCase())?.program || enteredProgram
  const currentBelt = (student.currentBelt || '').trim().replace(/\s+/g, ' ')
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
  if (existing.currentBelt !== updated.currentBelt) delete updated.promotion
  if (getNextBelt(existing.currentBelt) !== getNextBelt(updated.currentBelt)
    || String(existing.beltSize ?? '') !== updated.beltSize) {
    delete updated.nextBeltStock
  }
  return students.map((student) => student.id === id ? updated : student)
}

export function updateNextBeltStock(students, id, belt, size, value) {
  const existing = students.find((student) => student.id === id)
  if (!existing) throw new Error('This student was removed. Refresh the roster.')
  if (!belt || getNextBelt(existing.currentBelt) !== belt || String(existing.beltSize ?? '') !== size) {
    throw new Error('The student’s belt or size changed. Please check the row and try again.')
  }
  if (!['yes', 'no', ''].includes(value)) throw new Error('Choose Yes or No.')
  const updated = { ...existing }
  if (value) updated.nextBeltStock = { belt, size, value }
  else delete updated.nextBeltStock
  return students.map((student) => student.id === id ? updated : student)
}
