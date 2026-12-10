import { beltLevels, getNextBelt, getNextBeltStock } from '../data/belts.js'

export function prepareReceipt(students, order, orderedDate, deliveredDate) {
  const validDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
  if (!validDate(orderedDate) || !validDate(deliveredDate)) throw new Error('Enter both order and delivery dates.')
  if (deliveredDate < orderedDate) throw new Error('Delivery date cannot be before the order date.')
  const updated = receiveOrder(students, order)
  const members = order.students.map(({ id }) => students.find((student) => student.id === id))
  if (members.some((student) => getNextBeltStock(student) !== 'no')) {
    throw new Error('This order has already changed or been received. Check the updated list.')
  }
  return {
    students: updated,
    record: {
      belt: order.belt,
      size: order.size,
      quantity: members.length,
      students: members.map(({ id, name }) => ({ id, name })),
      orderedDate,
      deliveredDate,
      status: 'received',
    },
  }
}

export function receiveOrder(students, order) {
  const ids = new Set(order.students.map((student) => student.id))
  if (!ids.size || !order.belt) throw new Error('This order is empty. Refresh the list.')
  for (const id of ids) {
    const student = students.find((entry) => entry.id === id)
    if (!student || getNextBelt(student.currentBelt) !== order.belt
      || String(student.beltSize ?? '') !== order.size
      || !['no', 'yes'].includes(getNextBeltStock(student))) {
      throw new Error('This order changed. Please check the updated list and try again.')
    }
  }
  return students.map((student) => ids.has(student.id)
    ? { ...student, nextBeltStock: { belt: order.belt, size: order.size, value: 'yes' } }
    : student)
}

export function buildOrderingList(students) {
  const groups = new Map()
  for (const student of students) {
    if (getNextBeltStock(student) !== 'no') continue
    const belt = getNextBelt(student.currentBelt)
    const size = String(student.beltSize ?? '')
    const key = JSON.stringify([belt, size])
    if (!groups.has(key)) groups.set(key, { key, belt, size, students: [], quantity: 0 })
    const group = groups.get(key)
    group.students.push({ id: student.id, name: student.name })
    group.quantity += 1
  }
  return [...groups.values()].map((group) => ({
    ...group,
    students: group.students.sort((a, b) => a.name.localeCompare(b.name, 'en', { ignorePunctuation: true, sensitivity: 'base' })),
  })).sort((a, b) => {
    const rank = beltLevels.findIndex((belt) => belt.label === a.belt) - beltLevels.findIndex((belt) => belt.label === b.belt)
    if (rank) return rank
    if (!a.size) return b.size ? 1 : 0
    if (!b.size) return -1
    return a.size.localeCompare(b.size, 'en', { numeric: true })
  })
}
