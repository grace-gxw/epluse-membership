'use client'
import { useEffect, useRef, useState } from 'react'
import { parseQr } from '@/lib/qr'

const read = async (source: CanvasImageSource, w: number, h: number): Promise<string | null> => {
  if (!w || !h) return null
  const { default: jsQR } = await import('jsqr')
  const scale = Math.min(1, 800 / Math.max(w, h)), c = document.createElement('canvas')
  c.width = Math.round(w * scale); c.height = Math.round(h * scale)
  const x = c.getContext('2d', { willReadFrequently: true })!
  x.drawImage(source, 0, 0, c.width, c.height)
  return jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data || null
}

const OPENING = 'Membuka kamera…', NOT_OURS = 'QR itu bukan kode member E+E. Minta member membuka kartunya di aplikasi.'
/** Why there is no picture, by the name of the browser's error. No `mediaDevices` at all, as on a page without https, is a TypeError. */
const problem = (name: string): string =>
  name === 'NotAllowedError' ? 'Kamera belum diizinkan untuk halaman ini. Izinkan lewat ikon di sebelah alamat halaman, lalu coba lagi.'
    : name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'TypeError' ? 'Tidak ada kamera yang bisa dipakai di perangkat ini.'
      : name === 'NotReadableError' ? 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.' : 'Kamera tidak bisa dibuka.'

/** Reads one QR code of a member with the camera, or from a photo when there is no camera. The picture never leaves the device. */
export function Scanner({ onRead }: { onRead: (text: string) => void }) {
  const video = useRef<HTMLVideoElement>(null), done = useRef(onRead)
  const [say, setSay] = useState(OPENING), [bad, setBad] = useState(''), [round, setRound] = useState(0)
  useEffect(() => { done.current = onRead })
  useEffect(() => {
    let off = false, stream: MediaStream | undefined, timer: ReturnType<typeof setTimeout>
    const look = async () => {
      const v = video.current
      const text = v && (await read(v, v.videoWidth, v.videoHeight).catch(() => null))
      if (off) return
      if (text && parseQr(text)) return done.current(text)
      if (text) setBad(NOT_OURS)
      timer = setTimeout(look, 200)
    }
    void (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (off) { s.getTracks().forEach((t) => t.stop()); return }
        stream = s
        video.current!.srcObject = s
        await video.current!.play()
        setSay('')
        void look()
      } catch (e) { if (!off) setSay(problem(e instanceof Error ? e.name : '')) }
    })()
    return () => { off = true; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()) }
  }, [round])
  const photo = async (input: HTMLInputElement) => {
    const file = input.files?.[0]
    if (!file) return
    setBad('')
    const text = await createImageBitmap(file).then((b) => read(b, b.width, b.height)).catch(() => null)
    if (text && parseQr(text)) return onRead(text)
    input.value = '' // so the same photo can be chosen again
    setBad(text ? NOT_OURS : 'Tidak ada kode QR yang terbaca di foto itu. Coba foto yang lebih dekat dan terang.')
  }
  return (
    <>
      <div className="cam">
        <video ref={video} muted playsInline aria-label="Gambar kamera" hidden={!!say} />
        {!say && <i />}
        <span role="status">{say}</span>
        {say && say !== OPENING && <button className="btn ln" type="button" onClick={() => { setSay(OPENING); setRound(round + 1) }}>Coba lagi</button>}
      </div>
      <p className="hint">{!say || say === OPENING ? 'Arahkan kamera ke kode QR di HP member.' : 'Tanpa kamera, ketik kode yang tertulis di bawah QR kartu member.'}</p>
      <label>Atau unggah foto kode QR<input type="file" accept="image/*" onChange={(e) => void photo(e.currentTarget)} /></label>
      <p className="err" role="alert">{bad}</p>
    </>
  )
}
