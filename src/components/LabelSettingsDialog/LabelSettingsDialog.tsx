import { useState, useRef } from 'react'
import { useCourseStore } from '../../store/courseStore'
import type { LabelSettings, PointType } from '../../store/types'
import { DEFAULT_LABEL_SETTINGS } from '../../store/types'
import styles from './LabelSettingsDialog.module.css'

const PREVIEW_R = 80
const MARKER_R  = 18

const TYPE_TITLE: Record<PointType, string> = {
  start: 'スタート',
  normal: 'CP',
  finish: 'フィニッシュ',
}

export default function LabelSettingsDialog() {
  const { labelEditingId, points, setLabelEditingId, updatePoint } = useCourseStore()
  const point = points.find((p) => p.id === labelEditingId)

  const [draft, setDraft] = useState<LabelSettings>(() =>
    point?.label ? { ...point.label } : { ...DEFAULT_LABEL_SETTINGS }
  )
  const [displayLabel, setDisplayLabel] = useState(() => point?.displayLabel ?? '')
  const [posLon, setPosLon] = useState(() => point?.position[0].toFixed(6) ?? '')
  const [posLat, setPosLat] = useState(() => point?.position[1].toFixed(6) ?? '')

  const svgRef = useRef<SVGSVGElement>(null)
  const isDragging = useRef(false)

  if (!point) return null

  const isNormal = point.type === 'normal'

  function close() { setLabelEditingId(null) }

  function handleApply() {
    if (!labelEditingId) return
    const lon = parseFloat(posLon)
    const lat = parseFloat(posLat)
    const position: [number, number] = (!isNaN(lon) && !isNaN(lat)) ? [lon, lat] : point!.position
    updatePoint(labelEditingId, {
      label: isNormal ? draft : undefined,
      position,
      displayLabel: displayLabel || point!.displayLabel,
    })
    close()
  }

  function clampNum(v: number, min: number, max: number) {
    return Math.min(max, Math.max(min, v))
  }

  function updateAngleFromEvent(e: React.MouseEvent<SVGSVGElement>) {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const cx = rect.width / 2
    const cy = rect.height / 2
    const x = e.clientX - rect.left - cx
    const y = -(e.clientY - rect.top - cy)
    const angle = Math.round((Math.atan2(y, x) * 180) / Math.PI)
    setDraft((d) => ({ ...d, angle: (angle + 360) % 360 }))
  }

  function onSvgMouseDown(e: React.MouseEvent<SVGSVGElement>) {
    isDragging.current = true
    updateAngleFromEvent(e)
  }
  function onSvgMouseMove(e: React.MouseEvent<SVGSVGElement>) {
    if (isDragging.current) updateAngleFromEvent(e)
  }
  function onSvgMouseUp() { isDragging.current = false }

  const angleRad = (draft.angle * Math.PI) / 180
  const previewDist = Math.min(draft.offsetDistance, PREVIEW_R - MARKER_R - 4)
  const lx = PREVIEW_R + previewDist * Math.cos(angleRad)
  const ly = PREVIEW_R - previewDist * Math.sin(angleRad)

  return (
    <div className={styles.overlay} onClick={(e) => { if (e.target === e.currentTarget) close() }}>
      <div className={styles.dialog}>
        <div className={styles.header}>
          <span className={styles.title}>
            ラベル詳細設定 — {TYPE_TITLE[point.type]} {point.displayLabel}
          </span>
          <button className={styles.closeBtn} onClick={close}>✕</button>
        </div>

        <div className={styles.body}>
          {/* normalのみ: インタラクティブプレビュー */}
          {isNormal && (
            <div className={styles.previewWrap}>
              <svg
                ref={svgRef}
                width={PREVIEW_R * 2}
                height={PREVIEW_R * 2}
                className={styles.previewSvg}
                onMouseDown={onSvgMouseDown}
                onMouseMove={onSvgMouseMove}
                onMouseUp={onSvgMouseUp}
                onMouseLeave={onSvgMouseUp}
              >
                <circle cx={PREVIEW_R} cy={PREVIEW_R} r={PREVIEW_R - 2} fill="none" stroke="#333" strokeWidth="1" strokeDasharray="4 3" />
                <circle cx={PREVIEW_R} cy={PREVIEW_R} r={MARKER_R} fill="none" stroke="#dc2626" strokeWidth="2" />
                <text
                  x={lx} y={ly}
                  textAnchor="middle" dominantBaseline="central"
                  fontSize={Math.max(draft.fontSize * 0.9, 7)}
                  fill="#dc2626"
                  fontWeight="bold"
                  style={{ userSelect: 'none' }}
                >
                  {displayLabel || point.displayLabel}
                </text>
                <line
                  x1={PREVIEW_R} y1={PREVIEW_R}
                  x2={PREVIEW_R + (MARKER_R + 4) * Math.cos(angleRad)}
                  y2={PREVIEW_R - (MARKER_R + 4) * Math.sin(angleRad)}
                  stroke="#555" strokeWidth="1"
                />
                <circle cx={lx} cy={ly} r={5} fill="#dc2626" opacity="0.4" style={{ cursor: 'grab' }} />
              </svg>
              <span className={styles.previewHint}>クリック・ドラッグで角度を設定</span>
            </div>
          )}

          <div className={styles.fields}>
            {/* ラベルテキスト */}
            <div className={styles.field}>
              <label className={styles.fieldLabel}>ラベル</label>
              <div className={styles.inputWrap}>
                <input
                  type="text"
                  className={`${styles.numInput} ${styles.coordInput}`}
                  value={displayLabel}
                  onChange={(e) => setDisplayLabel(e.target.value)}
                />
              </div>
            </div>

            {/* normalのみ: オフセット・角度・フォントサイズ */}
            {isNormal && (
              <>
                <div className={styles.divider} />
                <div className={styles.field}>
                  <label className={styles.fieldLabel}>オフセット距離</label>
                  <div className={styles.inputWrap}>
                    <input
                      type="number" min={14} max={80} step={1}
                      className={styles.numInput}
                      value={draft.offsetDistance}
                      onChange={(e) => setDraft((d) => ({ ...d, offsetDistance: clampNum(+e.target.value, 14, 80) }))}
                    />
                    <span className={styles.unit}>px</span>
                  </div>
                </div>
                <div className={styles.field}>
                  <label className={styles.fieldLabel}>角度</label>
                  <div className={styles.inputWrap}>
                    <input
                      type="number" min={0} max={359} step={1}
                      className={styles.numInput}
                      value={draft.angle}
                      onChange={(e) => setDraft((d) => ({ ...d, angle: (clampNum(+e.target.value, 0, 359) + 360) % 360 }))}
                    />
                    <span className={styles.unit}>° （0=右 90=上）</span>
                  </div>
                </div>
                <div className={styles.field}>
                  <label className={styles.fieldLabel}>フォントサイズ</label>
                  <div className={styles.inputWrap}>
                    <input
                      type="number" min={6} max={200} step={1}
                      className={styles.numInput}
                      value={draft.fontSize}
                      onChange={(e) => setDraft((d) => ({ ...d, fontSize: clampNum(+e.target.value, 6, 200) }))}
                    />
                    <span className={styles.unit}>px</span>
                  </div>
                </div>
              </>
            )}

            {/* 座標 */}
            <div className={styles.divider} />
            <div className={styles.field}>
              <label className={styles.fieldLabel}>経度</label>
              <div className={styles.inputWrap}>
                <input
                  type="text"
                  className={`${styles.numInput} ${styles.coordInput}`}
                  value={posLon}
                  onChange={(e) => setPosLon(e.target.value)}
                />
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel}>緯度</label>
              <div className={styles.inputWrap}>
                <input
                  type="text"
                  className={`${styles.numInput} ${styles.coordInput}`}
                  value={posLat}
                  onChange={(e) => setPosLat(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className={styles.footer}>
          <button className={styles.cancelBtn} onClick={close}>キャンセル</button>
          <button className={styles.applyBtn} onClick={handleApply}>適用</button>
        </div>
      </div>
    </div>
  )
}
