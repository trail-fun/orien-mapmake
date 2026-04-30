import type Map from 'ol/Map'

let _map: Map | null = null

export function setMapInstance(m: Map | null) {
  _map = m
}

export function getMapInstance(): Map | null {
  return _map
}
