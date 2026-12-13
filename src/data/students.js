import { getNextBelt } from './belts.js'

const juniorBasicNames = [
  'Joshua Namer',
  'Italo Rivero',
  'Crosby Pichulik',
  'Charles (Charlie) Hughes',
  'Matteo Martini',
  'Shivaan (Shivi) Singh',
  'Alice Namer',
  'Sammie Jacobs',
  'Ben Hendricks',
  'Eli Stopek',
  'Jack Rudnick',
  'Jules Gross',
  'Jack Tepperberg',
  'Celian Ansel',
  'Roo Pichulik',
  'Hunter Fales Jussel',
  'Konstantine Skaltsa',
  'Lina Zaman',
  'Remi Brave Cotter',
  'Leo Auspaker',
  'Remy Chen',
  '"Teddy" (Edward) Beltrametti Walker',
]

const beltAssignments = {
  'Celian Ansel': 'White/Blue Belt (11th Kyu)',
  'Roo Pichulik': 'White/Blue Belt (11th Kyu)',
  'Hunter Fales Jussel': 'White/Blue Belt (11th Kyu)',
  'Konstantine Skaltsa': 'Blue Belt (10th Kyu)',
  'Lina Zaman': 'Blue Belt (10th Kyu)',
  'Remi Brave Cotter': 'Blue Belt (10th Kyu)',
  'Leo Auspaker': 'Blue/Yellow Belt (9th Kyu)',
  'Remy Chen': 'Blue/Yellow Belt (9th Kyu)',
  '"Teddy" (Edward) Beltrametti Walker': 'Blue/Yellow Belt (9th Kyu)',
}

const beltSizes = {
  'Joshua Namer': '3',
  'Italo Rivero': '1',
  'Crosby Pichulik': '1',
  'Charles (Charlie) Hughes': '2',
  'Matteo Martini': '2',
  'Shivaan (Shivi) Singh': '1',
  'Alice Namer': '1',
  'Sammie Jacobs': '2',
  'Ben Hendricks': '1',
  'Eli Stopek': '1',
  'Jack Rudnick': '1',
  'Jules Gross': '1',
  'Jack Tepperberg': '',
  'Celian Ansel': '1',
  'Roo Pichulik': '2',
  'Hunter Fales Jussel': '4',
  'Konstantine Skaltsa': '2',
  'Lina Zaman': '2',
  'Remi Brave Cotter': '2',
  'Leo Auspaker': '2',
  'Remy Chen': '2',
  '"Teddy" (Edward) Beltrametti Walker': '2',
}

// Junior Black Belt Course roster: [name, current belt, belt size]
const juniorBlackBeltCourse = [
  ['Maksimilian Mladenovic', 'White/Blue Belt (11th Kyu)', '5'],
  ['Zachary Melamed', 'White/Blue Belt (11th Kyu)', '2'],
  ["Iggy (Finnegan) O'Connor", 'White/Blue Belt (11th Kyu)', '3'],
  ['Charlotte Alberici', 'Blue Belt (10th Kyu)', '2'],
  ['Gigi Browne', 'Blue Belt (10th Kyu)', '3'],
  ['Sofia Lopez', 'Blue/Yellow Belt (9th Kyu)', '2'],
  ['Max River', 'Blue/Yellow Belt (9th Kyu)', '2'],
  ['Caleb Robert', 'Blue/Yellow Belt (9th Kyu)', '3'],
  ['Oliver Grandhi', 'Blue/Yellow Belt (9th Kyu)', '2'],
  ['Ben Dennett', 'Blue/Yellow Belt (9th Kyu)', '2'],
  ['Maxine Weintraub Roeser', 'Yellow Belt (8th Kyu)', '3'],
  ['Sebastian Caplan', 'Yellow Belt (8th Kyu)', '4'],
  ['Leo Ananda', 'Yellow Belt (8th Kyu)', '4'],
  ['Kenzo Kim-Douglas', 'Yellow Belt (8th Kyu)', '2'],
  ['Arlin Tirosh', 'Yellow Belt (8th Kyu)', '1'],
  ['Isaac Raviv', 'Yellow Belt (8th Kyu)', '3'],
  ['Colin Mawani', 'Yellow/Orange Belt (7th Kyu)', '2'],
  ['Henry Garner', 'Yellow/Orange Belt (7th Kyu)', '2'],
  ['Kira Zhang', 'Yellow/Orange Belt (7th Kyu)', '2'],
  ['Nicolas Garcia Murphy', 'Yellow/Orange Belt (7th Kyu)', '2'],
  ['Alexandra Skaltsa', 'Yellow/Orange Belt (7th Kyu)', '3'],
  ['Arden Kopell', 'Orange Belt (6th Kyu)', '2'],
  ['Eddie Shankar', 'Orange Belt (6th Kyu)', '2'],
  ['Noelle Galland', 'Orange/Green Belt (5th Kyu)', '2'],
  ['Carlo Marconi', 'Green Belt (4th Kyu)', '2'],
  ['Tommaso Marconi', 'Green Belt (4th Kyu)', '4'],
  ['Archie McGrath', 'Green Belt (4th Kyu)', '2'],
  ['Claire Mawani', 'Green Belt (4th Kyu)', '2'],
  ['Jacob Volynsky', 'Green Belt (4th Kyu)', '3'],
  ['Conor Brown', 'Green Belt (4th Kyu)', '2'],
  ['Sloan Grandhi', 'Green Belt (4th Kyu)', '3'],
  ['Cian Chasan', 'Green Belt (4th Kyu)', '2'],
  ['Temujin Desmond', 'Green/Brown Belt (3rd Kyu)', '4'],
  ['Remy Petraske', 'Green/Brown Belt (3rd Kyu)', '3'],
  ['Jack Schretzman', 'Green/Brown Belt (3rd Kyu)', '3'],
  ['Isabel Steele', 'Green/Brown Belt (3rd Kyu)', '3'],
  ['Orly Petraske', 'Green/Brown Belt (3rd Kyu)', '4'],
  ['Maxwell Tepperberg', 'Green/Brown Belt (3rd Kyu)', '4'],
  ['Jai Singh', 'Green/Brown Belt (3rd Kyu)', '2'],
  ['Daphne Steele', 'Green/Brown Belt (3rd Kyu)', '3'],
  ['Arthur Poitevin', 'Green/Brown Belt (3rd Kyu)', '2'],
  ['Matthias Garcia Murphy', 'Brown Belt (2nd Kyu)', '3'],
  ['Ellis Glass', 'Brown Belt (2nd Kyu)', '4'],
  ['Sebastian "Sebbie" Heuser', 'Brown Belt (2nd Kyu)', '4'],
  ['Henry Babcock', 'Brown Belt (2nd Kyu)', '3'],
  ['Anders Douglass', 'Brown Belt (2nd Kyu)', '3'],
  ['Sivan Khot-Block', 'Brown Belt (2nd Kyu)', '4'],
  ['Harrison Alonzo', 'Brown Belt (2nd Kyu)', '4'],
  ['Jack Hughes', 'Brown Belt (2nd Kyu)', '3'],
  ['Jasper Levine', 'Brown/Black (1st Kyu)', '3'],
  ['Lucas Cordero-Dinnerman', 'Brown/Black (1st Kyu)', '4'],
  ['Lukas Gonsorcik', 'Brown/Black (1st Kyu)', '3'],
  ['Julien Lake-Lim', 'Brown/Black (1st Kyu)', '3'],
  ['Anna Snoddy', 'Brown/Black (1st Kyu)', '4'],
  ['Maya Mashiach', 'Brown/Black (1st Kyu)', '4'],
  ['Jane Grandhi', 'Brown/Black (1st Kyu)', '3'],
  ['Adhiraj (Adi) Singh', 'Brown/Black (1st Kyu)', '3'],
  ['Gabriel Celen', 'Brown/Black (1st Kyu)', '3'],
  ['Vivia Torres', 'Brown/Black (1st Kyu)', '4'],
  ['Bronya Achuthan', 'Brown/Black (1st Kyu)', '3'],
]

// Adult/Teen Basic Program roster: [name, current belt, belt size]
const adultTeenBasic = [
  ['Takahiro Friend', 'White Belt (12th Kyu)', '6'],
  ['Cherie Acierno', 'White Belt (12th Kyu)', '3'],
  ['Anjelika Rijvers', 'White Belt (12th Kyu)', ''],
  ['Jodie Wilson', 'White Belt (12th Kyu)', '5'],
  ['Renee Wong', 'White Belt (12th Kyu)', '3'],
  ['Erica Weintraub', 'White Belt (12th Kyu)', '4'],
  ['Ann Marie Healy', 'White Belt (12th Kyu)', '4'],
  ['Lindsey Hope Pearlman', 'White Belt (12th Kyu)', '4'],
  ['David Durand', 'White Belt (12th Kyu)', '6'],
  ['Terra Collier', 'White Belt (12th Kyu)', '4'],
  ['Steffi Harris', 'Yellow/Double Orange Belt', '4'],
]

// Adult/Teen BBC (Black Belt Course) roster: [name, current belt, belt size]
const adultTeenBBC = [
  ['Jessica Morrissey', 'Blue Belt (10th Kyu)', '6'],
  ['Siddharth Bhuptani', 'Blue Belt (10th Kyu)', '6'],
  ['Jamie Walsh', 'Blue Belt (10th Kyu)', '5'],
  ['Zifeng Zhuo', 'Blue Belt (10th Kyu)', '3'],
  ['Yanant Thinn', 'White/Blue Belt (11th Kyu)', '4'],
  ['Yasmina Zaidman', 'Blue/Yellow Belt (9th Kyu)', '5'],
  ['Steve Joseph', 'Blue/Yellow Belt (9th Kyu)', '6'],
  ['Arsenio Garcia-Fakih', 'Blue/Yellow Belt (9th Kyu)', '5'],
  ['Nicole Averescu', 'Yellow Belt (8th Kyu)', '6'],
  ['Lana Cao', 'Yellow Belt (8th Kyu)', '4'],
  ['Daniel Greenbaum', 'Yellow/Orange Belt (7th Kyu)', '6'],
  ['Anna Politski', 'Yellow/Orange Belt (7th Kyu)', '5'],
  ['Amalia Shapira', 'Orange Belt (6th Kyu)', '4'],
  ['Ben Laursen', 'Orange Belt (6th Kyu)', '3'],
  ['Estelle Xu', 'Orange Belt (6th Kyu)', '3'],
  ['Tu Lan', 'Orange/Green Belt (5th Kyu)', '6'],
  ['Sarah Watson', 'Orange/Green Belt (5th Kyu)', '4'],
  ['Michael Jin', 'Orange/Green Belt (5th Kyu)', '5'],
  ['Kristian Laursen', 'Orange/Green Belt (5th Kyu)', '5'],
  ['Laura Bang', 'Green/Brown Belt (3rd Kyu)', '5'],
  ['Sydney Linder', 'Green/Brown Belt (3rd Kyu)', '5'],
  ['KellyAnn Shaughnessy', 'Green/Brown Belt (3rd Kyu)', '5'],
  ['Drew Raphael', 'Green/Brown Belt (3rd Kyu)', '6'],
  ['Odin Maktal', 'Green/Brown Belt (3rd Kyu)', '2'],
  ['Leah Jones', 'Brown Belt (2nd Kyu)', '7'],
  ['Stefano Gesi', 'Brown Belt (2nd Kyu)', '6'],
  ['Steve Hudson', 'Brown Belt (2nd Kyu)', '7'],
  ['Mabel Byrne', 'Brown Belt (2nd Kyu)', '4'],
  ['Micah (Mike) Hallock', 'Brown Belt (2nd Kyu)', '6'],
  ['Finn McMichael-Kane', 'Brown Belt (2nd Kyu)', '4'],
  ['Alex Sloane', 'Brown Belt (2nd Kyu)', '5'],
  ['Talia Lamb', 'Brown/Black (1st Kyu)', '3'],
  ['Sophia Paparsenos', 'Brown/Black (1st Kyu)', '5'],
  ['Rachel James', 'Brown/Black (1st Kyu)', '4'],
  ['Shiho Mashiko', 'Brown/Black (1st Kyu)', '4'],
  ['Azlan Ali', 'Shodan (1st Degree Black Belt)', '5'],
  ['Deborah Crowell', 'Shodan (1st Degree Black Belt)', '4'],
  ['Khaing The Su', 'Shodan (1st Degree Black Belt)', '4'],
  ['Takafumi Mashiko', 'Shodan (1st Degree Black Belt)', '3'],
  ['Sarah Creider', 'Shodan (1st Degree Black Belt)', '5'],
  ['Mike Spyros', 'Shodan (1st Degree Black Belt)', '5'],
  ['Krista Vezain', 'Shodan (1st Degree Black Belt)', '5'],
  ['Nate Merchant', 'Shodan (1st Degree Black Belt)', '6'],
  ['Ciaran Byrne', 'Shodan (1st Degree Black Belt)', '5'],
  ['Ren Glass', 'Shodan (1st Degree Black Belt)', '5'],
  ['JP Hecht', 'Shodan (1st Degree Black Belt)', '5'],
  ['Erik Kardestuncer', 'Shodan (1st Degree Black Belt)', '6'],
  ['Zach Glass', 'Shodan (1st Degree Black Belt)', '7'],
  ['Bill Carroll', 'Shodan (1st Degree Black Belt)', '6'],
  ['Greg Kotis', 'Shodan (1st Degree Black Belt)', '6'],
  ['Charlie (Neil Charles) Doerr', 'Shodan (1st Degree Black Belt)', '2'],
  ['Max Chisling', 'Shodan (1st Degree Black Belt)', '4'],
  ['Lauren Sun', 'Shodan (1st Degree Black Belt)', '4'],
  ['Maria Chang', 'Sandan (3rd Degree Black Belt)', '4'],
  ['Tak Mashiko', 'Nidan (2nd Degree Black Belt)', '4'],
  ['Diane Bank', 'Yondan (4th Degree Black Belt)', '3'],
  ['Zelda Gay', 'Yondan (4th Degree Black Belt)', '5'],
  ['David Adams', 'Yondan (4th Degree Black Belt)', '6'],
  ['Michelle Gay', 'Rokkudan (6th Degree Black Belt)', '5'],
]

// Tiny Tiger roster: Belt 1 is White/Yellow in this program's progression.
const tinyTiger = [
  ['Francesca (Frankie) Butterfield', 'White Belt', '1'],
  ['Nina Doulamis', 'White Belt', '1'],
  ['Daniel Baldwin', 'White Belt', '1'],
  ['Harry Baxter', 'White Belt', '1'],
  ['Rylan Roche', 'White Belt', '1'],
  ['Aiden Zaman', 'White Belt', '1'],
  ['Milo Attardi-Nguyen', 'White Belt', '0'],
  ['Henry Greenhaus', 'White Belt', '1'],
  ['Theo Czebiniak', 'White Belt', '0'],
  ['Jack DeBolt Trygstad', 'White Belt', '0'],
  ['Sloane Hancock', 'White Belt', '0'],
  ['Owen Felder', 'White Belt', '1'],
  ['Theo Felder', 'White Belt', '1'],
  ['Alice Upham', 'White Belt', '0'],
  ['Noor Dennett', 'White Belt', ''],
  ['Walter Parzanese', 'White Belt', '1'],
  ['Kaiwei Cui-Miller', 'White Belt', ''],
  ['Asher Hodgdon', 'White Belt', ''],
  ['Maggie (Margaret) Hall', 'White/Yellow Belt', '1'],
  ['Madison Berry', 'White/Yellow Belt', '1'],
  ['Theodore (Teddy) Martuscello', 'White/Yellow Belt', '1'],
  ['Rory Mavrovitis', 'White/Yellow Belt', '1'],
]

// Ninja Skill roster: [name, current belt, belt size, explicitly marked to order].
// The source's first checkbox column is unlabelled, so it is not imported.
const ninjaSkill = [
  ['Emerson Oldman', 'White Belt', '1', false],
  ['Jayden Shekhtman', 'White Belt', '2', true],
  ['Troy Lee', 'White Belt', '1', false],
  ['Oliver Shaskus', 'White Belt', '1', false],
  ['Louisa (LuLu) Rose Crossland', 'White Belt', '1', false],
  ['Pari Krishnaswamy', 'White Belt', '1', false],
  ['Asa Chao', 'White/Yellow Belt', '0', true],
  ['Stella Truslow', 'White/Yellow Belt', '1', false],
  ['Freddie Mann', 'White/Yellow Belt', '1', false],
  ['Elise (Mei Mei) Ansel', 'White/Green Belt', '1', false],
]

const makeId = (name) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const juniorBasicStudents = juniorBasicNames.map((name) => ({
  id: makeId(name),
  name,
  program: 'Junior Basic',
  currentBelt: beltAssignments[name] || 'White Belt (12th Kyu)',
  initialBeltImported: true,
  beltSize: beltSizes[name],
  initialBeltSizeImported: true,
}))

const juniorBlackBeltStudents = juniorBlackBeltCourse.map(([name, currentBelt, beltSize]) => ({
  id: makeId(name),
  name,
  program: 'Junior Black Belt Course',
  currentBelt,
  initialBeltImported: true,
  beltSize,
  initialBeltSizeImported: true,
}))

const adultTeenBasicStudents = adultTeenBasic.map(([name, currentBelt, beltSize]) => ({
  id: makeId(name),
  name,
  program: 'Adult/Teen Basic',
  currentBelt,
  initialBeltImported: true,
  beltSize,
  initialBeltSizeImported: true,
}))

const adultTeenBBCStudents = adultTeenBBC.map(([name, currentBelt, beltSize]) => ({
  id: makeId(name),
  name,
  program: 'Adult/Teen BBC',
  currentBelt,
  initialBeltImported: true,
  beltSize,
  initialBeltSizeImported: true,
}))

const tinyTigerStudents = tinyTiger.map(([name, currentBelt, beltSize]) => ({
  id: `tiny-tiger-${makeId(name)}`,
  name,
  program: 'Tiny Tiger',
  currentBelt,
  initialBeltImported: true,
  beltSize,
  initialBeltSizeImported: true,
}))

const ninjaSkillStudents = ninjaSkill.map(([name, currentBelt, beltSize, toOrder]) => ({
  id: `ninja-skill-${makeId(name)}`,
  name,
  program: 'Ninja Skill',
  currentBelt,
  initialBeltImported: true,
  beltSize,
  initialBeltSizeImported: true,
  ...(toOrder ? { nextBeltStock: { belt: getNextBelt(currentBelt, 'Ninja Skill'), size: beltSize, value: 'no' } } : {}),
}))

export const students = [
  ...juniorBasicStudents,
  ...juniorBlackBeltStudents,
  ...adultTeenBasicStudents,
  ...adultTeenBBCStudents,
  ...tinyTigerStudents,
  ...ninjaSkillStudents,
].sort((a, b) =>
  a.name.localeCompare(b.name, 'en', { sensitivity: 'base', ignorePunctuation: true }),
)

// One-time seed batches: once a batch id is recorded on the roster, its students
// are never auto-added again, so later removals stick. The first batch below is
// the Junior Black Belt Course import; add a new entry for each future import.
export const seedBatches = [
  {
    id: 'ninja-skill-2026-12-12',
    ids: ninjaSkillStudents.map((student) => student.id),
  },
  {
    id: 'tiny-tiger-2026-12-12',
    ids: tinyTigerStudents.map((student) => student.id),
  },
  {
    id: 'junior-black-belt-course-2026-12-10',
    ids: juniorBlackBeltStudents.map((student) => student.id),
  },
  {
    id: 'adult-teen-basic-2026-12-10',
    ids: adultTeenBasicStudents.map((student) => student.id),
  },
  {
    id: 'adult-teen-bbc-2026-12-10',
    ids: adultTeenBBCStudents.map((student) => student.id),
  },
]

// Adds a batch's students that are not yet in the roster, matched by stable id,
// but only for batches not already applied. Existing entries are left untouched
// so renames and edits are kept; already-applied batches are skipped so a removed
// student stays removed. Returns the new roster and the batch ids that were run.
export function applyNewStudents(roster, appliedBatches = []) {
  const applied = new Set(appliedBatches)
  const present = new Set(roster.map((student) => student.id))
  const byId = new Map(students.map((student) => [student.id, student]))
  const additions = []
  const newlyApplied = []
  for (const batch of seedBatches) {
    if (applied.has(batch.id)) continue
    newlyApplied.push(batch.id)
    for (const id of batch.ids) {
      if (present.has(id)) continue
      const student = byId.get(id)
      if (student) additions.push(student)
    }
  }
  if (newlyApplied.length === 0) return { roster, appliedBatches }
  return {
    roster: additions.length ? [...roster, ...additions] : roster,
    appliedBatches: [...appliedBatches, ...newlyApplied],
  }
}

// Stable IDs preserve renamed students and never re-create deleted entries.
// The marker lets a later intentional clearing of a belt stay cleared.
export function applyInitialBelts(roster) {
  return roster.map((student) => {
    const initial = students.find((entry) => entry.id === student.id)
    if (!initial || student.initialBeltImported) return student
    return {
      ...student,
      currentBelt: student.currentBelt?.trim() ? student.currentBelt : initial.currentBelt,
      initialBeltImported: true,
    }
  })
}

export function applyInitialBeltSizes(roster) {
  return roster.map((student) => {
    const initial = students.find((entry) => entry.id === student.id)
    if (!initial || student.initialBeltSizeImported) return student
    return {
      ...student,
      beltSize: String(student.beltSize ?? '').trim() || initial.beltSize,
      initialBeltSizeImported: true,
    }
  })
}
