import { jsPDF } from 'jspdf'
import { getMapInstance } from '../components/MapView/mapInstance'

export type PaperFormat = 'a4' | 'a3'
export type Orientation = 'portrait' | 'landscape'
export type DpiOption = 150 | 300

interface ExportOptions {
  format: PaperFormat
  orientation: Orientation
  dpi: DpiOption
  filename?: string
}

const PAPER_MM: Record<string, [number, number]> = {
  'a4-portrait':  [210, 297],
  'a4-landscape': [297, 210],
  'a3-portrait':  [297, 420],
  'a3-landscape': [420, 297],
}

async function captureMapCanvas(map: ReturnType<typeof getMapInstance>, pixW: number, pixH: number): Promise<string> {
  const target = map!.getTargetElement() as HTMLDivElement
  const origSize = map!.getSize()!
  const origStyle = { width: target.style.width, height: target.style.height }

  target.style.width  = `${pixW}px`
  target.style.height = `${pixH}px`
  map!.setSize([pixW, pixH])

  await new Promise<void>((resolve) => {
    map!.once('rendercomplete', () => resolve())
    map!.renderSync()
  })

  const composite = document.createElement('canvas')
  composite.width  = pixW
  composite.height = pixH
  const ctx = composite.getContext('2d')!

  map!.getViewport().querySelectorAll<HTMLCanvasElement>('.ol-layer canvas').forEach((canvas) => {
    if (canvas.width === 0) return
    const m = canvas.style.transform.match(/matrix\(([^)]*)\)/)
    if (m) {
      const v = m[1].split(',').map(Number)
      ctx.setTransform(v[0], v[1], v[2], v[3], v[4], v[5])
    } else {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
    }
    ctx.drawImage(canvas, 0, 0)
  })
  ctx.setTransform(1, 0, 0, 1, 0, 0)

  target.style.width  = origStyle.width
  target.style.height = origStyle.height
  map!.setSize(origSize)

  return composite.toDataURL('image/jpeg', 0.95)
}

async function captureDescriptionCard(pixW: number): Promise<string | null> {
  const el = document.getElementById('description-card')
  if (!el) return null
  const { default: html2canvas } = await import('html2canvas')
  const canvas = await html2canvas(el, { backgroundColor: '#1a1a2a', scale: pixW / el.offsetWidth })
  return canvas.toDataURL('image/jpeg', 0.95)
}

export async function exportToPdf(options: ExportOptions): Promise<void> {
  const map = getMapInstance()
  if (!map) throw new Error('マップが初期化されていません')

  const { format, orientation, dpi, filename = 'course-map.pdf' } = options
  const [mmW, mmH] = PAPER_MM[`${format}-${orientation}`]
  const pixW = Math.round(mmW * dpi / 25.4)
  const pixH = Math.round(mmH * dpi / 25.4)

  const pdf = new jsPDF({ orientation, format, unit: 'mm' })

  // 1ページ目: 地図
  const mapImg = await captureMapCanvas(map, pixW, pixH)
  pdf.addImage(mapImg, 'JPEG', 0, 0, mmW, mmH)

  // 2ページ目: 説明カード
  const cardImg = await captureDescriptionCard(pixW)
  if (cardImg) {
    pdf.addPage(format, orientation)
    pdf.addImage(cardImg, 'JPEG', 0, 0, mmW, mmH)
  }

  pdf.save(filename)
}
