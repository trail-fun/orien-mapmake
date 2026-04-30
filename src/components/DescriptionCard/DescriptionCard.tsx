import { useCourseStore } from '../../store/courseStore'
import styles from './DescriptionCard.module.css'

export default function DescriptionCard() {
  const { courseName, points } = useCourseStore()

  const sorted = [...points].sort((a, b) => a.order - b.order)
  const normalPoints = sorted.filter((p) => p.type === 'normal')
  const start  = sorted.find((p) => p.type === 'start')
  const finish = sorted.find((p) => p.type === 'finish')

  return (
    <div className={styles.card} id="description-card">
      <div className={styles.header}>
        <div className={styles.courseName}>{courseName}</div>
        <div className={styles.meta}>
          {points.length} ポイント / CP {normalPoints.length}
        </div>
      </div>

      <table className={styles.table}>
        <thead>
          <tr>
            <th className={styles.thNo}>No.</th>
            <th className={styles.thLabel}>記号</th>
            <th className={styles.thDesc}>説明</th>
          </tr>
        </thead>
        <tbody>
          {start && (
            <tr className={styles.rowSpecial}>
              <td className={styles.tdNo}>S</td>
              <td className={styles.tdLabel}>{start.displayLabel}</td>
              <td className={styles.tdDesc}>{start.description || '—'}</td>
            </tr>
          )}
          {normalPoints.map((cp, i) => (
            <tr key={cp.id} className={i % 2 === 0 ? styles.rowEven : styles.rowOdd}>
              <td className={styles.tdNo}>{i + 1}</td>
              <td className={styles.tdLabel}>{cp.displayLabel}</td>
              <td className={styles.tdDesc}>{cp.description || '—'}</td>
            </tr>
          ))}
          {finish && (
            <tr className={styles.rowSpecial}>
              <td className={styles.tdNo}>F</td>
              <td className={styles.tdLabel}>{finish.displayLabel}</td>
              <td className={styles.tdDesc}>{finish.description || '—'}</td>
            </tr>
          )}
        </tbody>
      </table>

      {points.length === 0 && (
        <div className={styles.empty}>ポイントを追加するとここに表示されます</div>
      )}
    </div>
  )
}
