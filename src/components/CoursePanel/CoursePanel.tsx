import { useRef, useState } from 'react'
import { useCourseStore } from '../../store/courseStore'
import type { CoursePoint, PointType } from '../../store/types'
import { getMapInstance } from '../MapView/mapInstance'
import { fromLonLat } from 'ol/proj'
import styles from './CoursePanel.module.css'

const TYPE_LABEL: Record<PointType, string> = { start: 'S', normal: 'CP', finish: 'F' }

export default function CoursePanel() {
  const { points, selectedId, setSelected, updatePoint, removePoint, reorderPoints, markerSettings, setLabelEditingId } = useCourseStore()
  const sorted = [...points].sort((a, b) => a.order - b.order)
  const sel = sorted.find((p) => p.id === selectedId) ?? null

  const dragIdRef = useRef<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)

  function handleDragStart(e: React.DragEvent, id: string) {
    dragIdRef.current = id
    e.dataTransfer.effectAllowed = 'move'
    // Firefox requires setData
    e.dataTransfer.setData('text/plain', id)
  }

  function handleDragOver(e: React.DragEvent, id: string) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (id !== dragIdRef.current) setDragOverId(id)
  }

  function handleDrop(e: React.DragEvent, targetId: string) {
    e.preventDefault()
    const fromId = dragIdRef.current
    if (!fromId || fromId === targetId) { setDragOverId(null); return }

    const ids = sorted.map((p) => p.id)
    const fromIdx = ids.indexOf(fromId)
    const toIdx   = ids.indexOf(targetId)
    const newIds = [...ids]
    newIds.splice(fromIdx, 1)
    newIds.splice(toIdx, 0, fromId)

    reorderPoints(newIds)
    dragIdRef.current = null
    setDragOverId(null)
  }

  function handleDragEnd() {
    dragIdRef.current = null
    setDragOverId(null)
  }

  const badgeColor = markerSettings.markerColor

  return (
    <div className={styles.panel}>
      <div className={styles.title}>コースポイント</div>

      <div className={styles.list}>
        {sorted.length === 0 && (
          <div className={styles.empty}>
            ヘッダーの「追加」をクリック後、<br />地図をクリックしてポイントを追加
          </div>
        )}
        {sorted.map((cp) => (
          <div
            key={cp.id}
            className={[
              styles.item,
              cp.id === selectedId ? styles.selected : '',
              cp.id === dragOverId  ? styles.dragOver  : '',
            ].join(' ')}
            draggable
            onDragStart={(e) => handleDragStart(e, cp.id)}
            onDragOver={(e)  => handleDragOver(e, cp.id)}
            onDrop={(e)      => handleDrop(e, cp.id)}
            onDragEnd={handleDragEnd}
            onClick={() => {
              const newId = cp.id === selectedId ? null : cp.id
              setSelected(newId)
              if (newId) {
                const map = getMapInstance()
                map?.getView().animate({ center: fromLonLat(cp.position), duration: 300 })
              }
            }}
            onDoubleClick={() => setLabelEditingId(cp.id)}
          >
            <span className={styles.dragHandle} title="ドラッグして並び替え">⠿</span>
            <span className={styles.badge} style={{ background: badgeColor }}>
              {TYPE_LABEL[cp.type]}
            </span>
            <span className={styles.label}>{cp.displayLabel}</span>
            <span className={styles.desc}>
              {cp.description || <span className={styles.noDesc}>説明なし</span>}
            </span>
            <button
              className={styles.delBtn}
              onClick={(e) => { e.stopPropagation(); removePoint(cp.id) }}
              title="削除"
            >✕</button>
          </div>
        ))}
      </div>

      {sel && <PointEditor key={sel.id} point={sel} onUpdate={updatePoint} />}
    </div>
  )
}

function PointEditor({
  point,
  onUpdate,
}: {
  point: CoursePoint
  onUpdate: (id: string, patch: Partial<CoursePoint>) => void
}) {
  const typeOptions: { value: PointType; label: string }[] = [
    { value: 'start',  label: 'スタート' },
    { value: 'normal', label: 'ノーマル CP' },
    { value: 'finish', label: 'フィニッシュ' },
  ]

  return (
    <div className={styles.editor}>
      <div className={styles.editorTitle}>編集</div>

      <div className={styles.field}>
        <label className={styles.fieldLabel}>種類</label>
        <select
          className={styles.fieldSelect}
          value={point.type}
          onChange={(e) => onUpdate(point.id, { type: e.target.value as PointType })}
        >
          {typeOptions.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div className={styles.field}>
        <label className={styles.fieldLabel}>ラベル</label>
        <input
          className={styles.fieldInput}
          value={point.displayLabel}
          onChange={(e) => onUpdate(point.id, { displayLabel: e.target.value })}
          placeholder="例: 1, A, ゴール"
        />
      </div>

      <div className={styles.field}>
        <label className={styles.fieldLabel}>説明文</label>
        <textarea
          className={styles.fieldTextarea}
          value={point.description}
          onChange={(e) => onUpdate(point.id, { description: e.target.value })}
          placeholder="コントロールの説明（岩、分岐など）"
          rows={3}
        />
      </div>

      <div className={styles.posInfo}>
        緯度 {point.position[1].toFixed(6)} / 経度 {point.position[0].toFixed(6)}
      </div>
    </div>
  )
}
