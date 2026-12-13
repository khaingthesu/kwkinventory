export const beltLevels = [
  { label: 'White Belt (12th Kyu)', colors: ['#ffffff'] },
  { label: 'White/Blue Belt (11th Kyu)', colors: ['#ffffff', '#317db6'] },
  { label: 'Blue Belt (10th Kyu)', colors: ['#317db6'] },
  { label: 'Blue/Yellow Belt (9th Kyu)', colors: ['#317db6', '#f5d344'] },
  { label: 'Yellow Belt (8th Kyu)', colors: ['#f5d344'] },
  { label: 'Yellow/Orange Belt (7th Kyu)', colors: ['#f5d344', '#ff972c'] },
  { label: 'Orange Belt (6th Kyu)', colors: ['#ff972c'] },
  { label: 'Orange/Green Belt (5th Kyu)', colors: ['#ff972c', '#246c35'] },
  { label: 'Green Belt (4th Kyu)', colors: ['#246c35'] },
  { label: 'Green/Brown Belt (3rd Kyu)', colors: ['#246c35', '#a56130'] },
  { label: 'Brown Belt (2nd Kyu)', colors: ['#a56130'] },
  { label: 'Brown/Black Belt (1st Kyu)', colors: ['#a56130', '#222222'] },
  { label: 'Shodan (1st Degree Black Belt)', colors: ['#222222'], degree: 1 },
  { label: 'Nidan (2nd Degree Black Belt)', colors: ['#222222'], degree: 2 },
  { label: 'Sandan (3rd Degree Black Belt)', colors: ['#222222'], degree: 3 },
  { label: 'Yondan (4th Degree Black Belt)', colors: ['#222222'], degree: 4 },
  { label: 'Godan (5th Degree Black Belt)', colors: ['#222222'], degree: 5 },
  { label: 'Rokkudan (6th Degree Black Belt)', colors: ['#222222'], degree: 6 },
]

export const separatePrograms = ['Tiny Tiger', 'Ninja Skill']

export const juniorBeltLevels = [
  { label: 'White Belt', colors: ['#ffffff'] },
  ...['Yellow', 'Orange', 'Green', 'Brown'].map((color, index) => ({
    label: `White/${color} Belt`, colors: ['#ffffff', ['#f5d344', '#ff972c', '#246c35', '#a56130'][index]],
  })),
  ...['Yellow', 'Orange', 'Green', 'Brown'].map((color, index) => ({
    label: `White/Double ${color} Belt`, colors: ['#ffffff', ['#f5d344', '#ff972c', '#246c35', '#a56130'][index]], double: true,
  })),
]

export function getProgramGroup(program = '') {
  return separatePrograms.find((name) => name.toLowerCase() === program.trim().toLowerCase()) || 'Existing programs'
}

export function getBeltLevels(program) {
  return getProgramGroup(program) === 'Existing programs' ? beltLevels : juniorBeltLevels
}

function normalizeBelt(value) {
  return value.toLowerCase().split('(')[0].replace(/\bbelt\b/g, '').replace(/\s+/g, '').trim()
}

export function getNextBelt(value = '', program) {
  const levels = getBeltLevels(program)
  if (levels === beltLevels && normalizeBelt(value) === 'yellow/doubleorange') return 'Yellow/Orange Belt (7th Kyu)'
  const index = levels.findIndex((belt) => normalizeBelt(belt.label) === normalizeBelt(value))
  return index >= 0 ? levels[index + 1]?.label || null : null
}

export function getPreviousBelt(value = '', program) {
  const levels = getBeltLevels(program)
  const index = levels.findIndex((belt) => normalizeBelt(belt.label) === normalizeBelt(value))
  return index > 0 ? levels[index - 1].label : null
}

// Rank of a belt in the official progression (White = 0, Shodan highest).
// Unknown or unset belts sort after every known belt.
export function getBeltRank(value = '', program) {
  const levels = getBeltLevels(program)
  const index = levels.findIndex((belt) => normalizeBelt(belt.label) === normalizeBelt(value))
  return index >= 0 ? index : levels.length
}

export function getNextBeltStock(student) {
  const stock = student.nextBeltStock
  const nextBelt = getNextBelt(student.currentBelt, student.program)
  return nextBelt && stock?.belt === nextBelt && stock.size === String(student.beltSize ?? '')
    && ['yes', 'no'].includes(stock.value) ? stock.value : ''
}

// Black belt with `degree` gold stripes evenly spaced across the swatch.
// 1st degree shows one stripe, 2nd two, and so on, left to right.
function danStyle(degree) {
  const belt = '#222222'
  const stripe = '#f5d344'
  const stripeWidth = 7 // percent of the swatch width per stripe
  const slot = 100 / degree
  const stops = []
  let cursor = 0
  for (let i = 0; i < degree; i += 1) {
    const start = i * slot + (slot - stripeWidth) / 2
    const end = start + stripeWidth
    stops.push(`${belt} ${cursor}% ${start}%`, `${stripe} ${start}% ${end}%`)
    cursor = end
  }
  stops.push(`${belt} ${cursor}% 100%`)
  return { background: `linear-gradient(to right, ${stops.join(', ')})` }
}

export function getBeltStyle(value = '') {
  const normalized = normalizeBelt(value).replace('yellow/doubleorange', 'yellow/orange')
  const level = [...beltLevels, ...juniorBeltLevels].find((belt) => normalizeBelt(belt.label) === normalized)
  if (!level) return null
  if (level.degree) return danStyle(level.degree)
  if (level.double) return { background: `linear-gradient(to bottom, #ffffff 0 20%, ${level.colors[1]} 20% 40%, #ffffff 40% 60%, ${level.colors[1]} 60% 80%, #ffffff 80%)` }
  if (level.colors.length === 1) return { background: level.colors[0] }
  return { background: `linear-gradient(to bottom, ${level.colors[0]} 0 50%, ${level.colors[1]} 50% 100%)` }
}
