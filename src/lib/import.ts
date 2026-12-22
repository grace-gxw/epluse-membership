export type ImportRow = { category: string; name: string; price: number }

/** One item per line: `Category; Name; Price`. A tab or | works too. A price under 1000 is meant in thousands. */
export function parseImport(text: string): { rows: ImportRow[]; errors: { line: number }[] } {
  const rows: ImportRow[] = [], errors: { line: number }[] = []
  text.split(/\r?\n/).forEach((raw, i) => {
    if (!raw.trim()) return
    const [category, name, price, ...rest] = raw.split(/[;\t|]/).map((s) => s.trim())
    const digits = price?.replace(/^rp\.?\s*/i, '').replace(/\.(?=\d{3}(\D|$))/g, '')
    if (rest.length || !category || category.length > 60 || !name || name.length > 80 || !/^\d{1,8}$/.test(digits ?? '')) { errors.push({ line: i + 1 }); return }
    const n = Number(digits)
    rows.push({ category, name, price: n < 1000 ? n * 1000 : n })
  })
  return { rows, errors }
}
