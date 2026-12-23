import QRCode from 'qrcode'
import { PHOTOS } from '@/lib/web-data'
import { OpenApp } from './AppButton'
import { Photo } from './Photo'

/** The full address as a QR code, with the white edge that cameras need. */
function Code({ url }: { url: string }) {
  const { size, data } = QRCode.create(url, { errorCorrectionLevel: 'M' }).modules
  let d = ''
  for (let i = 0; i < data.length; i++) if (data[i]) d += `M${i % size} ${Math.floor(i / size)}h1v1h-1z`
  return <svg viewBox={`-4 -4 ${size + 8} ${size + 8}`} role="img" aria-label="QR code that opens the E+E app" shapeRendering="crispEdges"><path d={d} /></svg>
}

export function GetApp({ url }: { url: string }) {
  const size = '(max-width: 899px) 48vw, 300px'
  return (
    <section className="app" id="app"><div className="w">
      <div className="at">
        <h2>Order on the way. Collect when it’s ready.</h2>
        <p>The E+E app opens straight from your phone’s browser. There is nothing to download from a store.</p>
        <div className="scan desk"><Code url={url} /><div><b>Scan with your phone camera</b><p>Ordering, points and stamps live on your phone, so this is where the website hands over.</p></div></div>
        <OpenApp />
        <h3>Keep it on your home screen</h3>
        <dl><div><dt>iPhone</dt><dd>In Safari, tap Share, then Add to Home Screen.</dd></div><div><dt>Android</dt><dd>In Chrome, open the menu, then tap Install app.</dd></div></dl>
      </div>
      <div className="phones"><Photo photo={PHOTOS.appMenu} sizes={size} /><Photo photo={PHOTOS.appOrder} sizes={size} /></div>
    </div></section>
  )
}
