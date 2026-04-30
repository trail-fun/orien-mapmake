export type PointType = 'start' | 'normal' | 'finish'

export type BaseMapId =
  | 'osm'
  | 'gsi-std'
  | 'gsi-pale'
  | 'gsi-blank'
  | 'gsi-photo'
  | 'gsi-hillshade'

/** CP ラベルの表示位置設定（normal type のみ使用） */
export interface LabelSettings {
  /** マーカー中心からの距離（px） */
  offsetDistance: number
  /** 角度（度）: 0=右, 90=上, 180=左, 270=下 */
  angle: number
  /** フォントサイズ（px） */
  fontSize: number
}

export const DEFAULT_LABEL_SETTINGS: LabelSettings = {
  offsetDistance: 40,
  angle: 45,
  fontSize: 32,
}

export interface CoursePoint {
  id: string
  type: PointType
  /** コース順序: start=0, normal=1,2,…, finish=末尾 */
  order: number
  /** 地図上・説明カードに表示するラベル (例: "1", "2", "F") */
  displayLabel: string
  /** [longitude, latitude] */
  position: [number, number]
  description: string
  /** CP ラベルの表示位置設定 */
  label?: LabelSettings
}

export interface MarkerTypeSettings {
  radius: number      // マーカー半径（px）
  strokeWidth: number // マーカー外周の線の太さ（px）
}

export interface MarkerSettings {
  start: MarkerTypeSettings
  normal: MarkerTypeSettings
  finish: MarkerTypeSettings
  routeWidth: number    // コース線の太さ（px）
  markerColor: string   // マーカー外周の色（hex）
  labelColor: string    // CP ラベルの色（hex）
  routeColor: string    // コース線の色（hex）
  routeVisible: boolean // コース線の表示・非表示
}

export const DEFAULT_MARKER_SETTINGS: MarkerSettings = {
  start:  { radius: 14, strokeWidth: 2.5 },
  normal: { radius: 14, strokeWidth: 2.5 },
  finish: { radius: 14, strokeWidth: 2.5 },
  routeWidth: 1.5,
  markerColor: '#dc2626',
  labelColor:  '#dc2626',
  routeColor:  '#dc2626',
  routeVisible: true,
}

export interface CourseFile {
  version: '2.0'
  name: string
  points: CoursePoint[]
  markerSettings?: MarkerSettings
}
