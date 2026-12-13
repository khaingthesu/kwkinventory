import { getNextBeltStock } from './belts.js'

// Sizes tracked for every belt level in the dojo's unassigned inventory.
export const inventorySizes = [1, 2, 3, 4, 5, 6, 7]

// Loose (unassigned) belt inventory is tracked only for the kyu belts below,
// in rank order up to Brown/Black. White 12th Kyu and the dan ranks are excluded.
export const inventoryBelts = [
  'White/Blue Belt (11th Kyu)',
  'Blue Belt (10th Kyu)',
  'Blue/Yellow Belt (9th Kyu)',
  'Yellow Belt (8th Kyu)',
  'Yellow/Orange Belt (7th Kyu)',
  'Orange Belt (6th Kyu)',
  'Orange/Green Belt (5th Kyu)',
  'Green Belt (4th Kyu)',
  'Green/Brown Belt (3rd Kyu)',
  'Brown Belt (2nd Kyu)',
  'Brown/Black Belt (1st Kyu)',
]

// Initial counts of unlabelled (unassigned) belts, counted in the dojo.
// Keyed by belt label, then by size. Any belt or size not listed starts at 0.
// These values come from the dojo's December 2026 physical count.
const initialCounts = {
  'White/Blue Belt (11th Kyu)': { 3: 3, 5: 1, 6: 1, 7: 1 },
  'Blue Belt (10th Kyu)': { 1: 1 },
  'Blue/Yellow Belt (9th Kyu)': { 1: 1, 2: 2, 5: 1 },
  'Yellow/Orange Belt (7th Kyu)': { 3: 1 },
  'Orange Belt (6th Kyu)': { 5: 2 },
  'Orange/Green Belt (5th Kyu)': { 3: 1 },
  'Green Belt (4th Kyu)': { 1: 1, 7: 2 },
  'Green/Brown Belt (3rd Kyu)': { 1: 2, 4: 4 },
  'Brown Belt (2nd Kyu)': { 7: 1 },
  'Brown/Black Belt (1st Kyu)': { 2: 2, 3: 4 },
}

// Students waiting for this exact belt and size: those whose NEXT belt (the belt
// they will be promoted into) is `belt` and whose belt size matches `size`.
// Exclude students with no size or whose next belt is already in stock.
export function studentsNeedingBelt(students, belt, size, getNextBeltFor) {
  const target = String(size)
  return students.filter((student) => {
    const studentSize = String(student.beltSize ?? '').trim()
    if (!studentSize) return false
    return getNextBeltFor(student.currentBelt, student.program) === belt && studentSize === target
      && getNextBeltStock(student) !== 'yes'
  })
}

// Builds the inventory grid: each tracked belt, every size 1-7, as a number.
// `saved` is the stored map (belt label -> { size -> count }); missing cells are 0.
export function buildInventory(saved = {}) {
  return inventoryBelts.map((belt) => ({
    belt,
    counts: inventorySizes.map((size) => {
      const value = saved[belt]?.[size]
      return { size, count: Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0 }
    }),
  }))
}

// The seed map written when no inventory document exists yet.
export const initialInventory = Object.fromEntries(
  Object.entries(initialCounts).map(([belt, sizes]) => [
    belt,
    Object.fromEntries(inventorySizes.map((size) => [size, Number(sizes[size]) || 0])),
  ]),
)
