export function normalizePhone(input: string): string | null {
  let s = input.replace(/[\s\-().]/g, '')
  if (s.startsWith('0')) s = '+62' + s.slice(1)
  else if (s.startsWith('62')) s = '+' + s
  return /^\+\d{9,15}$/.test(s) ? s : null
}

export function isPickupPhone(input: string): boolean {
  return /^\+?\d{8,14}$/.test(input.replace(/[\s-]/g, ''))
}
