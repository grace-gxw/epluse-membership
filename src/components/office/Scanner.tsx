'use client'
import { useEffect, useRef, useState } from 'react'

const read = async (source: CanvasImageSource, w: number, h: number): Promise<string | null> => {
  if (!w || !h) return null
  const { default: jsQR } = await import('jsqr')
  const scale = Math.min(1, 800 / Math.max(w, h)), c = document.createElement('canvas')
  c.width = Math.round(w * scale); c.height = Math.round(h * scale)
  const x = c.getContext('2d', { willReadFrequently: true })!
  x.drawImage(source, 0, 0, c.width, c.height)
  return jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data || null
}

/** Reads one QR code with the camera, or from a photo when there is no camera. The picture never leaves the device. */
export function Scanner({ onRead }: { onRead: (text: string) => void }) {
  const video = useRef<HTMLVideoElement>(null), done = useRef(onRead)
  const [say, setSay] = useState('Membuka kamera…'), [bad, setBad] = useState('')
  useEffect(() => { done.current = onRead })
  useEffect(() => {
    let off = false, stream: MediaStream | undefined, timer: ReturnType<typeof setTimeout>
    const look = async () => {
      const v = video.current
      const text = v && (await read(v, v.videoWidth, v.videoHeight).catch(() => null))
      if (off) return
      if (text) done.current(text); else timer = setTimeout(look, 200)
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
      } catch { if (!off) setSay('Kamera tidak bisa dibuka. Izinkan kamera di browser ini, atau unggah foto QR-nya.') }
    })()
    return () => { off = true; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()) }
  }, [])
  const photo = async (file: File | undefined) => {
    if (!file) return
    setBad('')
    const text = await createImageBitmap(file).then((b) => read(b, b.width, b.height)).catch(() => null)
    if (text) onRead(text); else setBad('Tidak ada kode QR yang terbaca di foto itu. Coba foto yang lebih dekat dan terang.')
  }
  return (
    <>
      <div className="cam"><video ref={video} muted playsInline aria-label="Gambar kamera" hidden={!!say} /><span role="status">{say}</span></div>
      <p className="hint">Arahkan kamera ke kode QR di HP member.</p>
      <label>Atau unggah foto kode QR<input type="file" accept="image/*" onChange={(e) => void photo(e.target.files?.[0])} /></label>
      <p className="err" role="alert">{bad}</p>
    </>
  )
}
