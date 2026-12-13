import assert from 'node:assert/strict'
import test from 'node:test'
import { getNextBelt, getPreviousBelt, getBeltRank } from '../data/belts.js'
import { addStudentToRoster, updateNextBeltStock, updateStudentInRoster } from './roster.js'
import { changePromotion, getPromotion } from './promotions.js'
import { buildOrderingList, receiveBeltForStudent, undoReceivedRecord } from './ordering.js'

const ranks = ['White', 'White/Yellow', 'White/Orange', 'White/Green', 'White/Brown',
  'White/Double Yellow', 'White/Double Orange', 'White/Double Green', 'White/Double Brown'].map((rank) => `${rank} Belt`)

for (const program of ['Tiny Tiger', 'Ninja Skill']) {
  test(`${program} follows its full progression and can level down`, () => {
    let roster = addStudentToRoster([], { id: 'one', name: 'Student', program, beltSize: '2' })
    assert.equal(roster[0].currentBelt, ranks[0])
    assert.equal(getPreviousBelt(ranks[0], program), null)
    for (let index = 0; index < ranks.length - 1; index++) {
      assert.equal(getBeltRank(roster[0].currentBelt, program), index)
      assert.equal(getNextBelt(roster[0].currentBelt, program), ranks[index + 1])
      roster = changePromotion(roster, 'one', getPromotion(roster[0]), 'emailSent', true, `up-${index}`)
      assert.equal(roster[0].currentBelt, ranks[index + 1])
    }
    assert.equal(getNextBelt(roster[0].currentBelt, program), null)
    assert.throws(() => changePromotion(roster, 'one', getPromotion(roster[0]), 'emailSent', true, 'end'), /No next belt/)
    for (let index = ranks.length - 2; index >= 0; index--) {
      roster = changePromotion(roster, 'one', getPromotion(roster[0]), 'undo', true, `down-${index}`)
      assert.equal(roster[0].currentBelt, ranks[index])
    }
  })
}

test('orders stay separate by program and receiving updates only the chosen student', () => {
  let roster = ['Tiny Tiger', 'Ninja Skill', 'Junior Basic'].map((program, index) => ({
    id: String(index), name: `Student ${index}`, program, currentBelt: 'White Belt', beltSize: '2',
  }))
  for (const student of roster) {
    roster = updateNextBeltStock(roster, student.id, getNextBelt(student.currentBelt, student.program), '2', 'no')
  }
  const orders = buildOrderingList(roster)
  assert.equal(orders.length, 3)
  assert.equal(orders.find((order) => order.program === 'Existing programs').belt, 'White/Blue Belt (11th Kyu)')
  const receipt = receiveBeltForStudent(roster, 'White/Yellow Belt', '2', '0', '2026-12-12')
  assert.equal(receipt.students[0].nextBeltStock.value, 'yes')
  assert.equal(receipt.students[1].nextBeltStock.value, 'no')
  assert.equal(undoReceivedRecord(receipt.students, receipt.record)[0].nextBeltStock.value, 'no')
})

test('program changes clear previous promotion and stock state', () => {
  const student = { id: 'one', name: 'Student', program: 'Tiny Tiger', currentBelt: 'White Belt',
    nextBeltStock: { belt: 'White/Yellow Belt', size: '2', value: 'yes' },
    promotion: { from: 'White Belt', to: 'White/Yellow Belt' },
    orderPostponed: { belt: 'White/Yellow Belt', size: '2' }, beltSize: '2' }
  const [updated] = updateStudentInRoster([student], 'one', { program: 'Ninja Skill' })
  assert.equal(updated.nextBeltStock, undefined)
  assert.equal(updated.promotion, undefined)
  assert.equal(updated.orderPostponed, undefined)
  assert.throws(() => updateStudentInRoster([student], 'one', { currentBelt: 'Blue Belt' }), /rank sequence/)
  assert.equal(getNextBelt('White Belt', 'Junior Basic'), 'White/Blue Belt (11th Kyu)')
})
