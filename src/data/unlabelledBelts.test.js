import test from 'node:test'
import assert from 'node:assert/strict'
import { studentsNeedingBelt } from './unlabelledBelts.js'
import { getNextBelt } from './belts.js'

test('assignment picker excludes stocked students and includes No and Unmarked matches', () => {
  const belt = 'White/Blue Belt (11th Kyu)'
  const base = { currentBelt: 'White Belt (12th Kyu)', beltSize: '3' }
  const students = [
    { ...base, id: 'yes', nextBeltStock: { belt, size: '3', value: 'yes' } },
    { ...base, id: 'no', nextBeltStock: { belt, size: '3', value: 'no' } },
    { ...base, id: 'unmarked' },
    { ...base, id: 'stale', nextBeltStock: { belt, size: '2', value: 'yes' } },
    { ...base, id: 'different-size', beltSize: '2' },
    { ...base, id: 'different-belt', currentBelt: 'Blue Belt (10th Kyu)' },
    { ...base, id: 'missing-size', beltSize: '' },
  ]
  assert.deepEqual(studentsNeedingBelt(students, belt, 3, getNextBelt).map((student) => student.id),
    ['no', 'unmarked', 'stale'])
})
