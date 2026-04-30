import { useCourseStore } from '../../store/courseStore'
import styles from './StatusBar.module.css'

export default function StatusBar() {
  const { points, selectedId, addMode } = useCourseStore()
  const sel = points.find((p) => p.id === selectedId)

  const hint = addMode
    ? '地図をクリックしてポイントを追加 | Escape: 追加モード終了'
    : sel
    ? `選択中: ${sel.displayLabel} | ドラッグで移動 | ↑↓←→ 微調整 (Shift: 10px) | Delete: 削除`
    : 'ポイントをクリックして選択 | ヘッダーの「追加」で追加モード'

  return (
    <div className={styles.bar}>
      <span className={`${styles.mode} ${addMode ? styles.adding : ''}`}>
        {addMode ? '✚ 追加モード' : sel ? `選択: ${sel.displayLabel}` : '選択なし'}
      </span>
      <span className={styles.hint}>{hint}</span>
      <span className={styles.spacer} />
      <span className={styles.count}>
        CP {points.filter((p) => p.type === 'normal').length} / 計 {points.length} ポイント
      </span>
    </div>
  )
}
