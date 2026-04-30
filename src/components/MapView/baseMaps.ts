import OSM from 'ol/source/OSM'
import XYZ from 'ol/source/XYZ'
import type { BaseMapId } from '../../store/types'

export interface BaseMapDef {
  id: BaseMapId
  label: string
  attribution: string
}

export const BASE_MAP_DEFS: BaseMapDef[] = [
  {
    id: 'osm',
    label: 'OpenStreetMap',
    attribution: '© OpenStreetMap contributors',
  },
  {
    id: 'gsi-std',
    label: '国土地理院 標準地図',
    attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank">国土地理院</a>',
  },
  {
    id: 'gsi-pale',
    label: '国土地理院 淡色地図',
    attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank">国土地理院</a>',
  },
  {
    id: 'gsi-blank',
    label: '国土地理院 白地図',
    attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank">国土地理院</a>',
  },
  {
    id: 'gsi-photo',
    label: '国土地理院 写真',
    attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank">国土地理院</a>',
  },
  {
    id: 'gsi-hillshade',
    label: '国土地理院 陰影起伏図',
    attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank">国土地理院</a>',
  },
]

const GSI_ATTR = '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank">国土地理院</a>'

export function getBaseMapSource(id: BaseMapId): OSM | XYZ {
  switch (id) {
    case 'osm':
      return new OSM()

    case 'gsi-std':
      return new XYZ({
        url: 'https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png',
        attributions: GSI_ATTR,
        maxZoom: 18,
      })

    case 'gsi-pale':
      return new XYZ({
        url: 'https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',
        attributions: GSI_ATTR,
        maxZoom: 18,
      })

    case 'gsi-blank':
      return new XYZ({
        url: 'https://cyberjapandata.gsi.go.jp/xyz/blank/{z}/{x}/{y}.png',
        attributions: GSI_ATTR,
        maxZoom: 14,
      })

    case 'gsi-photo':
      return new XYZ({
        url: 'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',
        attributions: GSI_ATTR,
        maxZoom: 18,
      })

    case 'gsi-hillshade':
      return new XYZ({
        url: 'https://cyberjapandata.gsi.go.jp/xyz/hillshademap/{z}/{x}/{y}.png',
        attributions: GSI_ATTR,
        maxZoom: 16,
      })
  }
}
