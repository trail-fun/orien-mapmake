import Header from './components/Header/Header'
import MapView from './components/MapView/MapView'
import CoursePanel from './components/CoursePanel/CoursePanel'
import DescriptionCard from './components/DescriptionCard/DescriptionCard'
import StatusBar from './components/StatusBar/StatusBar'
import LabelSettingsDialog from './components/LabelSettingsDialog/LabelSettingsDialog'
import { useCourseStore } from './store/courseStore'
import styles from './App.module.css'

export default function App() {
  const { labelEditingId } = useCourseStore()

  return (
    <div className={styles.app}>
      <Header />
      <div className={styles.main}>
        <CoursePanel />
        <div className={styles.mapArea}>
          <MapView />
        </div>
        <DescriptionCard />
      </div>
      <StatusBar />
      {labelEditingId && <LabelSettingsDialog />}
    </div>
  )
}
