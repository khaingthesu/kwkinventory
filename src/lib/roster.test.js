import test from 'node:test'
import assert from 'node:assert/strict'
import { resetBeltStockMarks } from './roster.js'
import { getNextBeltStock } from '../data/belts.js'
import { buildOrderingList } from './ordering.js'

test('reset clears all stock marks while preserving other student records', () => {
  const students = ['yes', 'no', ''].map((value, index) => ({
    id: String(index), name: `Student ${index}`, currentBelt: 'White Belt (12th Kyu)', beltSize: '3',
    nextBeltStock: { belt: 'White/Blue Belt (11th Kyu)', size: '3', value },
    promotion: { emailSent: true },
  }))
  students[0].orderPostponed = { belt: 'White/Blue Belt (11th Kyu)', size: '3', note: 'Wait' }
  students.push({ id: 'unmarked', name: 'Unmarked student' })
  const original = structuredClone(students)
  assert.equal(buildOrderingList(students).length, 1)
  const updated = resetBeltStockMarks(students)
  assert.deepEqual(students, original)
  assert.equal(updated.length, students.length)
  updated.forEach((student, index) => {
    assert.equal(getNextBeltStock(student), '')
    assert.equal('nextBeltStock' in student, false)
    assert.deepEqual({ ...student, nextBeltStock: original[index].nextBeltStock }, { ...original[index], nextBeltStock: original[index].nextBeltStock })
  })
  assert.deepEqual(buildOrderingList(updated), [])
  assert.deepEqual(resetBeltStockMarks([]), [])
})
