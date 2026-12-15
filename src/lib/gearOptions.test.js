import assert from 'node:assert/strict'
import test from 'node:test'
import { formatGear, parseGear } from './gearOptions.js'

test('recognizes basic legacy gear while retaining uncertain and specialized descriptions', () => {
  assert.deepEqual(parseGear('gi, shin,hand-guard, HW gi, tonfa'), {
    selected: ['Gi', 'Shin guard', 'Hand guard', 'Heavy weight gi', 'Tonfas'], swag: '', other: '',
  })
  const original = 'gi, (need to give shin and hand guard)'
  assert.equal(parseGear(original).other, original)
  assert.equal(parseGear('isami gi, red bag').other, 'isami gi\nred bag')
})

test('custom swag and arbitrary multiline Other text survive saving and reopening', () => {
  const details = {
    selected: ['Gi', 'Gym bag'],
    swag: 'T-shirt (blue), XL\nNotebook',
    other: 'Special item, size 2\nGi\nSwag: leave this note intact\nOther:\nMore details',
  }
  assert.deepEqual(parseGear(formatGear(details)), details)
})

test('clearing all gear produces an empty record', () => {
  assert.equal(formatGear({ selected: [], swag: '', other: '' }), '')
  assert.deepEqual(parseGear(''), { selected: [], swag: '', other: '' })
})
