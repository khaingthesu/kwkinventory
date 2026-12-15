export const gearOptions = ['Gi', 'Hand guard', 'Shin guard', 'Heavy weight gi', 'Tonfas', 'Gym bag']

const aliases = new Map([
  ['gi', 'Gi'], ['hand guard', 'Hand guard'], ['hand guards', 'Hand guard'],
  ['hand-guard', 'Hand guard'], ['shin', 'Shin guard'], ['shin guard', 'Shin guard'],
  ['shin guards', 'Shin guard'], ['shin-guard', 'Shin guard'],
  ['heavy weight gi', 'Heavy weight gi'], ['hw gi', 'Heavy weight gi'],
  ['tonfa', 'Tonfas'], ['tonfas', 'Tonfas'], ['gym bag', 'Gym bag'],
])

export function parseGear(text = '') {
  const selected = new Set()
  const swag = []
  const other = []
  // Other is the final section so its free text can contain any punctuation or lines.
  const lines = text.split('\n')
  const otherIndex = lines.findIndex((line) => line === 'Other:')
  const itemText = (otherIndex < 0 ? lines : lines.slice(0, otherIndex)).join('\n')
  // Keep qualified legacy descriptions intact rather than guessing what was received.
  const items = itemText.split('\n').flatMap((line) =>
    line.startsWith('Swag: ') || /[()]/.test(line) ? [line] : line.split(','))
  for (const item of items) {
    const value = item.trim()
    if (!value) continue
    if (value.startsWith('Swag: ')) swag.push(value.slice(6))
    else if (aliases.has(value.toLowerCase())) selected.add(aliases.get(value.toLowerCase()))
    else other.push(value)
  }
  if (otherIndex >= 0) other.push(lines.slice(otherIndex + 1).join('\n'))
  return { selected: [...selected], swag: swag.join('\n'), other: other.join('\n') }
}

export function formatGear({ selected, swag, other }) {
  return [
    ...gearOptions.filter((option) => selected.includes(option)),
    ...swag.split('\n').map((item) => item.trim()).filter(Boolean).map((item) => `Swag: ${item}`),
    ...(other.trim() ? [`Other:\n${other.trim()}`] : []),
  ].join('\n')
}
