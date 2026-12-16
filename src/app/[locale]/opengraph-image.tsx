import path from 'node:path'
import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { shareImageAlt, shareImageSize } from '@/lib/seo/share-image'

export const runtime = 'nodejs'
export const alt = shareImageAlt
export const size = shareImageSize
export const contentType = 'image/png'

export default async function OpenGraphImage() {
  const portrait = await sharp(path.join(process.cwd(), 'public', 'svetlana-portrait.png'))
    .resize(456, size.height, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 87 })
    .toBuffer()

  return new ImageResponse(
    <div style={{ display: 'flex', width: '100%', height: '100%', background: '#f8ecef', color: '#38242f' }}>
      {/* Embedded original portrait, with no external image request at render time. */}
      <img width={456} height={630} src={`data:image/jpeg;base64,${portrait.toString('base64')}`} alt="" />
      <div style={{ display: 'flex', flex: 1, flexDirection: 'column', justifyContent: 'center', padding: '56px 66px' }}>
        <div style={{ fontSize: 24, letterSpacing: 4, color: '#855468' }}>SVETLANA PETROVA</div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 24, fontSize: 74, lineHeight: 1.05 }}>
          <div>Lana</div>
          <div>Sweet Perfect</div>
        </div>
        <div style={{ width: 100, height: 3, background: '#aa7489', marginTop: 30 }} />
        <div style={{ fontSize: 24, color: '#765060', marginTop: 24 }}>Kosmetoloģija Rīgā</div>
      </div>
    </div>, size)
}
