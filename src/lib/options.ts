export type OptionGroup = { name: string; required: boolean; default?: string; choices: { name: string; price: number }[] }
export type Choice = { group: string; choice: string; price: number }
export type DrinkProfile = { temps: 'both' | 'hot' | 'iced'; sugar: boolean; ice: boolean; milk: boolean }

// One group per line: `Name*: A, B +9000` (`*` = required, price in Rupiah after `+`).
export function parseOptionsText(text: string): OptionGroup[] {
  const groups: OptionGroup[] = []
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    const i = line.indexOf(':')
    if (i < 0) continue
    const head = line.slice(0, i).trim()
    const required = head.endsWith('*')
    const name = (required ? head.slice(0, -1) : head).trim()
    const choices = line.slice(i + 1).split(',').map((c) => {
      const m = c.trim().match(/^(.*?)\s*\+\s*(?:rp\.?\s*)?(\d+(?:\.\d{3})*)$/i)
      return m ? { name: m[1].trim(), price: Number(m[2].replaceAll('.', '')) } : { name: c.trim(), price: 0 }
    }).filter((c) => c.name)
    if (name && choices.length) groups.push({ name, required, choices })
  }
  return groups
}

/** The text parseOptionsText reads. */
export const optionsText = (groups: OptionGroup[]): string =>
  groups.map((g) => `${g.name}${g.required ? '*' : ''}: ${g.choices.map((c) => c.name + (c.price ? ` +${c.price}` : '')).join(', ')}`).join('\n')

const twice = (names: string[]) => new Set(names.map((n) => n.toLowerCase())).size < names.length
/** The groups in the text, or the first line that a customer could not order with. `old`: what the item has now; its usual choices stay. */
export function checkOptionsText(text: string, old: OptionGroup[]): { groups: OptionGroup[] } | { line: number } {
  const taken = ['Temperature', 'Sweetness', 'Ice', 'Milk'], groups: OptionGroup[] = []
  for (const [i, line] of text.split('\n').entries()) {
    if (!line.trim()) continue
    const [g] = parseOptionsText(line), names = g?.choices.map((c) => c.name) ?? []
    if (!g || twice(names) || [g.name, ...names].some((n) => n.length > 60 || n.includes('+')) || twice([...taken, g.name])) return { line: i + 1 }
    taken.push(g.name)
    const usual = old.find((o) => o.name === g.name)?.default
    groups.push(usual && names.includes(usual) ? { name: g.name, required: g.required, default: usual, choices: g.choices } : g)
  }
  return { groups }
}

const group = (name: string, def: string, choices: [string, number?][]): OptionGroup =>
  ({ name, required: true, default: def, choices: choices.map(([n, p]) => ({ name: n, price: p ?? 0 })) })

export function drinkGroups(p: DrinkProfile, oatPrice: number): OptionGroup[] {
  const g: OptionGroup[] = []
  if (p.temps === 'both') g.push(group('Temperature', 'Iced', [['Hot'], ['Iced']]))
  if (p.sugar) g.push(group('Sweetness', 'Regular Sugar', [['Regular Sugar'], ['Less Sugar']]))
  // Ice makes no sense on a hot-only drink, so the group is left out (see report).
  if (p.ice && p.temps !== 'hot') g.push(group('Ice', 'Regular Ice', [['Regular Ice'], ['Less Ice'], ['No Ice']]))
  if (p.milk) g.push(group('Milk', 'Regular Milk', [['Regular Milk'], ['Oat Milk', oatPrice]]))
  return g
}

export function validateChoices(groups: OptionGroup[], picked: Choice[]): string | null {
  const hot = picked.some((c) => c.group === 'Temperature' && c.choice === 'Hot')
  if (hot && picked.some((c) => c.group === 'Ice')) return 'Ice is not available for hot drinks'
  for (const g of groups) {
    if (g.required && !(hot && g.name === 'Ice') && !picked.some((c) => c.group === g.name)) return `Pick a ${g.name}`
  }
  const seen = new Set<string>()
  for (const c of picked) {
    const ok = groups.find((x) => x.name === c.group)?.choices.some((x) => x.name === c.choice && x.price === c.price)
    if (!ok || seen.has(c.group)) return `Invalid choice for ${c.group}`
    seen.add(c.group)
  }
  return null
}
