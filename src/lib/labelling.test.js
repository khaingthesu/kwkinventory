import test from 'node:test'
import assert from 'node:assert/strict'
import { completionDate, createLabelTask } from './labelling.js'

test('completion date uses New York calendar day around midnight and daylight saving time', () => {
  assert.equal(completionDate(new Date('2026-12-13T04:59:00Z')), '2026-12-12')
  assert.equal(completionDate(new Date('2026-12-13T05:00:00Z')), '2026-12-13')
  assert.equal(completionDate(new Date('2026-07-02T03:59:00Z')), '2026-07-01')
  assert.equal(completionDate(new Date('2026-07-02T04:00:00Z')), '2026-07-02')
})

test('assignment snapshots the student and belt without a completion date', () => {
  const student = { id: 'student-1', name: 'Test Student' }
  const task = createLabelTask(student, 'Yellow/Orange Belt (7th Kyu)', 3)
  student.name = 'Changed Name'
  assert.deepEqual(task, {
    studentId: 'student-1', studentName: 'Test Student',
    belt: 'Yellow/Orange Belt (7th Kyu)', size: '3', status: 'pending',
  })
})
