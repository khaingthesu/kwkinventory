import { collection, doc, runTransaction } from 'firebase/firestore'
import { db } from '../../firebase.js'
import initialRecords from '../data/gearLog.json'
import { validateGearRecord } from './gearLog.js'

export const gearLogRef = collection(db, 'gearRecords')
const importRef = doc(db, 'gearImports', 'initial-v1')

// One atomic import, including its marker, prevents repeat imports on later visits.
export async function initializeGearLog() {
  await runTransaction(db, async (transaction) => {
    const marker = await transaction.get(importRef)
    if (marker.exists()) return
    for (const { id, ...record } of initialRecords) {
      transaction.set(doc(gearLogRef, id), { ...record, version: 1 })
    }
    transaction.set(importRef, { imported: true })
  })
}

export async function saveGearRecord(record) {
  const clean = validateGearRecord(record)
  await initializeGearLog()
  const ref = doc(gearLogRef, record.id)
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(ref)
    const version = snapshot.exists() ? snapshot.data().version : 0
    if (version !== (record.version || 0)) {
      throw new Error('This record changed in another session. Close and reopen it to edit the latest version.')
    }
    transaction.set(ref, { ...clean, version: version + 1 })
  })
}
