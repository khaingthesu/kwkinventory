import assert from 'node:assert/strict'
import test from 'node:test'
import { beltLevels, getNextBelt, getNextBeltStock } from '../data/belts.js'
import { changePromotion, getPromotion } from './promotions.js'

for (const value of ['yes', 'no', '']) {
  test(`email check advances one belt and clears stock previously marked ${value || 'unmarked'}`, () => {
    const student = {
      id: 'student-1', currentBelt: 'Yellow Belt (8th Kyu)', beltSize: '3',
      nextBeltStock: { belt: 'Yellow/Orange Belt (7th Kyu)', size: '3', value },
    }
    const other = { id: 'student-2', currentBelt: 'White Belt (12th Kyu)' }
    const expected = getPromotion(student)
    const updated = changePromotion([student, other], student.id, expected, 'emailSent', true, 'v1')

    assert.equal(updated[0].currentBelt, 'Yellow/Orange Belt (7th Kyu)')
    assert.equal(getNextBelt(updated[0].currentBelt), 'Orange Belt (6th Kyu)')
    assert.equal(getNextBeltStock(updated[0]), '')
    assert.equal(Object.hasOwn(updated[0], 'nextBeltStock'), false)
    assert.equal(getPromotion(updated[0]).emailSent, false)
    assert.equal(updated[1], other)
    assert.equal(student.currentBelt, 'Yellow Belt (8th Kyu)')
    assert.throws(() => changePromotion(updated, student.id, expected, 'emailSent', true, 'v2'), /changed/)

    const unchecked = changePromotion(updated, student.id, getPromotion(updated[0]), 'emailSent', false, 'v3')
    assert.equal(unchecked, updated)
    updated[0].nextBeltStock = { belt: 'Orange Belt (6th Kyu)', size: '3', value: 'yes' }
    const again = changePromotion(updated, student.id, getPromotion(updated[0]), 'emailSent', true, 'v4')
    assert.equal(again[0].currentBelt, 'Orange Belt (6th Kyu)')
    assert.equal(getNextBeltStock(again[0]), '')
    assert.equal(getPromotion(again[0]).emailSent, false)
  })
}

test('a previously completed promotion starts from the current belt', () => {
  const student = {
    id: 'legacy', currentBelt: 'Blue Belt (10th Kyu)',
    promotion: { version: 'old', from: 'White/Blue Belt (11th Kyu)', to: 'Blue Belt (10th Kyu)', promoted: true, emailSent: true },
  }
  assert.equal(getPromotion(student).emailSent, false)
  const [updated] = changePromotion([student], student.id, getPromotion(student), 'emailSent', true, 'new')
  assert.equal(updated.currentBelt, 'Blue/Yellow Belt (9th Kyu)')
})

test('the final belt cannot be advanced', () => {
  const student = { id: 'final', currentBelt: 'Rokkudan (6th Degree Black Belt)' }
  assert.throws(() => changePromotion([student], student.id, getPromotion(student), 'emailSent', true, 'v1'), /No next belt/)
})

test('undo restores the previous belt and stock, then allows promotion again', () => {
  const student = {
    id: 'undo', currentBelt: 'Yellow Belt (8th Kyu)', beltSize: '3',
    nextBeltStock: { belt: 'Yellow/Orange Belt (7th Kyu)', size: '3', value: 'yes' },
  }
  const promoted = changePromotion([student], student.id, getPromotion(student), 'emailSent', true, 'v1')
  const expected = getPromotion(promoted[0])
  const undone = changePromotion(promoted, student.id, expected, 'undo', true, 'v2')
  assert.equal(undone[0].currentBelt, student.currentBelt)
  assert.deepEqual(undone[0].nextBeltStock, student.nextBeltStock)
  assert.equal(getPromotion(undone[0]).emailSent, false)
  assert.equal(getPromotion(undone[0]).undo, undefined)
  assert.throws(() => changePromotion(undone, student.id, expected, 'undo', true, 'v3'), /changed/)
  const again = changePromotion(undone, student.id, getPromotion(undone[0]), 'emailSent', true, 'v4')
  assert.equal(again[0].currentBelt, 'Yellow/Orange Belt (7th Kyu)')
  assert.equal(getNextBeltStock(again[0]), '')
})

test('undo does not restore stock for an outdated size', () => {
  const student = {
    id: 'size', currentBelt: 'Yellow Belt (8th Kyu)', beltSize: '3',
    nextBeltStock: { belt: 'Yellow/Orange Belt (7th Kyu)', size: '3', value: 'yes' },
  }
  const promoted = changePromotion([student], student.id, getPromotion(student), 'emailSent', true, 'v1')
  promoted[0].beltSize = '4'
  const [undone] = changePromotion(promoted, student.id, getPromotion(promoted[0]), 'undo', true, 'v2')
  assert.equal(undone.currentBelt, student.currentBelt)
  assert.equal(getNextBeltStock(undone), '')
})

test('level down works repeatedly through every belt without promotion history', () => {
  let students = [{ id: 'all-levels', currentBelt: beltLevels.at(-1).label, beltSize: '3' }]
  for (let index = beltLevels.length - 2; index >= 0; index -= 1) {
    const expected = getPromotion(students[0])
    students = changePromotion(students, 'all-levels', expected, 'undo', true, `down-${index}`)
    assert.equal(students[0].currentBelt, beltLevels[index].label)
    assert.equal(getPromotion(students[0]).emailSent, false)
    assert.equal(getNextBeltStock(students[0]), '')
  }
  assert.throws(() => changePromotion(students, 'all-levels', getPromotion(students[0]), 'undo', true, 'below-white'), /No lower belt/)
})

test('level down rejects unknown belts', () => {
  const student = { id: 'unknown', currentBelt: 'Unknown' }
  assert.throws(() => changePromotion([student], student.id, getPromotion(student), 'undo', true, 'v1'), /No lower belt/)
})
