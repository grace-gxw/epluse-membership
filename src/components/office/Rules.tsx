'use client'
import { useState, type FormEvent } from 'react'
import { saveSettings } from '@/app/(office)/office/settings/actions'
import { digits, grouped } from '@/lib/office-text'
import type { SettingsValues } from '@/lib/schemas'
import { toast } from '@/lib/toast'
import { NumberInput, useAct } from './ui'

type Key = Exclude<keyof SettingsValues, 'tiers'>
const RULES: { key: Key; label: string; unit: string; min: 0 | 1; max?: number }[] = [
  { key: 'earn_rate', label: '1 poin untuk setiap', unit: 'Rupiah yang dibayar', min: 1 },
  { key: 'points_divisor', label: '1 poin menutup biaya bahan', unit: 'Rupiah, saat item ditukar dengan poin', min: 1 },
  { key: 'welcome_points', label: 'Poin selamat datang', unit: 'poin', min: 0 },
  { key: 'birthday_points', label: 'Poin ulang tahun', unit: 'poin, sekali setahun', min: 0 },
  { key: 'points_expiry_months', label: 'Poin kedaluwarsa setelah', unit: 'bulan', min: 1, max: 120 },
  { key: 'stamp_goal', label: 'Stamp untuk satu minuman gratis', unit: 'stamp', min: 1, max: 100 },
  { key: 'stamp_max_per_receipt', label: 'Stamp paling banyak per struk', unit: 'stamp', min: 1, max: 100 },
  { key: 'receipt_max_amount', label: 'Jumlah bayar paling besar per struk', unit: 'Rupiah, supaya salah ketik ketahuan', min: 1 },
  { key: 'service_fee', label: 'Biaya layanan per pesanan', unit: 'Rupiah', min: 0 },
]

export function Rules({ rules }: { rules: SettingsValues }) {
  const [f, setF] = useState<Record<string, string>>(() => Object.fromEntries(RULES.map((r) => [r.key, grouped(rules[r.key])])))
  const [tiers, setTiers] = useState(rules.tiers.map(([, at]) => grouped(at)))
  const { act, busy, error, setError } = useAct()
  function submit(e: FormEvent) {
    e.preventDefault()
    const bad = RULES.find((r) => digits(f[r.key]) < r.min || (r.max && digits(f[r.key]) > r.max)), at = tiers.map(digits)
    if (bad) return setError(`${bad.label}: ${bad.max ? `isi angka dari ${bad.min} sampai ${bad.max}.` : 'tidak boleh nol.'}`)
    const low = at.findIndex((x, i) => i > 0 && x <= at[i - 1])
    if (low > 0) return setError(`Batas ${rules.tiers[low][0]} harus lebih tinggi dari ${rules.tiers[low - 1][0]}.`)
    act(() => saveSettings({ ...Object.fromEntries(RULES.map((r) => [r.key, digits(f[r.key])])), tiers: rules.tiers.map(([name], i) => [name, at[i]]) }), () => toast('Aturan tersimpan'))
  }
  return (
    <form onSubmit={submit}>
      <div className="set">
        {RULES.map((r) => <label key={r.key}>{r.label}<NumberInput value={f[r.key]} onChange={(v) => setF((old) => ({ ...old, [r.key]: v }))} /><small>{r.unit}</small></label>)}
        <h2>Batas poin tiap tier</h2>
        {rules.tiers.map(([name], i) => <label key={name}>{name}<NumberInput value={tiers[i]} disabled={!i} onChange={(v) => setTiers((old) => old.map((x, k) => (k === i ? v : x)))} /></label>)}
      </div>
      <p className="err" role="alert">{error}</p>
      <button className="btn more" disabled={busy}>Simpan aturan</button>
    </form>
  )
}
