export function tierFor(lifetime: number, tiers: [string, number][]): { name: string; next: { name: string; at: number } | null } {
  const sorted = [...tiers].sort((a, b) => a[1] - b[1])
  let i = 0
  sorted.forEach(([, at], j) => { if (lifetime >= at) i = j })
  const next = sorted[i + 1]
  return { name: sorted[i][0], next: next ? { name: next[0], at: next[1] } : null }
}
