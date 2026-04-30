import { useState } from 'react'
import { useCourseStore } from '../../store/courseStore'
import type { MarkerSettings, MarkerTypeSettings, PointType } from '../../store/types'
import styles from './MarkerSettingsDialog.module.css'

interface Props {
  onClose: () => void
}

const TYPE_LABELS: Record<PointType, string> = {
  start: 'スタート',
  normal: 'CP',
  finish: 'フィニッシュ',
}
const TYPES: PointType[] = ['start', 'normal', 'finish']

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}

function NumInput({
  value, onChange, min, max, step,
}: {
  value: number; onChange: (v: number) => void; min: number; max: number; step: number
}) {
  return (
    <input
      type="number"
      className={styles.numInput}
      value={value}
      min={min} max={max} step={step}
      onChange={(e) => onChange(clamp(parseFloat(e.target.value) || min, min, max))}
    />
  )
}

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className={styles.colorRow}>
      <span className={styles.colorLabel}>{label}</span>
      <div className={styles.colorWrap}>
        <input
          type="color"
          className={styles.colorInput}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <span className={styles.colorHex}>{value}</span>
      </div>
    </div>
  )
}

export default function MarkerSettingsDialog({ onClose }: Props) {
  const { markerSettings, setMarkerSettings, relabelNormals } = useCourseStore()
  const [draft, setDraft] = useState<MarkerSettings>(() => JSON.parse(JSON.stringify(markerSettings)))

  function setType(type: PointType, patch: Partial<MarkerTypeSettings>) {
    setDraft((d) => ({ ...d, [type]: { ...d[type], ...patch } }))
  }

  function handleApply() {
    setMarkerSettings(draft)
    onClose()
  }

  return (
    <div className={styles.overlay} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={styles.dialog}>
        <div className={styles.header}>
          <span className={styles.title}>マーカー全体設定</span>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        <div className={styles.body}>
          {/* サイズ・線の太さ（種別ごと） */}
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.thLabel}></th>
                <th className={styles.th}>サイズ（半径px）</th>
                <th className={styles.th}>線の太さ（px）</th>
              </tr>
            </thead>
            <tbody>
              {TYPES.map((type) => (
                <tr key={type}>
                  <td className={styles.tdLabel}>{TYPE_LABELS[type]}</td>
                  <td className={styles.td}>
                    <NumInput value={draft[type].radius} min={4} max={60} step={1}
                      onChange={(v) => setType(type, { radius: v })} />
                  </td>
                  <td className={styles.td}>
                    <NumInput value={draft[type].strokeWidth} min={0.5} max={10} step={0.5}
                      onChange={(v) => setType(type, { strokeWidth: v })} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className={styles.divider} />

          {/* コース線 */}
          <div className={styles.routeRow}>
            <span className={styles.routeLabel}>コース線の太さ（px）</span>
            <NumInput value={draft.routeWidth} min={0.5} max={10} step={0.5}
              onChange={(v) => setDraft((d) => ({ ...d, routeWidth: v }))} />
          </div>

          <div className={styles.divider} />

          {/* 色設定 */}
          <div className={styles.colorSection}>
            <ColorRow label="マーカーの色" value={draft.markerColor}
              onChange={(v) => setDraft((d) => ({ ...d, markerColor: v }))} />
            <ColorRow label="ラベルの色" value={draft.labelColor}
              onChange={(v) => setDraft((d) => ({ ...d, labelColor: v }))} />
            <div className={styles.colorRow}>
              <span className={styles.colorLabel}>ラインの色</span>
              <div className={styles.colorWrap}>
                <input type="color" className={styles.colorInput} value={draft.routeColor}
                  onChange={(e) => setDraft((d) => ({ ...d, routeColor: e.target.value }))} />
                <span className={styles.colorHex}>{draft.routeColor}</span>
                <label className={styles.visToggle}>
                  <input
                    type="checkbox"
                    checked={draft.routeVisible}
                    onChange={(e) => setDraft((d) => ({ ...d, routeVisible: e.target.checked }))}
                  />
                  <span className={styles.visLabel}>表示</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.footer}>
          <button
            className={styles.autoLabelBtn}
            onClick={() => { relabelNormals(); onClose() }}
            title="ノーマルCPの順番を1から自動でラベルに設定"
          >
            ラベル自動付与
          </button>
          <div className={styles.footerRight}>
            <button className={styles.cancelBtn} onClick={onClose}>キャンセル</button>
            <button className={styles.applyBtn} onClick={handleApply}>適用</button>
          </div>
        </div>
      </div>
    </div>
  )
}
