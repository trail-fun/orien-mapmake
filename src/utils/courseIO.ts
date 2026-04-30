import type { CoursePoint, CourseFile, MarkerSettings } from '../store/types'
import { DEFAULT_MARKER_SETTINGS } from '../store/types'

const EXT = '.omap'

export async function exportCourse(
  name: string,
  points: CoursePoint[],
  markerSettings: MarkerSettings,
): Promise<void> {
  const data: CourseFile = { version: '2.0', name, points, markerSettings }
  const jsonText = JSON.stringify(data, null, 2)
  const suggestedName = `${name.replace(/[^\w-]/g, '_') || 'course'}${EXT}`

  if ('showSaveFilePicker' in window) {
    try {
      const handle = await (window as Window & typeof globalThis & {
        showSaveFilePicker: (o: unknown) => Promise<FileSystemFileHandle>
      }).showSaveFilePicker({
        suggestedName,
        types: [{ description: 'OMapMake コースファイル', accept: { 'application/json': [EXT] } }],
      })
      const writable = await handle.createWritable()
      await writable.write(jsonText)
      await writable.close()
      return
    } catch (e) {
      if ((e as Error).name !== 'AbortError') throw e
      return
    }
  }

  // fallback: ファイル名をプロンプトで入力してからダウンロード
  const input = window.prompt('保存ファイル名を入力してください', suggestedName)
  if (input === null) return
  const filename = input.endsWith(EXT) ? input : input + EXT
  const blob = new Blob([jsonText], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function importCourse(jsonText: string): {
  name: string
  points: CoursePoint[]
  markerSettings: MarkerSettings
} {
  const data = JSON.parse(jsonText) as Partial<CourseFile>
  if (!Array.isArray(data.points)) throw new Error('不正なフォーマット')
  const points = data.points.map((p) => {
    if (!p.id || !p.type || !Array.isArray(p.position)) throw new Error('不正なポイントデータ')
    return {
      id: p.id,
      type: p.type,
      order: p.order ?? 0,
      displayLabel: p.displayLabel ?? '',
      position: p.position as [number, number],
      description: p.description ?? '',
      label: p.label,
    } satisfies CoursePoint
  })
  const markerSettings: MarkerSettings = {
    ...DEFAULT_MARKER_SETTINGS,
    ...data.markerSettings,
    start:  { ...DEFAULT_MARKER_SETTINGS.start,  ...data.markerSettings?.start },
    normal: { ...DEFAULT_MARKER_SETTINGS.normal, ...data.markerSettings?.normal },
    finish: { ...DEFAULT_MARKER_SETTINGS.finish, ...data.markerSettings?.finish },
  }
  return { name: data.name ?? 'コース', points, markerSettings }
}
