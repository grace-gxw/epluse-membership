import QRCode from 'qrcode'

/** A QR code as plain SVG, with the white edge that scanners need. Works on the server and in the browser. */
export function Qr({ text, label }: { text: string; label: string }) {
  const { size, data } = QRCode.create(text, { errorCorrectionLevel: 'M' }).modules
  let d = ''
  for (let i = 0; i < data.length; i++) if (data[i]) d += `M${(i % size) + 4} ${Math.floor(i / size) + 4}h1v1h-1z`
  return <div className="qr"><svg viewBox={`0 0 ${size + 8} ${size + 8}`} role="img" aria-label={label} shapeRendering="crispEdges"><path fill="#fff" d={`M0 0h${size + 8}v${size + 8}H0z`} /><path fill="#000" d={d} /></svg></div>
}
