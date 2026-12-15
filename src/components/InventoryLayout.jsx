import { doc, onSnapshot, runTransaction } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { Alert, Button } from 'react-bootstrap'
import { Outlet } from 'react-router-dom'
import { db } from '../../firebase.js'
import { getProgramGroup, getNextBelt, getNextBeltStock } from '../data/belts.js'
import { applyInitialBelts, applyInitialBeltSizes, applyNewStudents, students as initialStudents, seedBatches } from '../data/students.js'
import { buildInventory, initialInventory, inventoryBelts, inventorySizes } from '../data/unlabelledBelts.js'
import { receiveBeltForStudent, undoReceivedRecord } from '../lib/ordering.js'
import { changePromotion } from '../lib/promotions.js'
import { createLabelTask } from '../lib/labelling.js'
import { studentSignupGearRecord, validateGearRecord } from '../lib/gearLog.js'
import { addStudentToRoster, clearPostpone, resetBeltStockMarks, setPostpone, sortStudents, updateNextBeltStock, updateStudentInRoster } from '../lib/roster.js'

const rosterRef = doc(db, 'rosters', 'main')
const unlabelledRef = doc(db, 'inventory', 'unlabelled')

function InventoryLayout() {
const [students, setStudents] = useState(null)
const [unlabelled, setUnlabelled] = useState(null)
const [error, setError] = useState('')
const [attempt, setAttempt] = useState(0)

useEffect(() => {
let active = true
let unsubscribe = () => {}
let unsubscribeInventory = () => {}
async function connect() {
    try {
    // Seed once. An empty saved roster must stay empty after removals.
    await runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(rosterRef)
        if (!snapshot.exists()) {
        transaction.set(rosterRef, { students: initialStudents, appliedBatches: seedBatches.map((batch) => batch.id) })
        } else {
        const saved = snapshot.data().students
        const savedBatches = snapshot.data().appliedBatches || []
        const added = applyNewStudents(saved, savedBatches)
        const updated = applyInitialBeltSizes(applyInitialBelts(added.roster))
        const studentsChanged = updated.length !== saved.length
            || updated.some((student, index) => student !== saved[index])
        const batchesChanged = added.appliedBatches.length !== savedBatches.length
        if (studentsChanged || batchesChanged) {
            transaction.update(rosterRef, { students: updated, appliedBatches: added.appliedBatches })
        }
        }
    })
    // Seed the loose-belt inventory once; later edits must stay as saved.
    await runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(unlabelledRef)
        if (!snapshot.exists()) transaction.set(unlabelledRef, { counts: initialInventory })
    })
    if (!active) return
    unsubscribe = onSnapshot(rosterRef, (snapshot) => {
        if (!snapshot.exists()) {
        setError('The roster could not be found. Please reload to reconnect.')
        return
        }
        setStudents(sortStudents(snapshot.data().students))
        setError('')
    }, () => setError('Unable to load students. Check your connection and make sure the latest Firestore rules are published.'))
    unsubscribeInventory = onSnapshot(unlabelledRef, (snapshot) => {
        setUnlabelled(buildInventory(snapshot.exists() ? snapshot.data().counts : {}))
    }, () => setError('Unable to load the loose-belt inventory. Check your connection and publish the latest Firestore rules.'))
    } catch {
    if (active) setError('Unable to load students. Check your connection and make sure the latest Firestore rules are published.')
    }
}
connect()
return () => { active = false; unsubscribe(); unsubscribeInventory() }
}, [attempt])

async function addStudent(name, program, currentBelt, beltSize, gearDetails = {}) {
const id = crypto.randomUUID()
return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(rosterRef)
    if (!snapshot.exists()) throw new Error('The roster is unavailable. Reload and try again.')
    const updated = addStudentToRoster(snapshot.data().students, { id, name, program, currentBelt, beltSize })
    const student = updated.find((entry) => entry.id === id)
    const gearRecord = studentSignupGearRecord(student, gearDetails)
    transaction.update(rosterRef, { students: updated })
    transaction.set(doc(db, 'gearRecords', gearRecord.id), { ...validateGearRecord(gearRecord), version: gearRecord.version })
    return { student, gearRecord }
})
}

async function updateStudent(id, changes) {
await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(rosterRef)
    if (!snapshot.exists()) throw new Error('The roster is unavailable. Reload and try again.')
    const updated = updateStudentInRoster(snapshot.data().students, id, changes)
    transaction.update(rosterRef, { students: updated })
})
}

async function removeStudent(id) {
await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(rosterRef)
    if (!snapshot.exists()) throw new Error('The roster is unavailable. Reload and try again.')
    transaction.update(rosterRef, { students: snapshot.data().students.filter((student) => student.id !== id) })
})
}

async function saveNextBeltStock(id, belt, size, value) {
await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(rosterRef)
    if (!snapshot.exists()) throw new Error('The roster is unavailable. Reload and try again.')
    const updated = updateNextBeltStock(snapshot.data().students, id, belt, size, value)
    transaction.update(rosterRef, { students: updated })
})
}

async function resetAllBeltStock(programGroup) {
await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(rosterRef)
    if (!snapshot.exists()) throw new Error('The roster is unavailable. Reload and try again.')
    transaction.update(rosterRef, { students: snapshot.data().students.map((student) => getProgramGroup(student.program) === programGroup ? resetBeltStockMarks([student])[0] : student) })
})
}

async function savePromotion(id, expected, action, checked) {
const version = crypto.randomUUID()
await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(rosterRef)
    if (!snapshot.exists()) throw new Error('The roster is unavailable. Reload and try again.')
    const updated = changePromotion(snapshot.data().students, id, expected, action, checked, version)
    transaction.update(rosterRef, { students: updated })
})
}

async function saveUnlabelledCount(belt, size, count) {
if (!inventoryBelts.includes(belt) || !inventorySizes.includes(Number(size))) {
    throw new Error('Unknown belt or size.')
}
const value = Math.floor(Number(count))
if (!Number.isFinite(value) || value < 0 || value > 999) {
    throw new Error('Enter a whole number from 0 to 999.')
}
await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(unlabelledRef)
    const counts = snapshot.exists() ? { ...snapshot.data().counts } : {}
    counts[belt] = { ...counts[belt], [size]: value }
    if (snapshot.exists()) transaction.update(unlabelledRef, { counts })
    else transaction.set(unlabelledRef, { counts })
})
}

// Postpones a student's next-belt order with a note, or edits the note.
// The hold is sticky until released, so the student stays off the active list.
async function postponeOrder(id, belt, size, note) {
const date = new Date().toISOString().slice(0, 10)
await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(rosterRef)
    if (!snapshot.exists()) throw new Error('The roster is unavailable. Reload and try again.')
    const updated = setPostpone(snapshot.data().students, id, belt, size, note, date)
    transaction.update(rosterRef, { students: updated })
})
}

// Releases a postponed student back onto the active ordering list.
async function releaseOrder(id) {
await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(rosterRef)
    if (!snapshot.exists()) throw new Error('The roster is unavailable. Reload and try again.')
    const updated = clearPostpone(snapshot.data().students, id)
    transaction.update(rosterRef, { students: updated })
})
}

// Decrements a loose belt by one. When studentId is given, also marks that
// student's next-belt stock "Yes" (belt ready). Both writes share one transaction.
async function assignUnlabelledBelt(belt, size, studentId) {
const labelTaskRef = studentId ? doc(db, 'labelTasks', crypto.randomUUID()) : null
if (!inventoryBelts.includes(belt) || !inventorySizes.includes(Number(size))) {
    throw new Error('Unknown belt or size.')
}
await runTransaction(db, async (transaction) => {
    // All reads must come before any writes in a Firestore transaction.
    const inventorySnap = await transaction.get(unlabelledRef)
    const rosterSnap = studentId ? await transaction.get(rosterRef) : null
    const counts = inventorySnap.exists() ? { ...inventorySnap.data().counts } : {}
    const current = Math.floor(Number(counts[belt]?.[size] ?? 0)) || 0
    if (current <= 0) throw new Error('No belts of this size left to assign.')
    counts[belt] = { ...counts[belt], [size]: current - 1 }

    if (studentId) {
    if (!rosterSnap.exists()) throw new Error('The roster is unavailable. Reload and try again.')
    const roster = rosterSnap.data().students
    const student = roster.find((entry) => entry.id === studentId)
    if (!student) throw new Error('That student was removed. Refresh and try again.')
    if (getNextBeltStock(student) === 'yes') {
        throw new Error('This student’s next belt is already in stock. Choose another student.')
    }
    const nextBelt = getNextBelt(student.currentBelt, student.program)
    if (nextBelt !== belt || String(student.beltSize ?? '') !== String(size)) {
        throw new Error('This student no longer needs that belt. Refresh and try again.')
    }
    const updatedRoster = updateNextBeltStock(roster, studentId, nextBelt, String(size), 'yes')
    transaction.update(rosterRef, { students: updatedRoster })
    transaction.set(labelTaskRef, createLabelTask(student, belt, size))
    }

    if (inventorySnap.exists()) transaction.update(unlabelledRef, { counts })
    else transaction.set(unlabelledRef, { counts })
})
}

// Receives one belt for a waiting student: marks their stock "yes" and writes
// a single-belt history record stamped with today (the day Received was tapped).
async function receiveBelt(belt, size, studentId) {
const receivedDate = new Date().toISOString().slice(0, 10)
const receiptRef = doc(db, 'orders', crypto.randomUUID())
await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(rosterRef)
    if (!snapshot.exists()) throw new Error('The roster is unavailable. Reload and try again.')
    const receipt = receiveBeltForStudent(snapshot.data().students, belt, size, studentId, receivedDate)
    transaction.update(rosterRef, { students: receipt.students })
    transaction.set(receiptRef, receipt.record)
})
}

// Undoes a received record: deletes the history entry and, when it had set a
// student's stock to "yes" for their still-current next belt, restores them to
// the ordering list (stock "no"). Both writes share one transaction.
async function undoReceived(recordId) {
const receiptRef = doc(db, 'orders', recordId)
await runTransaction(db, async (transaction) => {
    const orderSnap = await transaction.get(receiptRef)
    if (!orderSnap.exists()) throw new Error('This record was already removed. Refresh the list.')
    const record = orderSnap.data()
    const rosterSnap = await transaction.get(rosterRef)
    if (rosterSnap.exists()) {
    const updated = undoReceivedRecord(rosterSnap.data().students, record)
    transaction.update(rosterRef, { students: updated })
    }
    transaction.delete(receiptRef)
})
}

// Receives one belt into loose stock (a student quit, so it goes to the
// Unlabelled tab). Bumps that belt/size count by one; no history record and
// no roster change, so any still-waiting students stay on the order list.
async function stockReceivedBelt(belt, size) {
if (!inventoryBelts.includes(belt) || !inventorySizes.includes(Number(size))) {
    throw new Error('This belt or size is not tracked in the Unlabelled inventory.')
}
await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(unlabelledRef)
    const counts = snapshot.exists() ? { ...snapshot.data().counts } : {}
    const current = Math.floor(Number(counts[belt]?.[size] ?? 0)) || 0
    counts[belt] = { ...counts[belt], [size]: current + 1 }
    if (snapshot.exists()) transaction.update(unlabelledRef, { counts })
    else transaction.set(unlabelledRef, { counts })
})
}

if (error) return <Alert variant="danger" role="alert">{error} <Button variant="outline-danger" size="sm" onClick={() => {
setError('')
setStudents(null)
setUnlabelled(null)
setAttempt((value) => value + 1)
}}>Retry</Button></Alert>
if (students === null || unlabelled === null) return <p role="status">Loading students…</p>
return <Outlet context={{ students, unlabelled, addStudent, updateStudent, removeStudent, saveNextBeltStock, resetAllBeltStock, receiveBelt, stockReceivedBelt, undoReceived, savePromotion, saveUnlabelledCount, assignUnlabelledBelt, postponeOrder, releaseOrder }} />
}

export default InventoryLayout
