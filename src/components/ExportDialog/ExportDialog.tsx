import { useState } from 'react'
import { exportToPdf, type PaperFormat, type Orientation, type DpiOption } from '../../utils/exportPdf'
import styles from './ExportDialog.module.css'

interface Props {
  onClose: () => void
}

export default function ExportDialog({ onClose }: Props) {
  const [format, setFormat] = useState<PaperFormat>('a4')
  const [orientation, setOrientation] = useState<Orientation>('landscape')
  const [dpi, setDpi] = useState<DpiOption>(150)
  const [filename, setFilename] = useState('orienteering-map')
  const [status, setStatus] = useState<'idle' | 'exporting' | 'done' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  async function handleExport() {
    setStatus('exporting')
    setError(null)
    try {
      await exportToPdf({ format, orientation, dpi, filename: `${filename}.pdf` })
      setStatus('done')
    } catch (e) {
      setStatus('error')
      setError(e instanceof Error ? e.message : '出力に失敗しました')
    }
  }

  return (
    <div className={styles.overlay} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={styles.dialog}>
        <div className={styles.header}>
          <span className={styles.title}>PDF 出力</span>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        <div className={styles.body}>
          <div className={styles.row}>
            <span className={styles.label}>用紙サイズ</span>
            <div className={styles.options}>
              {(['a4', 'a3'] as PaperFormat[]).map((f) => (
                <button
                  key={f}
                  className={`${styles.optBtn} ${format === f ? styles.active : ''}`}
                  onClick={() => setFormat(f)}
                >{f.toUpperCase()}</button>
              ))}
            </div>
          </div>

          <div className={styles.row}>
            <span className={styles.label}>向き</span>
            <div className={styles.options}>
              <button
                className={`${styles.optBtn} ${orientation === 'portrait' ? styles.active : ''}`}
                onClick={() => setOrientation('portrait')}
              >縦</button>
              <button
                className={`${styles.optBtn} ${orientation === 'landscape' ? styles.active : ''}`}
                onClick={() => setOrientation('landscape')}
              >横</button>
            </div>
          </div>

          <div className={styles.row}>
            <span className={styles.label}>解像度</span>
            <div className={styles.options}>
              {([150, 300] as DpiOption[]).map((d) => (
                <button
                  key={d}
                  className={`${styles.optBtn} ${dpi === d ? styles.active : ''}`}
                  onClick={() => setDpi(d)}
                >{d} DPI</button>
              ))}
            </div>
          </div>

          <div className={styles.row}>
            <span className={styles.label}>ファイル名</span>
            <div className={styles.filenameWrap}>
              <input
                className={styles.fileInput}
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                placeholder="ファイル名"
              />
              <span className={styles.ext}>.pdf</span>
            </div>
          </div>

          <div className={styles.preview}>
            <div
              className={styles.previewRect}
              style={{
                aspectRatio: orientation === 'landscape'
                  ? (format === 'a4' ? '297/210' : '420/297')
                  : (format === 'a4' ? '210/297' : '297/420'),
              }}
            />
            <span className={styles.previewLabel}>
              {format.toUpperCase()} {orientation === 'portrait' ? '縦' : '横'}
              {' — '}
              {orientation === 'landscape'
                ? (format === 'a4' ? '297×210' : '420×297')
                : (format === 'a4' ? '210×297' : '297×420')} mm
              {' / '}{dpi} DPI
            </span>
          </div>
        </div>

        <div className={styles.footer}>
          {status === 'error' && <span className={styles.errMsg}>{error}</span>}
          {status === 'done' && <span className={styles.okMsg}>保存しました</span>}
          <button className={styles.cancelBtn} onClick={onClose}>キャンセル</button>
          <button
            className={styles.exportBtn}
            onClick={handleExport}
            disabled={status === 'exporting'}
          >
            {status === 'exporting' ? '生成中...' : 'PDF 出力'}
          </button>
        </div>
      </div>
    </div>
  )
}
