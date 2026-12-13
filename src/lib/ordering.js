import { getBeltRank, getProgramGroup, getNextBelt, getNextBeltStock } from '../data/belts.js'

const isIsoDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value

// Receives one belt and credits it to any student you choose (not only the
// waiting ones). Always writes a single-belt history record stamped with the
// received date. Marks that student's next-belt stock "yes" ONLY when this belt
// really is their next belt at this size; otherwise the roster is left as-is,
// so an arbitrary choice just records history without changing anyone's state.
export function receiveBeltForStudent(students, belt, size, studentId, receivedDate) {
  if (!belt) throw new Error('This order is empty. Refresh the list.')
  if (!isIsoDay(receivedDate)) throw new Error('A valid received date is required.')
  const student = students.find((entry) => entry.id === studentId)
  if (!student) throw new Error('That student was removed. Refresh and try again.')
  const matchesNext = getNextBelt(student.currentBelt, student.program) === belt
    && String(student.beltSize ?? '') === size
  const updated = matchesNext
    ? students.map((entry) => entry.id === studentId
      ? { ...entry, nextBeltStock: { belt, size, value: 'yes' } }
      : entry)
    : students
  return {
    students: updated,
    record: {
      belt,
      size,
      quantity: 1,
      students: [{ id: student.id, name: student.name }],
      receivedDate,
      status: 'received',
      // Records whether receiving set this student's stock to "yes", so an undo
      // knows to restore them to the ordering list (set stock back to "no").
      setStockYes: matchesNext,
    },
  }
}

// Reverses a received record: returns the roster with each affected student's
// stock set back to "no" (so they return to the ordering list), but only when
// the record set their stock to yes AND that belt is still their current next
// belt at the recorded size. Records that only logged history leave stock alone.
export function undoReceivedRecord(students, record) {
  const restore = record.setStockYes !== false // undefined (old records) -> try to restore
  if (!restore) return students
  const ids = new Set((record.students || []).map((entry) => entry.id))
  return students.map((student) => {
    if (!ids.has(student.id)) return student
    if (getNextBelt(student.currentBelt, student.program) !== record.belt
      || String(student.beltSize ?? '') !== record.size) return student
    return { ...student, nextBeltStock: { belt: record.belt, size: record.size, value: 'no' } }
  })
}

// A student's postpone hold, valid only while it matches their current next
// belt and size (same guard pattern as getNextBeltStock). A belt/size change
// clears it automatically, so a stale hold never silently suppresses an order.
export function getPostpone(student) {
  const hold = student.orderPostponed
  const belt = getNextBelt(student.currentBelt, student.program)
  if (hold && belt && hold.belt === belt && hold.size === String(student.beltSize ?? '')) return hold
  return null
}

export function isPostponed(student) {
  return getPostpone(student) !== null
}

export function formatOrderEmail(orders) {
  const headers = ['Belt rank', 'Size', 'Count']
  const rows = orders.map((order) => [
    order.belt.replace(/\s*\(\d+(?:st|nd|rd|th) Kyu\)/gi, '').trim(),
    order.size || 'Size needed',
    String(order.quantity),
  ])
  const widths = headers.map((header, index) => Math.max(header.length, ...rows.map((row) => row[index].length)))
  const formatRow = (row) => row.map((cell, index) => cell.padEnd(widths[index])).join(' | ').trimEnd()
  return [formatRow(headers), widths.map((width) => '-'.repeat(width)).join('-+-'), ...rows.map(formatRow)].join('\n')
}

export function buildOrderingList(students) {
  const groups = new Map()
  for (const student of students) {
    if (getNextBeltStock(student) !== 'no') continue
    if (isPostponed(student)) continue
    const belt = getNextBelt(student.currentBelt, student.program)
    const size = String(student.beltSize ?? '')
    const program = getProgramGroup(student.program)
    const key = JSON.stringify([program, belt, size])
    if (!groups.has(key)) groups.set(key, { key, program, belt, size, students: [], quantity: 0 })
    const group = groups.get(key)
    group.students.push({ id: student.id, name: student.name })
    group.quantity += 1
  }
  return [...groups.values()].map((group) => ({
    ...group,
    students: group.students.sort((a, b) => a.name.localeCompare(b.name, 'en', { ignorePunctuation: true, sensitivity: 'base' })),
  })).sort((a, b) => {
    const rank = getBeltRank(a.belt, a.program) - getBeltRank(b.belt, b.program)
    if (rank) return rank
    if (!a.size) return b.size ? 1 : 0
    if (!b.size) return -1
    return a.size.localeCompare(b.size, 'en', { numeric: true })
  })
}

// Postponed students, one row each, for the Ordering List's Postponed tab.
// Each carries the note and the belt/size the hold was placed on.
export function buildPostponedList(students) {
  return students
    .map((student) => {
      const hold = getPostpone(student)
      if (!hold) return null
      return {
        id: student.id,
        name: student.name,
        program: student.program,
        belt: hold.belt,
        size: hold.size,
        note: hold.note || '',
        date: hold.date || '',
      }
    })
    .filter(Boolean)
    .sort((a, b) => {
      const rank = getBeltRank(a.belt, a.program) - getBeltRank(b.belt, b.program)
      if (rank) return rank
      if (a.size !== b.size) {
        if (!a.size) return 1
        if (!b.size) return -1
        return a.size.localeCompare(b.size, 'en', { numeric: true })
      }
      return a.name.localeCompare(b.name, 'en', { ignorePunctuation: true, sensitivity: 'base' })
    })
}
