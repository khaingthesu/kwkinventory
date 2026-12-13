import { getNextBelt, getNextBeltStock, getPreviousBelt } from '../data/belts.js'

export function getPromotion(student) {
  const saved = student.promotion
  if (saved && !saved.promoted && student.currentBelt === saved.from) return saved
  return { version: saved?.version || '', from: student.currentBelt || '', to: getNextBelt(student.currentBelt, student.program) || '', ready: false, emailSent: false, promoted: false }
}

export function changePromotion(students, id, expected, action, checked, version) {
  const student = students.find((entry) => entry.id === id)
  if (!student) throw new Error('This student was removed.')
  const previous = getPromotion(student)
  if (previous.version !== expected.version || previous.from !== expected.from || previous.to !== expected.to) {
    throw new Error('This student changed. Review the row and try again.')
  }
  const promotion = { ...previous, version }
  const updated = { ...student, promotion }
  if (action === 'emailSent') {
    if (!checked) return students
    if (!previous.to) throw new Error('No next belt level is defined for this student.')
    updated.currentBelt = previous.to
    delete updated.nextBeltStock
    delete updated.orderPostponed
    updated.promotion = {
      version, from: updated.currentBelt, to: getNextBelt(updated.currentBelt, updated.program) || '', ready: false, emailSent: false, promoted: false,
      undo: { from: student.currentBelt, stock: student.nextBeltStock || null, postponed: student.orderPostponed || null },
    }
  } else if (action === 'undo') {
    const lowerBelt = getPreviousBelt(student.currentBelt, student.program)
    if (!lowerBelt) throw new Error('No lower belt level is defined for this student.')
    updated.currentBelt = lowerBelt
    delete updated.nextBeltStock
    delete updated.orderPostponed
    const size = String(student.beltSize ?? '')
    if (previous.undo?.from === lowerBelt) {
      if (previous.undo.stock?.size === size) updated.nextBeltStock = { ...previous.undo.stock }
      if (previous.undo.postponed?.size === size) updated.orderPostponed = { ...previous.undo.postponed }
    }
    updated.promotion = { version, from: updated.currentBelt, to: getNextBelt(updated.currentBelt, updated.program) || '', ready: false, emailSent: false, promoted: false }
  } else if (action === 'next') {
    if (!previous.promoted || !getNextBelt(student.currentBelt, student.program)) throw new Error('No next promotion is available.')
    updated.promotion = { version, from: student.currentBelt, to: getNextBelt(student.currentBelt, student.program), ready: false, emailSent: false, promoted: false }
  } else if (action === 'ready') {
    if (action === 'ready' && previous.promoted) throw new Error('Undo the promotion before changing readiness.')
    promotion[action] = Boolean(checked)
  } else if (action === 'promoted') {
    if (checked && !previous.promoted) {
      if (!previous.to) throw new Error('No next belt level is defined for this student.')
      if (action === 'promoted' && !previous.ready) throw new Error('Mark the student ready before promoting.')
      promotion.previousStock = getNextBeltStock(student) ? { ...student.nextBeltStock } : null
      promotion.promoted = true
      updated.currentBelt = previous.to
      delete updated.nextBeltStock
    } else if (!checked && previous.promoted) {
      promotion.promoted = false
      updated.currentBelt = previous.from
      delete updated.nextBeltStock
      if (promotion.previousStock && promotion.previousStock.size === String(student.beltSize ?? '')) {
        updated.nextBeltStock = { ...promotion.previousStock }
      }
    }
  } else throw new Error('Unknown promotion action.')
  return students.map((entry) => entry.id === id ? updated : entry)
}
