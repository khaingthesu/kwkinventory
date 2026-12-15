import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { groupGearRecords, newGearRecord, studentSignupGearRecord, validateGearRecord } from './gearLog.js'

const imported = JSON.parse(readFileSync(new URL('../data/gearLog.json', import.meta.url), 'utf8'))

test('student sign-up creates one stable gear entry with the saved belt details', () => {
  const student = { id: 'new-student', name: 'New Student', currentBelt: 'White Belt', beltSize: '00' }
  const record = studentSignupGearRecord(student)
  assert.equal(record.id, studentSignupGearRecord(student).id)
  assert.equal(record.version, 1)
  assert.equal(record.conference, 'sign up')
  assert.equal(record.name, student.name)
  assert.equal(record.beltRank, 'White Belt')
  assert.equal(record.beltSize, '00')
  assert.equal(record.gear, '')
  assert.equal(validateGearRecord(record).beltSize, '00')
  record.beltRank = 'Blue Belt'
  assert.equal(student.currentBelt, 'White Belt')
})

test('sign-up saves entered gear with roster details without accepting identity overrides', () => {
  const student = { id: 'new-student', name: 'New Student', currentBelt: 'White Belt', beltSize: '00' }
  const draft = { gear: 'Gi\nHand guard', promisedGear: 'Gym bag', misc: 'Pick up next week', name: 'Wrong name', conference: '2' }
  const record = studentSignupGearRecord(student, draft)
  assert.equal(record.name, student.name)
  assert.equal(record.conference, 'sign up')
  assert.equal(record.gear, draft.gear)
  assert.equal(record.promisedGear, draft.promisedGear)
  assert.equal(record.misc, draft.misc)
  assert.equal(validateGearRecord(record).beltSize, '00')
  assert.throws(() => validateGearRecord(studentSignupGearRecord(student, { gear: 'x'.repeat(3001) })), /3000/)
})

test('groups the imported rows under one name while preserving every conference record', () => {
  const grouped = groupGearRecords(imported)
  assert.equal(grouped.length, 197)
  assert.equal(grouped.reduce((sum, student) => sum + student.count, 0), 316)
  const archie = grouped.find((student) => student.name === 'Archie McGrath')
  assert.deepEqual(archie.conferences.map((conference) => conference.label), ['sign up', '1', '2'])
  assert.equal(archie.conferences[2].records[0].gear, 'Tonfas')
  const ids = grouped.flatMap((student) => student.conferences.flatMap((conference) => conference.records.map((record) => record.id)))
  assert.deepEqual(ids.sort(), imported.map((record) => record.id).sort())
})

test('groups repeated conference entries and leaves unknown conferences and similar names distinct', () => {
  const records = [
    { id: '1', name: 'Alex Smith', conference: '2' },
    { id: '2', name: ' alex smith ', conference: '2' },
    { id: '3', name: 'Alex Smith', conference: '' },
    { id: '4', name: 'Alexander Smith', conference: '1' },
  ]
  const grouped = groupGearRecords(records)
  assert.equal(grouped.length, 2)
  const alex = grouped.find((student) => student.key === 'alex smith')
  assert.equal(alex.count, 3)
  assert.equal(alex.conferences[0].records.length, 2)
  assert.equal(alex.conferences[1].label, 'Not recorded')
})

test('import preserves separate continuation rows, uncertain notes, and tri-state flags', () => {
  assert.equal(imported.length, 316)
  assert.equal(new Set(imported.map((record) => record.id)).size, 316)
  assert.equal(new Set(imported.map((record) => record.name)).size, 197)
  const hammy = imported.filter((record) => record.name === '"Hammy" Rolfe')
  assert.equal(hammy.length, 2)
  assert.equal(hammy[0].conference, 'sign up')
  assert.equal(hammy[0].purchased, '')
  assert.equal(hammy[1].purchased, 'FALSE')
  assert.equal(hammy[1].promisedGear, 'isami gi?')
  assert.equal(imported.find((record) => record.name === 'Adhi S' && record.gear === 'Century hand-guard').purchased, 'TRUE')
  for (const { id, ...record } of imported) {
    assert.ok(id)
    assert.deepEqual(validateGearRecord(record), record)
    assert.equal(record.beltRank, '')
    assert.equal(record.beltSize, '')
  }
})

test('new gear record copies only the name without linking or mutating the roster', () => {
  const student = { id: 'student-1', name: 'Test Student', currentBelt: 'White Belt', beltSize: '00', nextBeltStock: { value: 'yes' } }
  const original = structuredClone(student)
  const record = newGearRecord(student)
  assert.notEqual(record.id, student.id)
  assert.equal(record.name, student.name)
  assert.equal(record.beltSize, '')
  assert.equal(record.beltRank, '')
  assert.equal(record.gear, '')
  assert.equal(record.purchased, '')
  record.beltRank = 'Blue Belt'
  record.beltSize = '1'
  assert.deepEqual(student, original)
  assert.equal('nextBeltStock' in record, false)
})

test('gear validation requires a name and preserves unknown flags and leading zero sizes', () => {
  const record = { ...newGearRecord({ name: ' Test ' }), beltSize: '0000' }
  const cleaned = validateGearRecord(record)
  assert.equal(cleaned.name, 'Test')
  assert.equal(cleaned.beltSize, '0000')
  assert.equal(cleaned.gifted, '')
  assert.throws(() => validateGearRecord({ ...record, name: ' ' }), /Enter a name/)
  assert.throws(() => validateGearRecord({ ...record, purchased: 'maybe' }), /Choose/)
  assert.throws(() => validateGearRecord({ ...record, gear: 'a'.repeat(3001) }), /3000/)
})
