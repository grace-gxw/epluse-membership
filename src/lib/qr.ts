const PREFIX = 'EECARD1:'

export const memberQr = (code: string): string => PREFIX + code
export const redemptionQr = (code: string, requestId: string): string => `${PREFIX}${code}|R|${requestId}`

export function parseQr(text: string): { code: string; requestId?: string } | null {
  const m = text.trim().match(/^EECARD1:([^|]+)(?:\|R\|(.+))?$/)
  return m ? (m[2] ? { code: m[1], requestId: m[2] } : { code: m[1] }) : null
}
