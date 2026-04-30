import { useEffect, useRef } from 'react'
import Map from 'ol/Map'
import View from 'ol/View'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import Collection from 'ol/Collection'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import MultiLineString from 'ol/geom/MultiLineString'
import { fromLonLat, toLonLat } from 'ol/proj'
import { Modify, defaults as defaultInteractions } from 'ol/interaction'
import { defaults as defaultControls } from 'ol/control'
import ScaleLine from 'ol/control/ScaleLine'
import Style from 'ol/style/Style'
import Stroke from 'ol/style/Stroke'
import Fill from 'ol/style/Fill'
import CircleStyle from 'ol/style/Circle'
import RegularShape from 'ol/style/RegularShape'
import Text from 'ol/style/Text'
import 'ol/ol.css'
import { useCourseStore } from '../../store/courseStore'
import { setMapInstance } from './mapInstance'
import { getBaseMapSource } from './baseMaps'
import type { CoursePoint, MarkerSettings, MarkerTypeSettings } from '../../store/types'
import { DEFAULT_LABEL_SETTINGS } from '../../store/types'

/** hex カラーを選択状態用に白方向へ 60% 明るくする */
function lightenHex(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  const mix = (c: number) => Math.min(255, Math.round(c + (255 - c) * 0.6)).toString(16).padStart(2, '0')
  return `#${mix(r)}${mix(g)}${mix(b)}`
}

/** hex + alpha → rgba 文字列 */
function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

const LINE_GAP_PX = 3

function pointStyle(
  cp: CoursePoint,
  selected: boolean,
  ms: MarkerTypeSettings,
  markerColor: string,
  labelColor: string,
): Style[] {
  const mColor = selected ? lightenHex(markerColor) : markerColor
  const lColor = selected ? lightenHex(labelColor)  : labelColor
  const { radius, strokeWidth } = ms
  const sw = selected ? strokeWidth + 0.5 : strokeWidth
  const styles: Style[] = []

  if (cp.type === 'start') {
    styles.push(new Style({
      image: new RegularShape({
        points: 3, radius, angle: 0,
        fill: new Fill({ color: 'transparent' }),
        stroke: new Stroke({ color: mColor, width: sw }),
      }),
    }))
  } else if (cp.type === 'finish') {
    const innerRadius = Math.max(Math.round(radius * 0.64), 4)
    styles.push(
      new Style({ image: new CircleStyle({ radius,       fill: new Fill({ color: 'transparent' }), stroke: new Stroke({ color: mColor, width: sw }) }) }),
      new Style({ image: new CircleStyle({ radius: innerRadius, fill: new Fill({ color: 'transparent' }), stroke: new Stroke({ color: mColor, width: sw }) }) }),
    )
  } else {
    const lbl = cp.label ?? DEFAULT_LABEL_SETTINGS
    const angleRad = (lbl.angle * Math.PI) / 180
    const offsetX = lbl.offsetDistance * Math.cos(angleRad)
    const offsetY = -lbl.offsetDistance * Math.sin(angleRad)
    styles.push(
      new Style({
        image: new CircleStyle({
          radius,
          fill: new Fill({ color: 'transparent' }),
          stroke: new Stroke({ color: mColor, width: sw }),
        }),
      }),
      new Style({
        text: new Text({
          text: cp.displayLabel,
          font: `bold ${lbl.fontSize}px sans-serif`,
          fill: new Fill({ color: lColor }),
          offsetX,
          offsetY,
        }),
      }),
    )
  }
  return styles
}

function computeRouteSegments(
  sorted: CoursePoint[],
  ms: MarkerSettings,
  resolution: number,
): number[][][] {
  const segments: number[][][] = []
  for (let i = 0; i < sorted.length - 1; i++) {
    const [x1, y1] = fromLonLat(sorted[i].position)
    const [x2, y2] = fromLonLat(sorted[i + 1].position)
    const dx = x2 - x1
    const dy = y2 - y1
    const len = Math.sqrt(dx * dx + dy * dy)
    const r1 = (ms[sorted[i].type].radius     + LINE_GAP_PX) * resolution
    const r2 = (ms[sorted[i + 1].type].radius + LINE_GAP_PX) * resolution
    if (len <= r1 + r2) continue
    const ux = dx / len
    const uy = dy / len
    segments.push([
      [x1 + ux * r1, y1 + uy * r1],
      [x2 - ux * r2, y2 - uy * r2],
    ])
  }
  return segments
}

function refreshRouteGeometries(source: VectorSource, resolution: number) {
  const { markerSettings } = useCourseStore.getState()
  source.getFeatures().forEach((f) => {
    const sorted = f.get('sortedPoints') as CoursePoint[] | undefined
    if (!sorted || sorted.length < 2) return
    const segs = computeRouteSegments(sorted, markerSettings, resolution)
    f.setGeometry(new MultiLineString(segs.length ? segs : []))
  })
}

export default function MapView() {
  const mapRef = useRef<HTMLDivElement>(null)
  const olMapRef = useRef<Map | null>(null)
  const courseSourceRef = useRef<VectorSource>(new VectorSource())
  const routeSourceRef  = useRef<VectorSource>(new VectorSource())
  const baseTileRef     = useRef<TileLayer | null>(null)
  const selectedFeaturesRef = useRef<Collection<Feature>>(new Collection())
  const nudgeTimerRef   = useRef<ReturnType<typeof setTimeout> | null>(null)

  const {
    points, selectedId, addMode,
    addPoint, movePoint, removePoint, setAddMode,
    undo, redo,
    baseMap,
    markerSettings,
  } = useCourseStore()

  // 初期化（一度だけ）
  useEffect(() => {
    if (!mapRef.current || olMapRef.current) return

    const courseLayer = new VectorLayer({ source: courseSourceRef.current, zIndex: 10 })

    const routeLayer = new VectorLayer({
      source: routeSourceRef.current,
      zIndex: 5,
      style: () => {
        const { markerSettings: ms } = useCourseStore.getState()
        if (!ms.routeVisible) return []
        return new Style({
          stroke: new Stroke({ color: hexToRgba(ms.routeColor, 0.55), width: ms.routeWidth }),
        })
      },
    })

    const baseTile = new TileLayer({ source: getBaseMapSource(useCourseStore.getState().baseMap), zIndex: 0 })
    baseTileRef.current = baseTile

    const modifyInteraction = new Modify({ features: selectedFeaturesRef.current })
    modifyInteraction.on('modifyend', (e) => {
      e.features.forEach((f) => {
        const id = (f as Feature).get('cpId') as string
        const geom = (f as Feature).getGeometry() as Point
        const [lon, lat] = toLonLat(geom.getCoordinates())
        movePoint(id, [lon, lat])
      })
    })

    const map = new Map({
      target: mapRef.current,
      layers: [baseTile, routeLayer, courseLayer],
      view: new View({ center: fromLonLat([135.5, 35.0]), zoom: 14 }),
      interactions: defaultInteractions(),
      controls: defaultControls().extend([new ScaleLine({ units: 'metric' })]),
    })
    map.addInteraction(modifyInteraction)

    map.getView().on('change:resolution', () => {
      const res = map.getView().getResolution() ?? 1
      refreshRouteGeometries(routeSourceRef.current, res)
    })

    // CP ダブルクリック → ラベル位置設定ダイアログ
    map.on('dblclick', (e) => {
      let foundId: string | null = null
      map.forEachFeatureAtPixel(e.pixel, (f, layer) => {
        if (layer === courseLayer) {
          foundId = (f as Feature).get('cpId') as string
          return true
        }
      })
      if (foundId) {
        e.preventDefault()
        useCourseStore.getState().setLabelEditingId(foundId)
      }
    })

    // 地図クリック → ポイント選択 or 追加
    map.on('click', (e) => {
      const state = useCourseStore.getState()

      let clickedId: string | null = null
      map.forEachFeatureAtPixel(e.pixel, (f, layer) => {
        if (layer === courseLayer) {
          clickedId = (f as Feature).get('cpId') as string
          return true
        }
      })

      if (clickedId) {
        useCourseStore.getState().setSelected(clickedId)
        return
      }

      if (state.addMode) {
        const [lon, lat] = toLonLat(e.coordinate)
        const sorted = [...state.points].sort((a, b) => a.order - b.order)
        const order = sorted.length === 0 ? 0 : sorted[sorted.length - 1].order + 1
        const type = state.nextType
        const label = type === 'start' ? 'S' : type === 'finish' ? 'F' : String(
          state.points.filter((p) => p.type === 'normal').length + 1
        )
        state.addPoint({
          id: crypto.randomUUID(),
          type,
          order,
          displayLabel: label,
          position: [lon, lat],
          description: '',
        })
      } else {
        useCourseStore.getState().setSelected(null)
      }
    })

    olMapRef.current = map
    setMapInstance(map)

    return () => {
      map.setTarget(undefined)
      olMapRef.current = null
      setMapInstance(null)
    }
  }, [movePoint, addPoint])

  // キーボードショートカット
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      if (e.key === 'Escape') { setAddMode(false); return }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        const { selectedId } = useCourseStore.getState()
        if (selectedId) {
          removePoint(selectedId)
          selectedFeaturesRef.current.clear()
        }
        return
      }

      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault()
        if (e.shiftKey) { redo() } else { undo() }
        return
      }

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        const { selectedId } = useCourseStore.getState()
        if (!selectedId || !olMapRef.current) return
        e.preventDefault()
        const res = olMapRef.current.getView().getResolution() ?? 1
        const step = e.shiftKey ? res * 10 : res
        const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0
        const dy = e.key === 'ArrowUp'    ? step : e.key === 'ArrowDown'  ? -step : 0

        const f = courseSourceRef.current.getFeatures().find((f) => f.get('cpId') === selectedId)
        if (f) (f.getGeometry() as Point).translate(dx, dy)

        if (nudgeTimerRef.current) clearTimeout(nudgeTimerRef.current)
        nudgeTimerRef.current = setTimeout(() => {
          const f2 = courseSourceRef.current.getFeatures().find((f) => f.get('cpId') === selectedId)
          if (!f2) return
          const [lon, lat] = toLonLat((f2.getGeometry() as Point).getCoordinates())
          movePoint(selectedId, [lon, lat])
        }, 300)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setAddMode, removePoint, undo, redo, movePoint])

  // ポイントを OL ソースに同期
  useEffect(() => {
    const source = courseSourceRef.current
    const routeSource = routeSourceRef.current
    source.clear()
    routeSource.clear()

    const sorted = [...points].sort((a, b) => a.order - b.order)

    sorted.forEach((cp) => {
      const f = new Feature({ geometry: new Point(fromLonLat(cp.position)) })
      f.set('cpId', cp.id)
      f.setStyle(pointStyle(cp, cp.id === selectedId, markerSettings[cp.type], markerSettings.markerColor, markerSettings.labelColor))
      source.addFeature(f)
    })

    if (sorted.length >= 2) {
      const routeFeature = new Feature()
      routeFeature.set('sortedPoints', sorted)
      const res = olMapRef.current?.getView().getResolution() ?? 9.55
      const segs = computeRouteSegments(sorted, markerSettings, res)
      routeFeature.setGeometry(new MultiLineString(segs.length ? segs : []))
      routeSource.addFeature(routeFeature)
    }

    selectedFeaturesRef.current.clear()
    if (selectedId) {
      const f = source.getFeatures().find((f) => f.get('cpId') === selectedId)
      if (f) selectedFeaturesRef.current.push(f)
    }
  }, [points, selectedId, markerSettings])

  useEffect(() => {
    baseTileRef.current?.setSource(getBaseMapSource(baseMap))
  }, [baseMap])

  const cursor = addMode ? 'crosshair' : 'default'

  return <div ref={mapRef} style={{ width: '100%', height: '100%', cursor }} />
}
