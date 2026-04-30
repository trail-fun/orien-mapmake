import { useRef, useState } from 'react'
import { useCourseStore } from '../../store/courseStore'
import { BASE_MAP_DEFS } from '../MapView/baseMaps'
import { exportCourse, importCourse } from '../../utils/courseIO'
import { getMapInstance } from '../MapView/mapInstance'
import ExportDialog from '../ExportDialog/ExportDialog'
import MarkerSettingsDialog from '../MarkerSettingsDialog/MarkerSettingsDialog'
import styles from './Header.module.css'
import { fromLonLat } from 'ol/proj'
import { boundingExtent } from 'ol/extent'

export default function Header() {
  const {
    baseMap, setBaseMap,
    courseName, setCourseName,
    points, markerSettings, loadCourse,
    addMode, setAddMode,
    nextType, setNextType,
    canUndo, canRedo, undo, redo,
  } = useCourseStore()

  const [showExport, setShowExport] = useState(false)
  const [showMarkerSettings, setShowMarkerSettings] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const { name, points: pts, markerSettings: ms } = importCourse(ev.target?.result as string)
        loadCourse(name, pts, ms)
        if (pts.length > 0) {
          const map = getMapInstance()
          if (map) {
            const coords = pts.map((p) => fromLonLat(p.position))
            const extent = boundingExtent(coords)
            map.getView().fit(extent, { padding: [60, 60, 60, 60], maxZoom: 16, duration: 500 })
          }
        }
      } catch {
        alert('コースファイルの読み込みに失敗しました')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const TYPE_LABELS = { start: 'スタート', normal: 'CP', finish: 'フィニッシュ' } as const

  return (
    <>
      <header className={styles.header}>
        {/* コース名 */}
        <div className={styles.titleArea}>
          <span className={styles.logo}>OMapMake</span>
          {editingName ? (
            <input
              className={styles.nameInput}
              value={courseName}
              autoFocus
              onChange={(e) => setCourseName(e.target.value)}
              onBlur={() => setEditingName(false)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') setEditingName(false) }}
            />
          ) : (
            <span className={styles.courseName} onClick={() => setEditingName(true)} title="クリックして編集">
              {courseName}
            </span>
          )}
        </div>

        {/* ベースマップ */}
        <div className={styles.group}>
          <span className={styles.groupLabel}>地図</span>
          <select
            className={styles.select}
            value={baseMap}
            onChange={(e) => setBaseMap(e.target.value as typeof baseMap)}
          >
            {BASE_MAP_DEFS.map((d) => (
              <option key={d.id} value={d.id}>{d.label}</option>
            ))}
          </select>
        </div>

        {/* 追加モード */}
        <div className={styles.group}>
          <span className={styles.groupLabel}>追加</span>
          <select
            className={styles.select}
            value={nextType}
            onChange={(e) => setNextType(e.target.value as typeof nextType)}
          >
            {(Object.keys(TYPE_LABELS) as Array<keyof typeof TYPE_LABELS>).map((t) => (
              <option key={t} value={t}>{TYPE_LABELS[t]}</option>
            ))}
          </select>
          <button
            className={`${styles.btn} ${addMode ? styles.btnActive : ''}`}
            onClick={() => setAddMode(!addMode)}
            title="地図をクリックしてポイント追加"
          >
            {addMode ? '✚ 追加中' : '✚ 追加'}
          </button>
        </div>

        {/* 元に戻す */}
        <div className={styles.group}>
          <button className={styles.btn} onClick={undo} disabled={!canUndo} title="元に戻す (Ctrl+Z)">↩</button>
          <button className={styles.btn} onClick={redo} disabled={!canRedo} title="やり直す (Ctrl+Shift+Z)">↪</button>
        </div>

        <div className={styles.spacer} />

        {/* マーカー設定 */}
        <div className={styles.group}>
          <button className={styles.btn} onClick={() => setShowMarkerSettings(true)} title="マーカーの外観設定">
            ⚙ 設定
          </button>
        </div>

        {/* IO / PDF */}
        <div className={styles.group}>
          <input ref={fileInputRef} type="file" accept=".omap,.json" style={{ display: 'none' }} onChange={handleImport} />
          <button className={styles.btn} onClick={() => fileInputRef.current?.click()} title=".omapファイルを読み込む">
            📂 読込
          </button>
          <button
            className={styles.btn}
            onClick={() => exportCourse(courseName, points, markerSettings).catch((e) => alert(String(e)))}
            title=".omapファイルを保存"
          >
            💾 保存
          </button>
          <button className={`${styles.btn} ${styles.btnPdf}`} onClick={() => setShowExport(true)}>
            📄 PDF
          </button>
        </div>
      </header>

      {showExport && <ExportDialog onClose={() => setShowExport(false)} />}
      {showMarkerSettings && <MarkerSettingsDialog onClose={() => setShowMarkerSettings(false)} />}
    </>
  )
}
