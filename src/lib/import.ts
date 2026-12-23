export type ImportRow = { category: string; name: string; price: number }
/** Why a line is left out. `name`: no category or no name. `twice`: a line above has the same item. */
export type ImportError = { line: number; why: 'parts' | 'name' | 'long' | 'price' | 'twice' }

/** One item per line: `Category; Name; Price`. A tab or | works too. A price under 1000 is meant in thousands. */
export function parseImport(text: string): { rows: ImportRow[]; errors: ImportError[] } {
  const rows: ImportRow[] = [], errors: ImportError[] = [], seen = new Set<string>()
  text.split(/\r?\n/).forEach((raw, i) => {
    if (!raw.trim()) return
    const [category, name, price, ...rest] = raw.split(/[;\t|]/).map((s) => s.trim())
    const digits = price?.replace(/^rp\.?\s*/i, '').replace(/\.(?=\d{3}(\D|$))/g, '')
    const why = rest.length ? 'parts' : !category || !name ? 'name' : category.length > 60 || name.length > 80 ? 'long' : !/^\d{1,8}$/.test(digits ?? '') ? 'price' : seen.has(name.toLowerCase()) ? 'twice' : null
    if (why) { errors.push({ line: i + 1, why }); return }
    const n = Number(digits)
    seen.add(name.toLowerCase())
    rows.push({ category, name, price: n < 1000 ? n * 1000 : n })
  })
  return { rows, errors }
}
