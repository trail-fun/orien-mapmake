import { create } from 'zustand'
import type { CoursePoint, BaseMapId, MarkerSettings, LabelSettings } from './types'
import { DEFAULT_MARKER_SETTINGS } from './types'

const MAX_HISTORY = 50

interface State {
  baseMap: BaseMapId
  courseName: string
  points: CoursePoint[]
  selectedId: string | null
  addMode: boolean
  nextType: 'start' | 'normal' | 'finish'
  canUndo: boolean
  canRedo: boolean
  markerSettings: MarkerSettings
  labelEditingId: string | null
  _history: CoursePoint[][]
  _historyIndex: number
}

interface Actions {
  setBaseMap(id: BaseMapId): void
  setCourseName(name: string): void
  addPoint(p: CoursePoint): void
  updatePoint(id: string, patch: Partial<CoursePoint>): void
  removePoint(id: string): void
  movePoint(id: string, position: [number, number]): void
  reorderPoints(orderedIds: string[]): void
  setSelected(id: string | null): void
  setAddMode(v: boolean): void
  setNextType(t: 'start' | 'normal' | 'finish'): void
  setMarkerSettings(s: MarkerSettings): void
  setLabelSettings(id: string, label: LabelSettings): void
  setLabelEditingId(id: string | null): void
  relabelNormals(): void
  undo(): void
  redo(): void
  loadCourse(name: string, points: CoursePoint[], markerSettings?: MarkerSettings): void
}

type Store = State & Actions

function pushHistory(state: Store, newPoints: CoursePoint[]): Partial<Store> {
  const trimmed = state._history.slice(0, state._historyIndex + 1)
  const next = [...trimmed, newPoints].slice(-MAX_HISTORY)
  return {
    points: newPoints,
    _history: next,
    _historyIndex: next.length - 1,
    canUndo: next.length > 1,
    canRedo: false,
  }
}

export const useCourseStore = create<Store>((set) => ({
  baseMap: 'gsi-std',
  courseName: '新しいコース',
  points: [],
  selectedId: null,
  addMode: false,
  nextType: 'normal',
  canUndo: false,
  canRedo: false,
  markerSettings: DEFAULT_MARKER_SETTINGS,
  labelEditingId: null,
  _history: [[]],
  _historyIndex: 0,

  setBaseMap: (id) => set({ baseMap: id }),
  setCourseName: (name) => set({ courseName: name }),
  setMarkerSettings: (s) => set({ markerSettings: s }),

  addPoint: (p) =>
    set((s) => ({ ...pushHistory(s, [...s.points, p]), selectedId: p.id })),

  updatePoint: (id, patch) =>
    set((s) => {
      const newPoints = s.points.map((p) => (p.id === id ? { ...p, ...patch } : p))
      return pushHistory(s, newPoints)
    }),

  removePoint: (id) =>
    set((s) => {
      const newPoints = s.points.filter((p) => p.id !== id)
      return { ...pushHistory(s, newPoints), selectedId: null }
    }),

  movePoint: (id, position) =>
    set((s) => {
      const newPoints = s.points.map((p) => (p.id === id ? { ...p, position } : p))
      return pushHistory(s, newPoints)
    }),

  reorderPoints: (orderedIds) =>
    set((s) => {
      const map = new Map(s.points.map((p) => [p.id, p]))
      const newPoints = orderedIds
        .map((id, i) => {
          const p = map.get(id)
          return p ? { ...p, order: i } : null
        })
        .filter(Boolean) as CoursePoint[]
      return pushHistory(s, newPoints)
    }),

  setSelected: (id) => set({ selectedId: id }),
  setAddMode: (v) => set({ addMode: v }),
  setNextType: (t) => set({ nextType: t }),
  setLabelEditingId: (id) => set({ labelEditingId: id }),

  setLabelSettings: (id, label) =>
    set((s) => {
      const newPoints = s.points.map((p) => (p.id === id ? { ...p, label } : p))
      return pushHistory(s, newPoints)
    }),

  relabelNormals: () =>
    set((s) => {
      const normals = s.points.filter((p) => p.type === 'normal').sort((a, b) => a.order - b.order)
      const labelMap = new Map(normals.map((p, i) => [p.id, String(i + 1)]))
      const newPoints = s.points.map((p) => labelMap.has(p.id) ? { ...p, displayLabel: labelMap.get(p.id)! } : p)
      return pushHistory(s, newPoints)
    }),

  undo: () =>
    set((s) => {
      if (s._historyIndex <= 0) return {}
      const idx = s._historyIndex - 1
      return {
        points: s._history[idx],
        _historyIndex: idx,
        selectedId: null,
        canUndo: idx > 0,
        canRedo: true,
      }
    }),

  redo: () =>
    set((s) => {
      if (s._historyIndex >= s._history.length - 1) return {}
      const idx = s._historyIndex + 1
      return {
        points: s._history[idx],
        _historyIndex: idx,
        selectedId: null,
        canUndo: true,
        canRedo: idx < s._history.length - 1,
      }
    }),

  loadCourse: (name, points, markerSettings) =>
    set((s) => ({
      courseName: name,
      selectedId: null,
      addMode: false,
      markerSettings: markerSettings ?? DEFAULT_MARKER_SETTINGS,
      ...pushHistory(s, points),
    })),
}))
