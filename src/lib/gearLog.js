export const gearFields = [
  ['name', 'Name', 120],
  ['beltRank', 'Belt rank', 80],
  ['beltSize', 'Belt size', 20],
  ['gear', 'Gear', 3000],
  ['promisedGear', "Gear we promised but aren't sure if student received", 3000],
  ['conference', 'Conference #', 120],
  ['purchased', 'Purchased', 5],
  ['gifted', 'Gifted', 5],
  ['misc', 'Misc', 3000],
]

// Preserve legacy values while showing only gear details in the UI.
export const visibleGearFields = gearFields.filter(([field]) => !['beltRank', 'beltSize', 'purchased', 'gifted'].includes(field))

export function groupGearRecords(records) {
  const students = new Map()
  for (const record of records) {
    const key = record.name.trim().replace(/\s+/g, ' ').toLowerCase()
    if (!students.has(key)) students.set(key, { key, name: record.name.trim(), conferences: new Map(), count: 0 })
    const student = students.get(key)
    const conference = record.conference.trim()
    const conferenceKey = conference.toLowerCase()
    if (!student.conferences.has(conferenceKey)) student.conferences.set(conferenceKey, {
      key: conferenceKey, label: conference || 'Not recorded', records: [],
    })
    student.conferences.get(conferenceKey).records.push(record)
    student.count += 1
  }
  const conferenceOrder = (key) => key === 'sign up' ? 0 : /^\d+$/.test(key) ? 1 : key === 'archive' ? 2 : key ? 3 : 4
  return [...students.values()].map((student) => ({
    ...student,
    conferences: [...student.conferences.values()].sort((a, b) =>
      conferenceOrder(a.key) - conferenceOrder(b.key) || a.key.localeCompare(b.key, 'en', { numeric: true })),
  })).sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base', ignorePunctuation: true }))
}

export function newGearRecord(student = {}) {
  return {
    ...Object.fromEntries(gearFields.map(([field]) => [field, ''])),
    id: crypto.randomUUID(),
    name: student.name || '',
  }
}

export function studentSignupGearRecord(student, gearDetails = {}) {
  return {
    ...newGearRecord(student),
    id: `signup-${student.id}`,
    beltRank: student.currentBelt || '',
    beltSize: student.beltSize || '',
    conference: 'sign up',
    gear: gearDetails.gear || '',
    promisedGear: gearDetails.promisedGear || '',
    misc: gearDetails.misc || '',
    version: 1,
  }
}

export function validateGearRecord(record) {
  const clean = Object.fromEntries(gearFields.map(([field, label, limit]) => {
    const value = String(record[field] ?? '').trim()
    if (value.length > limit) throw new Error(`${label} must be ${limit} characters or fewer.`)
    return [field, value]
  }))
  if (!clean.name) throw new Error('Enter a name for this gear record.')
  for (const field of ['purchased', 'gifted']) {
    if (!['', 'TRUE', 'FALSE'].includes(clean[field])) throw new Error('Choose Not recorded, Yes, or No.')
  }
  return clean
}
