import React, { useCallback, useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import {
  Camera,
  Compass,
  Eye,
  Globe2,
  Layers,
  Loader2,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Moon,
  Mountain,
  RotateCcw,
  Satellite,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { NormalizedLandmark, TrackedHand, TrackingStatus } from '@/types/hand'

export interface AtlasCanvasProps {
  videoRef: React.RefObject<HTMLVideoElement | null>
  hands: TrackedHand[]
  cameraActive: boolean
  cameraError?: string | null
  trackingStatus?: TrackingStatus
  onStartCamera?: () => void
  debugMode?: boolean
}

type MapLayerId = 'terrain' | 'satellite' | 'streets' | 'dark'

interface LayerOption {
  id: MapLayerId
  label: string
  sub: string
  accent: string
  icon: React.ComponentType<{ className?: string }>
}

const LAYER_OPTIONS: LayerOption[] = [
  { id: 'terrain', label: 'Terrain', sub: 'Relief & Batas', accent: '#34f5c5', icon: Mountain },
  { id: 'satellite', label: 'Satelit', sub: 'Citra Nyata HD', accent: '#7dd3fc', icon: Satellite },
  { id: 'streets', label: 'Streets', sub: 'Jalan & Kota', accent: '#fbbf24', icon: MapIcon },
  { id: 'dark', label: 'Dark Holo', sub: 'Obsidian Night', accent: '#c084fc', icon: Moon },
]

interface QuickPlace {
  id: string
  label: string
  lng: number
  lat: number
  zoom: number
}

const QUICK_PLACES: QuickPlace[] = [
  { id: 'indonesia', label: 'Indonesia', lng: 117.5, lat: -2.2, zoom: 4.4 },
  { id: 'jakarta', label: 'Jakarta', lng: 106.8272, lat: -6.1751, zoom: 15.4 },
  { id: 'bali', label: 'Bali', lng: 115.1889, lat: -8.6705, zoom: 12.2 },
  { id: 'tokyo', label: 'Tokyo', lng: 139.7005, lat: 35.6595, zoom: 15.6 },
  { id: 'paris', label: 'Paris', lng: 2.2945, lat: 48.8584, zoom: 15.8 },
  { id: 'newyork', label: 'New York', lng: -73.9855, lat: 40.758, zoom: 15.6 },
]

interface SelectedRegion {
  lng: number
  lat: number
  name: string
  subdivision: string
  country: string
  continent: string
  loading: boolean
}

interface SearchHit {
  id: number
  name: string
  admin1?: string
  country?: string
  latitude: number
  longitude: number
}

interface AirTouchTarget {
  id: string
  kind: 'layer' | 'place' | 'reset' | 'zoomRegion' | 'locate'
  el: HTMLButtonElement
  onActivate: () => void
}

function buildAtlasStyle(initialLayer: MapLayerId): maplibregl.StyleSpecification {
  return {
    version: 8,
    projection: { type: 'globe' },
    sources: {
      terrain: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 18,
        attribution: 'Esri World Topo',
      },
      satellite: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 18,
        attribution: 'Esri World Imagery',
      },
      satelliteRoads: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 18,
      },
      satelliteLabels: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 18,
      },
      streets: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 18,
        attribution: 'Esri World Street Map',
      },
      dark: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 16,
        attribution: 'Esri Dark Gray Canvas',
      },
      darkLabels: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 16,
      },
      selectedPin: {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      },
      userLocation: {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      },
    },
    layers: [
      {
        id: 'layer-terrain',
        type: 'raster',
        source: 'terrain',
        layout: { visibility: initialLayer === 'terrain' ? 'visible' : 'none' },
      },
      {
        id: 'layer-satellite',
        type: 'raster',
        source: 'satellite',
        layout: { visibility: initialLayer === 'satellite' ? 'visible' : 'none' },
      },
      {
        id: 'layer-satellite-roads',
        type: 'raster',
        source: 'satelliteRoads',
        layout: { visibility: initialLayer === 'satellite' ? 'visible' : 'none' },
        paint: { 'raster-opacity': 0.9 },
      },
      {
        id: 'layer-satellite-labels',
        type: 'raster',
        source: 'satelliteLabels',
        layout: { visibility: initialLayer === 'satellite' ? 'visible' : 'none' },
        paint: { 'raster-opacity': 0.9 },
      },
      {
        id: 'layer-streets',
        type: 'raster',
        source: 'streets',
        layout: { visibility: initialLayer === 'streets' ? 'visible' : 'none' },
      },
      {
        id: 'layer-dark',
        type: 'raster',
        source: 'dark',
        layout: { visibility: initialLayer === 'dark' ? 'visible' : 'none' },
      },
      {
        id: 'layer-dark-labels',
        type: 'raster',
        source: 'darkLabels',
        layout: { visibility: initialLayer === 'dark' ? 'visible' : 'none' },
        paint: { 'raster-opacity': 0.92 },
      },
      {
        id: 'user-loc-halo',
        type: 'circle',
        source: 'userLocation',
        paint: {
          'circle-radius': 24,
          'circle-color': '#3b82f6',
          'circle-opacity': 0.24,
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#93c5fd',
          'circle-stroke-opacity': 0.85,
        },
      },
      {
        id: 'user-loc-core',
        type: 'circle',
        source: 'userLocation',
        paint: {
          'circle-radius': 7,
          'circle-color': '#2563eb',
          'circle-stroke-width': 3,
          'circle-stroke-color': '#ffffff',
        },
      },
      {
        id: 'selected-pin-halo',
        type: 'circle',
        source: 'selectedPin',
        paint: {
          'circle-radius': 18,
          'circle-color': '#7dd3fc',
          'circle-opacity': 0.24,
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#bae6fd',
          'circle-stroke-opacity': 0.85,
        },
      },
      {
        id: 'selected-pin-core',
        type: 'circle',
        source: 'selectedPin',
        paint: {
          'circle-radius': 5.5,
          'circle-color': '#ffffff',
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#38bdf8',
        },
      },
    ],
  }
}

function formatCoord(val: number, posHem: string, negHem: string): string {
  const hem = val >= 0 ? posHem : negHem
  return `${Math.abs(val).toFixed(4)}° ${hem}`
}

function approxAltitudeLabel(zoom: number): string {
  const km = Math.max(0.015, 24000 / Math.pow(2, zoom - 0.8))
  if (km >= 1000) return `${(km / 1000).toFixed(1)} rb km`
  if (km >= 10) return `${Math.round(km)} km`
  if (km >= 1) return `${km.toFixed(1)} km`
  return `${Math.max(15, Math.round(km * 1000))} m`
}

function targetAutoPitch(zoom: number, tiltEnabled: boolean): number {
  if (!tiltEnabled || zoom <= 13.0) return 0
  const t = Math.min(1, (zoom - 13.0) / 5.0)
  // Safe cap (38°) prevents MapLibre v6 globe near-plane clipping at street level
  return Math.round(t * t * (3 - 2 * t) * 38)
}

// 3D landmark helpers for rock-solid Fist / Open Palm / Point / Peace classification
function dist3(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * 0.75)
}

function jointAngleDeg(
  a: NormalizedLandmark,
  b: NormalizedLandmark,
  c: NormalizedLandmark
): number {
  const v1x = a.x - b.x
  const v1y = a.y - b.y
  const v1z = (a.z - b.z) * 0.65
  const v2x = c.x - b.x
  const v2y = c.y - b.y
  const v2z = (c.z - b.z) * 0.65
  const m1 = Math.hypot(v1x, v1y, v1z)
  const m2 = Math.hypot(v2x, v2y, v2z)
  if (m1 < 1e-5 || m2 < 1e-5) return 180
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y + v1z * v2z) / (m1 * m2)))
  return (Math.acos(cos) * 180) / Math.PI
}

function isFingerStraight(
  lm: NormalizedLandmark[],
  mcp: number,
  pip: number,
  dip: number,
  tip: number,
  strictAngle = 142
): boolean {
  const pipAng = jointAngleDeg(lm[mcp], lm[pip], lm[dip])
  const dipAng = jointAngleDeg(lm[pip], lm[dip], lm[tip])
  const tipD = dist3(lm[0], lm[tip])
  const pipD = dist3(lm[0], lm[pip])
  return pipAng > strictAngle && dipAng > 134 && tipD > pipD * 1.12
}

function isFingerCurled(
  lm: NormalizedLandmark[],
  mcp: number,
  pip: number,
  dip: number,
  tip: number
): boolean {
  const pipAng = jointAngleDeg(lm[mcp], lm[pip], lm[dip])
  const tipD = dist3(lm[0], lm[tip])
  const pipD = dist3(lm[0], lm[pip])
  return pipAng < 126 || tipD < pipD * 1.04
}

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
]

export function AtlasCanvas({
  videoRef,
  hands,
  cameraActive,
  cameraError = null,
  trackingStatus = 'NOT_INITIALIZED',
  onStartCamera,
  debugMode = false,
}: AtlasCanvasProps) {
  const previewVideoRef = useRef<HTMLVideoElement | null>(null)
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const mapReadyRef = useRef(false)

  // Air-Touch target button refs (Layers + Quick Places + Reset + Region Zoom)
  const layerBtnRefs = useRef<Record<MapLayerId, HTMLButtonElement | null>>({
    terrain: null,
    satellite: null,
    streets: null,
    dark: null,
  })
  const placeBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const locateBtnRef = useRef<HTMLButtonElement | null>(null)
  const resetBtnRef = useRef<HTMLButtonElement | null>(null)
  const regionZoomBtnRef = useRef<HTMLButtonElement | null>(null)

  const [activeLayer, setActiveLayer] = useState<MapLayerId>('terrain')
  const [airHoverTargetId, setAirHoverTargetId] = useState<string | null>(null)
  const [monoCamera, setMonoCamera] = useState<boolean>(true)
  const [tilt3D, setTilt3D] = useState<boolean>(true)
  const [locating, setLocating] = useState<boolean>(false)
  const [statusNotice, setStatusNotice] = useState<string | null>(null)
  const [zoomDisplay, setZoomDisplay] = useState<number>(1.85)
  const [centerDisplay, setCenterDisplay] = useState<{ lng: number; lat: number }>({
    lng: 114,
    lat: -2,
  })
  const [selectedRegion, setSelectedRegion] = useState<SelectedRegion | null>(null)
  const [gestureBadge, setGestureBadge] = useState<string>('')
  const [themeToast, setThemeToast] = useState<LayerOption | null>(null)

  // Search box state
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchHit[]>([])
  const [searching, setSearching] = useState(false)

  // Live refs for 60 FPS gesture loop
  const handsRef = useRef<TrackedHand[]>(hands)
  handsRef.current = hands
  const cameraActiveRef = useRef(cameraActive)
  cameraActiveRef.current = cameraActive
  const debugModeRef = useRef(debugMode)
  debugModeRef.current = debugMode
  const activeLayerRef = useRef(activeLayer)
  activeLayerRef.current = activeLayer
  const selectedRegionRef = useRef(selectedRegion)
  selectedRegionRef.current = selectedRegion
  const zoomDisplayRef = useRef(zoomDisplay)
  zoomDisplayRef.current = zoomDisplay
  const tilt3DRef = useRef(tilt3D)
  tilt3DRef.current = tilt3D

  const geocodeAbortRef = useRef<AbortController | null>(null)
  const themeToastTimerRef = useRef<number | null>(null)
  const noticeTimerRef = useRef<number | null>(null)
  const themePulseRef = useRef<{ at: number; color: string } | null>(null)
  const isCameraAnimatingRef = useRef<boolean>(false)
  const stopMomentumRef = useRef<() => void>(() => {})

  const showNotice = useCallback((msg: string) => {
    setStatusNotice(msg)
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current)
    noticeTimerRef.current = window.setTimeout(() => setStatusNotice(null), 3200)
  }, [])

  const inspectCoordinate = useCallback(async (lng: number, lat: number) => {
    const map = mapRef.current
    const normLng = ((((lng + 180) % 360) + 360) % 360) - 180
    const clampedLat = Math.max(-85, Math.min(85, lat))

    if (map && mapReadyRef.current) {
      const src = map.getSource('selectedPin') as maplibregl.GeoJSONSource | undefined
      src?.setData({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [normLng, clampedLat] },
            properties: {},
          },
        ],
      })
    }

    setSelectedRegion({
      lng: normLng,
      lat: clampedLat,
      name: 'Memindai wilayah…',
      subdivision: '',
      country: '',
      continent: '',
      loading: true,
    })

    geocodeAbortRef.current?.abort()
    const ctrl = new AbortController()
    geocodeAbortRef.current = ctrl

    try {
      const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${clampedLat.toFixed(
        5
      )}&longitude=${normLng.toFixed(5)}&localityLanguage=id`
      const res = await fetch(url, { signal: ctrl.signal })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()

      const oceanName: string =
        data?.localityInfo?.informative?.find(
          (i: { description?: string; name?: string }) =>
            i.description?.toLowerCase().includes('ocean') ||
            i.description?.toLowerCase().includes('sea') ||
            i.name?.toLowerCase().includes('samudra') ||
            i.name?.toLowerCase().includes('laut')
        )?.name || ''

      const city = data.city || data.locality || ''
      const sub = data.principalSubdivision || ''
      const country = data.countryName || ''
      const continent = data.continent || ''

      const primaryName = city || sub || country || oceanName || 'Perairan Internasional'

      setSelectedRegion({
        lng: normLng,
        lat: clampedLat,
        name: primaryName,
        subdivision: sub && sub !== primaryName ? sub : '',
        country: country && country !== primaryName ? country : oceanName ? 'Wilayah Laut' : '',
        continent: continent || 'Bumi',
        loading: false,
      })
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return
      setSelectedRegion({
        lng: normLng,
        lat: clampedLat,
        name: 'Titik Koordinat',
        subdivision: '',
        country: `${formatCoord(clampedLat, 'LU', 'LS')}`,
        continent: `${formatCoord(normLng, 'BT', 'BB')}`,
        loading: false,
      })
    }
  }, [])

  const clearSelection = useCallback(() => {
    setSelectedRegion(null)
    const map = mapRef.current
    if (map && mapReadyRef.current) {
      const src = map.getSource('selectedPin') as maplibregl.GeoJSONSource | undefined
      src?.setData({ type: 'FeatureCollection', features: [] })
    }
  }, [])

  const selectLayer = useCallback((layer: MapLayerId, showRipple = false) => {
    setActiveLayer(layer)
    activeLayerRef.current = layer
    const map = mapRef.current
    if (map && mapReadyRef.current) {
      const mapVis = (id: string, visible: boolean) => {
        if (map.getLayer(id)) {
          map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none')
        }
      }
      mapVis('layer-terrain', layer === 'terrain')
      mapVis('layer-satellite', layer === 'satellite')
      mapVis('layer-satellite-roads', layer === 'satellite')
      mapVis('layer-satellite-labels', layer === 'satellite')
      mapVis('layer-streets', layer === 'streets')
      mapVis('layer-dark', layer === 'dark')
      mapVis('layer-dark-labels', layer === 'dark')
    }
    if (showRipple) {
      const meta = LAYER_OPTIONS.find((o) => o.id === layer) ?? LAYER_OPTIONS[0]
      themePulseRef.current = { at: performance.now(), color: meta.accent }
      setThemeToast(meta)
      if (themeToastTimerRef.current) window.clearTimeout(themeToastTimerRef.current)
      themeToastTimerRef.current = window.setTimeout(() => {
        setThemeToast(null)
      }, 1500)
    }
  }, [])

  const flyToPlace = useCallback(
    (lng: number, lat: number, zoom: number, label?: string) => {
      const map = mapRef.current
      if (!map) return
      const clampedZoom = Math.min(19.5, Math.max(1.15, zoom))
      const targetPitch = targetAutoPitch(clampedZoom, tilt3DRef.current)

      // Cancel any residual hand inertia and stop any prior flight BEFORE arming the new moveend lock!
      stopMomentumRef.current()
      map.stop()
      isCameraAnimatingRef.current = true

      const cur = map.getCenter()
      const dLng = Math.abs((((lng - cur.lng) + 540) % 360) - 180)
      const dLat = Math.abs(lat - cur.lat)
      const distDeg = Math.hypot(dLng, dLat)

      const finish = () => {
        isCameraAnimatingRef.current = false
      }
      map.once('moveend', finish)

      if (distDeg < 10) {
        // Short / regional hop (e.g. from street view -> Jakarta): smooth easeTo without hyperbolic sky-zoom clipping!
        map.easeTo({
          center: [lng, lat],
          zoom: clampedZoom,
          pitch: targetPitch,
          bearing: 0,
          duration: 950,
          essential: true,
        })
      } else {
        // Long cross-continent hop: safe globe flyTo clamped above minZoom 1.6 so the globe never vanishes
        map.flyTo({
          center: [lng, lat],
          zoom: clampedZoom,
          pitch: targetPitch,
          bearing: 0,
          speed: 1.15,
          curve: 1.05,
          minZoom: 1.6,
          essential: true,
        })
      }

      if (label) {
        void inspectCoordinate(lng, lat)
      }
    },
    [inspectCoordinate]
  )

  const locateMe = useCallback(() => {
    if (!navigator.geolocation) {
      showNotice('Browser tidak mendukung GPS / geolokasi')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const { longitude: lng, latitude: lat } = pos.coords
        const map = mapRef.current
        if (map && mapReadyRef.current) {
          const src = map.getSource('userLocation') as maplibregl.GeoJSONSource | undefined
          src?.setData({
            type: 'FeatureCollection',
            features: [
              {
                type: 'Feature',
                geometry: { type: 'Point', coordinates: [lng, lat] },
                properties: {},
              },
            ],
          })
        }
        // Switch to Streets automatically if still on Terrain so street names pop immediately
        if (activeLayerRef.current === 'terrain') {
          selectLayer('streets', true)
        }
        flyToPlace(lng, lat, 17.6, 'Posisi Saya')
      },
      () => {
        setLocating(false)
        showNotice('Izin lokasi ditolak — cari nama kota atau jalan di kiri')
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    )
  }, [flyToPlace, selectLayer, showNotice])

  const toggleTilt3D = useCallback(() => {
    setTilt3D((prev) => {
      const next = !prev
      tilt3DRef.current = next
      const map = mapRef.current
      if (map) {
        stopMomentumRef.current()
        map.stop()
        isCameraAnimatingRef.current = true
        map.once('moveend', () => {
          isCameraAnimatingRef.current = false
        })
        map.easeTo({
          pitch: targetAutoPitch(map.getZoom(), next),
          duration: 380,
        })
      }
      return next
    })
  }, [])

  const resetGlobe = useCallback(() => {
    clearSelection()
    const map = mapRef.current
    if (!map) return
    stopMomentumRef.current()
    map.stop()
    isCameraAnimatingRef.current = true
    map.once('moveend', () => {
      isCameraAnimatingRef.current = false
    })
    map.flyTo({
      center: [114, -2],
      zoom: 1.85,
      pitch: 0,
      bearing: 0,
      speed: 1.25,
      curve: 1.05,
      minZoom: 1.4,
      essential: true,
    })
  }, [clearSelection])

  // Attach live camera stream to background preview video
  useEffect(() => {
    const srcVideo = videoRef.current
    const dstVideo = previewVideoRef.current
    if (!dstVideo) return
    if (cameraActive && srcVideo?.srcObject) {
      if (dstVideo.srcObject !== srcVideo.srcObject) {
        dstVideo.srcObject = srcVideo.srcObject
      }
      void dstVideo.play().catch(() => {})
    } else {
      dstVideo.srcObject = null
    }
  }, [videoRef, cameraActive, hands.length])

  // Mount MapLibre GL v6 Transparent 3D Globe
  useEffect(() => {
    const container = mapContainerRef.current
    if (!container) return

    const map = new maplibregl.Map({
      container,
      style: buildAtlasStyle(activeLayerRef.current),
      center: [114, -2],
      zoom: 1.85,
      minZoom: 1.15,
      maxZoom: 19.5,
      maxPitch: 52,
      attributionControl: false,
      canvasContextAttributes: {
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      },
    })

    mapRef.current = map

    map.on('style.load', () => {
      mapReadyRef.current = true
      try {
        map.setProjection({ type: 'globe' })
      } catch {
        // Projection already initialized from style spec
      }
    })

    map.on('move', () => {
      const c = map.getCenter()
      setZoomDisplay(map.getZoom())
      setCenterDisplay({ lng: c.lng, lat: c.lat })
    })

    map.on('click', (e: maplibregl.MapMouseEvent) => {
      void inspectCoordinate(e.lngLat.lng, e.lngLat.lat)
    })

    const onResize = () => map.resize()
    window.addEventListener('resize', onResize)

    return () => {
      window.removeEventListener('resize', onResize)
      geocodeAbortRef.current?.abort()
      if (themeToastTimerRef.current) window.clearTimeout(themeToastTimerRef.current)
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current)
      mapReadyRef.current = false
      map.remove()
      mapRef.current = null
    }
  }, [inspectCoordinate])

  // Live location search (Open-Meteo Geocoding API — free, zero API key)
  useEffect(() => {
    const q = searchQuery.trim()
    if (q.length < 2) {
      setSearchResults([])
      setSearching(false)
      return
    }
    const ctrl = new AbortController()
    const timer = window.setTimeout(async () => {
      setSearching(true)
      try {
        const res = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
            q
          )}&count=5&language=id&format=json`,
          { signal: ctrl.signal }
        )
        if (!res.ok) throw new Error('Search failed')
        const json = await res.json()
        setSearchResults(Array.isArray(json.results) ? json.results : [])
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') setSearchResults([])
      } finally {
        setSearching(false)
      }
    }, 280)

    return () => {
      window.clearTimeout(timer)
      ctrl.abort()
    }
  }, [searchQuery])

  // ============================================================================
  // 60 FPS DEDICATED TWO-HAND GESTURE ENGINE (STRICT ZERO-CONFLICT ROLES):
  //  1. LEFT HAND ONLY (Tangan Kiri)   -> Pinch (🤏 Cubit) + Move UP = Zoom In · Move DOWN = Zoom Out
  //     Release pinch = Lock zoom! Left hand NEVER pans/rotates the globe.
  //  2. RIGHT HAND ONLY (Tangan Kanan) -> Pinch (🤏) or Fist (✊) + Drag = Geser & Putar Bumi / Peta 360°
  //     Release pinch / Open hand (✋) = Release clutch! Globe coasts smoothly and stays put
  //     while right hand returns freely. Right hand NEVER zooms and NEVER triggers accidental popups!
  //  3. intentional Air-Click on side/bottom HUD buttons: hover button + pinch once when idle.
  // ============================================================================
  useEffect(() => {
    let raf = 0

    // Right-hand dedicated pan/rotate clutch state
    let rightGrabbed = false
    let lastRightPos: { x: number; y: number } | null = null
    let rightSmoothPos: { x: number; y: number } | null = null
    let lastRightSeenAt = 0

    // Left-hand dedicated vertical pinch zoom state
    let leftZoomPinched = false
    let lastLeftZoomY: number | null = null
    let leftSmoothY: number | null = null
    let leftZoomDir: -1 | 0 | 1 = 0
    let lastLeftSeenAt = 0

    // Single-hand temporal continuity tracker (prevents MediaPipe sideways-fist label flips!)
    let lastSingleSide: 'left' | 'right' | null = null
    let lastSinglePos: { x: number; y: number } | null = null
    let lastSingleAt = 0

    // Inertial globe physics
    let velLng = 0
    let velLat = 0
    let velZoom = 0

    stopMomentumRef.current = () => {
      velLng = 0
      velLat = 0
      velZoom = 0
    }

    // Intentional Air-Click on HUD buttons (only when idle & hovering button)
    let lastAirClickAt = 0

    let lastBadge = ''
    let lastAirHoverUi: string | null = null

    const emitBadge = (txt: string) => {
      if (txt !== lastBadge) {
        lastBadge = txt
        setGestureBadge(txt)
      }
    }

    const emitAirHover = (id: string | null) => {
      if (id !== lastAirHoverUi) {
        lastAirHoverUi = id
        setAirHoverTargetId(id)
      }
    }

    const landmarkToPx = (lm: { x: number; y: number }, w: number, h: number) => {
      const vw = videoRef.current?.videoWidth || 1280
      const vh = videoRef.current?.videoHeight || 720
      const scale = Math.max(w / vw, h / vh)
      const dw = vw * scale
      const dh = vh * scale
      const ox = (w - dw) / 2
      const oy = (h - dh) / 2
      return {
        x: w - (ox + lm.x * dw),
        y: oy + lm.y * dh,
      }
    }

    const collectAirTargets = (): AirTouchTarget[] => {
      const list: AirTouchTarget[] = []
      for (const opt of LAYER_OPTIONS) {
        const el = layerBtnRefs.current[opt.id]
        if (el) {
          list.push({
            id: `layer:${opt.id}`,
            kind: 'layer',
            el,
            onActivate: () => selectLayer(opt.id, true),
          })
        }
      }
      for (const p of QUICK_PLACES) {
        const el = placeBtnRefs.current[p.id]
        if (el) {
          list.push({
            id: `place:${p.id}`,
            kind: 'place',
            el,
            onActivate: () => flyToPlace(p.lng, p.lat, p.zoom, p.label),
          })
        }
      }
      if (locateBtnRef.current) {
        list.push({
          id: 'locate',
          kind: 'locate',
          el: locateBtnRef.current,
          onActivate: () => locateMe(),
        })
      }
      if (resetBtnRef.current) {
        list.push({
          id: 'reset',
          kind: 'reset',
          el: resetBtnRef.current,
          onActivate: () => resetGlobe(),
        })
      }
      if (regionZoomBtnRef.current && selectedRegionRef.current && !selectedRegionRef.current.loading) {
        const reg = selectedRegionRef.current
        list.push({
          id: 'zoomRegion',
          kind: 'zoomRegion',
          el: regionZoomBtnRef.current,
          onActivate: () => {
            if (activeLayerRef.current === 'terrain') selectLayer('streets', true)
            flyToPlace(
              reg.lng,
              reg.lat,
              Math.min(18.5, Math.max(zoomDisplayRef.current + 3.6, 17.2))
            )
          },
        })
      }
      return list
    }

    const findAirTarget = (px: number, py: number): AirTouchTarget | null => {
      const targets = collectAirTargets()
      for (const t of targets) {
        const r = t.el.getBoundingClientRect()
        const padX = t.kind === 'layer' ? 16 : 10
        const padY = t.kind === 'layer' ? 9 : 10
        if (px >= r.left - padX && px <= r.right + padX && py >= r.top - padY && py <= r.bottom + padY) {
          return t
        }
      }
      return null
    }

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)

      const canvas = overlayCanvasRef.current
      const map = mapRef.current
      const w = window.innerWidth
      const h = window.innerHeight
      const pr = Math.min(window.devicePixelRatio || 1, 2)

      let ctx: CanvasRenderingContext2D | null = null
      if (canvas) {
        const tw = Math.round(w * pr)
        const th = Math.round(h * pr)
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw
          canvas.height = th
        }
        ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.setTransform(pr, 0, 0, pr, 0, 0)
          ctx.clearRect(0, 0, w, h)
        }
      }

      // Draw globe theme-switch shockwave ripple when triggered
      if (ctx && themePulseRef.current) {
        const elapsed = (now - themePulseRef.current.at) / 680
        if (elapsed >= 1) {
          themePulseRef.current = null
        } else {
          const ease = 1 - Math.pow(1 - elapsed, 3)
          const baseR = Math.min(w, h) * 0.22
          const rad = baseR * (0.82 + ease * 0.65)
          ctx.save()
          ctx.beginPath()
          ctx.arc(w * 0.5, h * 0.5, rad, 0, Math.PI * 2)
          ctx.strokeStyle = themePulseRef.current.color
          ctx.globalAlpha = (1 - elapsed) * 0.65
          ctx.lineWidth = 2.2 * (1 - elapsed * 0.5)
          ctx.shadowColor = themePulseRef.current.color
          ctx.shadowBlur = 22
          ctx.stroke()
          ctx.restore()
        }
      }

      const activeHands = cameraActiveRef.current
        ? handsRef.current.filter((hd) => hd.landmarks.length >= 21)
        : []

      // Parse each hand with stable palm anchor & distance-invariant pinch metric
      const parsed = activeHands
        .map((hd) => {
          const lm = hd.landmarks
          const thumb = landmarkToPx(lm[4], w, h)
          const index = landmarkToPx(lm[8], w, h)
          const indexDip = landmarkToPx(lm[7], w, h)
          const wrist = landmarkToPx(lm[0], w, h)
          const idxMcp = landmarkToPx(lm[5], w, h)
          const midMcp = landmarkToPx(lm[9], w, h)

          // Unified rock-steady palm center (never jumps between pinch & fist!)
          const palm = {
            x: wrist.x * 0.30 + idxMcp.x * 0.35 + midMcp.x * 0.35,
            y: wrist.y * 0.30 + idxMcp.y * 0.35 + midMcp.y * 0.35,
          }
          const handScale = Math.max(28, Math.hypot(wrist.x - midMcp.x, wrist.y - midMcp.y))
          const pinchDist = Math.min(
            Math.hypot(thumb.x - index.x, thumb.y - index.y),
            Math.hypot(thumb.x - indexDip.x, thumb.y - indexDip.y) * 1.08
          )
          const pinchRatio = pinchDist / handScale
          const pinchMid = { x: (thumb.x + index.x) * 0.5, y: (thumb.y + index.y) * 0.5 }
          // Smooth vertical zoom anchor combining palm & pinch midpoint
          const zoomY = palm.y * 0.45 + pinchMid.y * 0.55

          const idxExt = isFingerStraight(lm, 5, 6, 7, 8, 140)
          const midExt = isFingerStraight(lm, 9, 10, 11, 12, 140)

          const idxCurl = isFingerCurled(lm, 5, 6, 7, 8)
          const midCurl = isFingerCurled(lm, 9, 10, 11, 12)
          const rngCurl = isFingerCurled(lm, 13, 14, 15, 16)
          const pnkCurl = isFingerCurled(lm, 17, 18, 19, 20)
          const curlCount =
            (idxCurl ? 1 : 0) + (midCurl ? 1 : 0) + (rngCurl ? 1 : 0) + (pnkCurl ? 1 : 0)

          // In @mediapipe/tasks-vision HandLandmarker on standard un-mirrored video:
          // 'Left'  = user's physical LEFT hand  (screen-left on mirrored display)
          // 'Right' = user's physical RIGHT hand (screen-right on mirrored display)
          const mpSide: 'left' | 'right' = hd.handedness === 'Left' ? 'left' : 'right'

          const isFist = curlCount >= 3 && !idxExt && !midExt
          const isPinch = pinchRatio < 0.45
          const isGrabLike = isFist || isPinch

          return {
            raw: hd,
            mpSide,
            thumb,
            index,
            palm,
            pinchMid,
            zoomY,
            handScale,
            pinchRatio,
            isFist,
            isPinch,
            isGrabLike,
          }
        })
        .sort((a, b) => a.palm.x - b.palm.x)

      // ------------------------------------------------------------------
      // STRICT LEFT vs RIGHT HAND ASSIGNMENT (Zero Swap, Zero Mid-Drag Flip!)
      // ------------------------------------------------------------------
      let leftHand: (typeof parsed)[number] | null = null
      let rightHand: (typeof parsed)[number] | null = null

      if (parsed.length >= 2) {
        // Two hands visible on mirrored screen: leftmost is ALWAYS Tangan Kiri, rightmost is ALWAYS Tangan Kanan!
        leftHand = parsed[0]
        rightHand = parsed[parsed.length - 1]
        lastSingleSide = null
        lastSinglePos = null
      } else if (parsed.length === 1) {
        const single = parsed[0]
        let side: 'left' | 'right'

        if (rightGrabbed && now - lastRightSeenAt < 400) {
          // Sticky clutch lock: Right hand stays Right hand even when dragged all the way across the left side!
          side = 'right'
        } else if (leftZoomPinched && now - lastLeftSeenAt < 400) {
          // Sticky zoom lock: Left hand stays Left hand while zooming!
          side = 'left'
        } else if (
          lastSingleSide !== null &&
          lastSinglePos !== null &&
          now - lastSingleAt < 240 &&
          Math.hypot(single.palm.x - lastSinglePos.x, single.palm.y - lastSinglePos.y) < 135
        ) {
          // Keep smooth identity across consecutive frames unless clearly moved to opposite edge with high-confidence MP label
          if (single.palm.x > w * 0.64 && single.mpSide === 'right') side = 'right'
          else if (single.palm.x < w * 0.34 && single.mpSide === 'left') side = 'left'
          else side = lastSingleSide
        } else {
          // Fresh hand acquisition: combine MediaPipe handedness + screen zone guard against sideways-fist flips
          if (single.palm.x > w * 0.56) {
            side = 'right'
          } else if (single.palm.x < w * 0.36) {
            side = 'left'
          } else {
            side = single.mpSide
          }
        }

        lastSingleSide = side
        lastSinglePos = { x: single.palm.x, y: single.palm.y }
        lastSingleAt = now

        if (side === 'left') leftHand = single
        else rightHand = single
      } else {
        if (now - lastSingleAt > 300) {
          lastSingleSide = null
          lastSinglePos = null
        }
      }

      if (leftHand) lastLeftSeenAt = now
      if (rightHand) lastRightSeenAt = now

      // ------------------------------------------------------------------
      // 1. OPTIONAL AIR-CLICK ON SIDE/BOTTOM HUD BUTTONS (ONLY when NOT dragging/zooming!)
      // ------------------------------------------------------------------
      let airTarget: AirTouchTarget | null = null
      let airHand: (typeof parsed)[number] | null = null

      if (!rightGrabbed && !leftZoomPinched) {
        for (const p of parsed) {
          const hit = findAirTarget(p.index.x, p.index.y)
          if (hit) {
            airTarget = hit
            airHand = p
            if (p.pinchRatio < 0.42 && now - lastAirClickAt > 600) {
              lastAirClickAt = now
              hit.onActivate()
            }
            break
          }
        }
      }
      emitAirHover(airTarget ? airTarget.id : null)

      // ------------------------------------------------------------------
      // 2. LEFT HAND ONLY (Tangan Kiri): PINCH + MOVE UP (Zoom In) / DOWN (Zoom Out)
      // ------------------------------------------------------------------
      const leftOnHud = airHand !== null && airHand === leftHand
      if (leftHand && !leftOnHud) {
        if (!leftZoomPinched && leftHand.pinchRatio < 0.45) {
          leftZoomPinched = true
          leftSmoothY = leftHand.zoomY
          lastLeftZoomY = leftHand.zoomY
          leftZoomDir = 0
        } else if (leftZoomPinched && leftHand.pinchRatio > 0.57) {
          leftZoomPinched = false
          lastLeftZoomY = null
          leftSmoothY = null
          leftZoomDir = 0
        }

        if (map && leftZoomPinched && leftSmoothY !== null && lastLeftZoomY !== null) {
          leftSmoothY = leftSmoothY * 0.45 + leftHand.zoomY * 0.55
          const dy = leftSmoothY - lastLeftZoomY
          lastLeftZoomY = leftSmoothY

          // Move UP (dy < 0) -> ZOOM IN (+); Move DOWN (dy > 0) -> ZOOM OUT (-)
          if (Math.abs(dy) > 0.4) {
            leftZoomDir = dy < 0 ? 1 : -1
            const targetVZ = Math.max(-0.35, Math.min(0.35, -dy * 0.034))
            velZoom = velZoom * 0.40 + targetVZ * 0.60
          } else {
            velZoom *= 0.72
          }
        }
      } else {
        leftZoomPinched = false
        lastLeftZoomY = null
        leftSmoothY = null
        leftZoomDir = 0
      }

      if (!leftZoomPinched) {
        velZoom *= 0.84
      }

      // ------------------------------------------------------------------
      // 3. RIGHT HAND ONLY (Tangan Kanan): PINCH OR FIST + DRAG = GESER / PUTAR 360°
      //    Release pinch / open hand -> immediately releases so hand can return freely!
      // ------------------------------------------------------------------
      const rightOnHud = airHand !== null && airHand === rightHand
      if (rightHand && !rightOnHud) {
        if (!rightGrabbed && rightHand.isGrabLike) {
          rightGrabbed = true
          lastRightPos = { x: rightHand.palm.x, y: rightHand.palm.y }
          rightSmoothPos = { x: rightHand.palm.x, y: rightHand.palm.y }
          velLng *= 0.25
          velLat *= 0.25
        } else if (rightGrabbed && !rightHand.isFist && rightHand.pinchRatio > 0.56) {
          rightGrabbed = false
          lastRightPos = null
          rightSmoothPos = null
        }

        if (map && rightGrabbed && rightSmoothPos && lastRightPos) {
          rightSmoothPos.x = rightSmoothPos.x * 0.42 + rightHand.palm.x * 0.58
          rightSmoothPos.y = rightSmoothPos.y * 0.42 + rightHand.palm.y * 0.58

          const dx = rightSmoothPos.x - lastRightPos.x
          const dy = rightSmoothPos.y - lastRightPos.y
          lastRightPos = { x: rightSmoothPos.x, y: rightSmoothPos.y }

          const curZoom = map.getZoom()
          const degPerPx = 0.30 / Math.pow(2, Math.max(0, curZoom - 1.65))
          const stepLng = -dx * degPerPx
          const stepLat = dy * degPerPx

          velLng = velLng * 0.32 + stepLng * 0.68
          velLat = velLat * 0.32 + stepLat * 0.68
        }
      } else {
        rightGrabbed = false
        lastRightPos = null
        rightSmoothPos = null
      }

      if (!rightGrabbed) {
        velLng *= 0.91
        velLat *= 0.91
      }

      // If user actively grabs or pinches, take over immediately from any button animation
      if (leftZoomPinched || rightGrabbed) {
        isCameraAnimatingRef.current = false
      }

      // Apply camera motion to MapLibre 3D Globe (NEVER fight an active flyTo/easeTo transition!)
      if (
        map &&
        !isCameraAnimatingRef.current &&
        (Math.abs(velLng) > 1e-6 || Math.abs(velLat) > 1e-6 || Math.abs(velZoom) > 0.0005)
      ) {
        const cur = map.getCenter()
        const nextLng = cur.lng + velLng
        const nextLat = Math.max(-84, Math.min(84, cur.lat + velLat))
        const nextZoom = Math.max(1.15, Math.min(19.5, map.getZoom() + velZoom))
        const desiredPitch = targetAutoPitch(nextZoom, tilt3DRef.current)
        const curPitch = map.getPitch()
        const nextPitch =
          Math.abs(velZoom) > 0.0005
            ? curPitch + (desiredPitch - curPitch) * 0.22
            : curPitch
        map.jumpTo({
          center: [nextLng, nextLat],
          zoom: nextZoom,
          pitch: nextPitch,
        })
      }

      // ------------------------------------------------------------------
      // LIVE STATUS BADGE
      // ------------------------------------------------------------------
      if (leftZoomPinched && rightGrabbed) {
        emitBadge('TANGAN KIRI ZOOM ↕ · TANGAN KANAN GESER BUMI')
      } else if (leftZoomPinched) {
        emitBadge(
          leftZoomDir > 0
            ? 'TANGAN KIRI · ZOOM IN ▲'
            : leftZoomDir < 0
            ? 'TANGAN KIRI · ZOOM OUT ▼'
            : 'TANGAN KIRI · KE ATAS ZOOM IN · KE BAWAH OUT'
        )
      } else if (rightGrabbed) {
        emitBadge('TANGAN KANAN · GESER PETA · LEPAS UNTUK BERHENTI')
      } else if (airTarget) {
        emitBadge('CUBIT SEKALI UNTUK PILIH TOMBOL')
      } else if (rightHand && leftHand) {
        emitBadge('KIRI CUBIT ↕ ZOOM · KANAN CUBIT/KEPAL ↔ GESER')
      } else if (rightHand) {
        emitBadge('TANGAN KANAN · CUBIT / KEPAL UNTUK GESER')
      } else if (leftHand) {
        emitBadge('TANGAN KIRI · CUBIT KE ATAS ZOOM IN · BAWAH OUT')
      } else {
        emitBadge('')
      }

      // ====================================================================
      // RENDER CLEAN HOLOGRAM HAND HUD OVERLAY
      // ====================================================================
      if (ctx && parsed.length > 0) {
        if (debugModeRef.current) {
          ctx.save()
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.5)'
          ctx.lineWidth = 1.3
          for (const p of parsed) {
            const pts = p.raw.landmarks.map((lm) => landmarkToPx(lm, w, h))
            ctx.beginPath()
            for (const [a, b] of HAND_CONNECTIONS) {
              ctx.moveTo(pts[a].x, pts[a].y)
              ctx.lineTo(pts[b].x, pts[b].y)
            }
            ctx.stroke()
          }
          ctx.restore()
        }

        const cx = w * 0.5
        const cy = h * 0.5

        // A) LEFT HAND WIDGET (ZOOM ONLY: ▲ Up = Zoom In, ▼ Down = Zoom Out)
        if (leftHand && leftHand !== airHand) {
          const p = leftHand
          const accent = leftZoomPinched ? '#34f5c5' : 'rgba(255,255,255,0.78)'
          ctx.save()

          ctx.beginPath()
          ctx.moveTo(p.thumb.x, p.thumb.y)
          ctx.lineTo(p.index.x, p.index.y)
          ctx.strokeStyle = leftZoomPinched ? accent : 'rgba(255,255,255,0.28)'
          ctx.lineWidth = leftZoomPinched ? 2.4 : 1.2
          ctx.stroke()

          for (const pt of [p.thumb, p.index]) {
            ctx.beginPath()
            ctx.arc(pt.x, pt.y, leftZoomPinched ? 5.5 : 3.8, 0, Math.PI * 2)
            ctx.fillStyle = leftZoomPinched ? accent : '#ffffff'
            ctx.shadowColor = accent
            ctx.shadowBlur = leftZoomPinched ? 16 : 6
            ctx.fill()
          }

          if (leftZoomPinched) {
            ctx.beginPath()
            ctx.arc(p.pinchMid.x, p.pinchMid.y, 18, 0, Math.PI * 2)
            ctx.strokeStyle = accent
            ctx.lineWidth = 1.8
            ctx.stroke()

            const railX = p.pinchMid.x - 32
            ctx.beginPath()
            ctx.moveTo(railX, p.pinchMid.y - 26)
            ctx.lineTo(railX, p.pinchMid.y + 26)
            ctx.strokeStyle = 'rgba(52, 245, 197, 0.55)'
            ctx.lineWidth = 1.5
            ctx.stroke()

            ctx.font = '600 9.5px "Space Grotesk", ui-monospace, monospace'
            ctx.fillStyle = leftZoomDir > 0 ? '#34f5c5' : 'rgba(255,255,255,0.45)'
            ctx.textAlign = 'center'
            ctx.fillText('▲ IN', railX, p.pinchMid.y - 32)
            ctx.fillStyle = leftZoomDir < 0 ? '#34f5c5' : 'rgba(255,255,255,0.45)'
            ctx.fillText('▼ OUT', railX, p.pinchMid.y + 39)
          }

          ctx.font = '600 10px "Space Grotesk", ui-monospace, monospace'
          ctx.fillStyle = leftZoomPinched ? '#6ee7b7' : 'rgba(255,255,255,0.68)'
          ctx.textAlign = 'center'
          ctx.shadowColor = 'rgba(0,0,0,0.9)'
          ctx.shadowBlur = 8
          ctx.fillText(
            leftZoomPinched ? 'TANGAN KIRI · ZOOM ↕' : 'TANGAN KIRI · CUBIT ZOOM ↕',
            p.palm.x,
            p.palm.y + 44
          )
          ctx.restore()
        }

        // B) RIGHT HAND WIDGET (GESER / PUTAR ONLY!)
        if (rightHand && rightHand !== airHand) {
          const p = rightHand
          ctx.save()
          if (rightGrabbed) {
            const tGrad = ctx.createLinearGradient(p.palm.x, p.palm.y, cx, cy)
            tGrad.addColorStop(0, 'rgba(125, 211, 252, 0.55)')
            tGrad.addColorStop(1, 'rgba(125, 211, 252, 0.04)')
            ctx.beginPath()
            ctx.moveTo(p.palm.x, p.palm.y)
            ctx.lineTo(cx, cy)
            ctx.strokeStyle = tGrad
            ctx.setLineDash([4, 6])
            ctx.lineWidth = 1.3
            ctx.stroke()
            ctx.setLineDash([])

            const spin = now * 0.0024
            ctx.beginPath()
            ctx.arc(p.palm.x, p.palm.y, 26, spin, spin + Math.PI * 1.45)
            ctx.strokeStyle = '#7dd3fc'
            ctx.lineWidth = 2.2
            ctx.shadowColor = '#38bdf8'
            ctx.shadowBlur = 16
            ctx.stroke()

            ctx.beginPath()
            ctx.arc(p.palm.x, p.palm.y, 4.5, 0, Math.PI * 2)
            ctx.fillStyle = '#ffffff'
            ctx.fill()

            ctx.font = '600 10px "Space Grotesk", ui-monospace, monospace'
            ctx.fillStyle = '#bae6fd'
            ctx.textAlign = 'center'
            ctx.shadowColor = 'rgba(0,0,0,0.9)'
            ctx.shadowBlur = 8
            ctx.fillText('TANGAN KANAN · GESER', p.palm.x, p.palm.y + 46)
          } else {
            // Show subtle thumb-index guide + palm halo when idle so user knows pinch/fist engages drag
            ctx.beginPath()
            ctx.moveTo(p.thumb.x, p.thumb.y)
            ctx.lineTo(p.index.x, p.index.y)
            ctx.strokeStyle = 'rgba(255,255,255,0.25)'
            ctx.lineWidth = 1.1
            ctx.stroke()

            ctx.beginPath()
            ctx.arc(p.palm.x, p.palm.y, 23, 0, Math.PI * 2)
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)'
            ctx.lineWidth = 1.4
            ctx.stroke()

            ctx.beginPath()
            ctx.arc(p.palm.x, p.palm.y, 3, 0, Math.PI * 2)
            ctx.fillStyle = 'rgba(255,255,255,0.78)'
            ctx.fill()

            ctx.font = '600 9.5px "Space Grotesk", ui-monospace, monospace'
            ctx.fillStyle = 'rgba(255,255,255,0.65)'
            ctx.textAlign = 'center'
            ctx.shadowColor = 'rgba(0,0,0,0.9)'
            ctx.shadowBlur = 8
            ctx.fillText('TANGAN KANAN · GESER ↔', p.palm.x, p.palm.y + 44)
          }
          ctx.restore()
        }

        // C) Air-Click cursor when hovering a HUD button
        if (airTarget && airHand) {
          ctx.save()
          ctx.beginPath()
          ctx.arc(airHand.index.x, airHand.index.y, 14, 0, Math.PI * 2)
          ctx.strokeStyle = '#34f5c5'
          ctx.lineWidth = 2.2
          ctx.shadowColor = '#34f5c5'
          ctx.shadowBlur = 12
          ctx.stroke()

          ctx.beginPath()
          ctx.arc(airHand.index.x, airHand.index.y, 3.5, 0, Math.PI * 2)
          ctx.fillStyle = '#ffffff'
          ctx.fill()
          ctx.restore()
        }
      }
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [videoRef, selectLayer, flyToPlace, locateMe, resetGlobe])

  const globeGlowOpacity = Math.max(0, Math.min(1, (4.4 - zoomDisplay) / 2.2))
  const activeLayerMeta = LAYER_OPTIONS.find((o) => o.id === activeLayer) ?? LAYER_OPTIONS[0]

  return (
    <div className="absolute inset-0 z-0 overflow-hidden bg-[#03050b] select-none">
      {/* LAYER 0: Full-Screen Mirrored Live Webcam */}
      <video
        ref={previewVideoRef}
        playsInline
        muted
        autoPlay
        className={`absolute inset-0 h-full w-full object-cover -scale-x-100 transition-all duration-500 ${
          cameraActive ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          filter: monoCamera
            ? 'grayscale(92%) contrast(1.08) brightness(0.62)'
            : 'brightness(0.76) saturate(0.92)',
        }}
      />

      {/* Subtle atmospheric dark vignette */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[4]"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(4,12,26,0.10) 0%, rgba(3,5,12,0.72) 100%)',
        }}
      />

      {/* LAYER 1: Dynamic Theme-Tinted Atmospheric Halo behind floating globe */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[6] rounded-full blur-[95px] transition-all duration-500"
        style={{
          width: 'min(64vw, 540px)',
          height: 'min(64vw, 540px)',
          opacity: globeGlowOpacity * 0.55,
          background: `radial-gradient(circle, ${activeLayerMeta.accent}48 0%, rgba(38,148,255,0.24) 48%, transparent 74%)`,
        }}
      />

      {/* LAYER 2: MapLibre GL v6 Transparent 3D Interactive Earth Globe */}
      <div
        ref={mapContainerRef}
        className="absolute inset-0 z-10 h-full w-full [&_.maplibregl-canvas]:!outline-none"
      />

      {/* LAYER 3: Holographic Hand Clutch, Caliper & Air-Touch Overlay */}
      <canvas
        ref={overlayCanvasRef}
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      />

      {/* ============================================================ LEFT PANEL: MAP LAYERS + SEARCH */}
      <aside className="absolute top-20 left-4 sm:left-6 z-30 flex flex-col gap-2.5 w-52 sm:w-60 pointer-events-auto">
        {/* Layer Switcher (2-Finger Gesture ✌️ · Air-Touch ☝️ · Click) */}
        <div className="rounded-2xl border border-white/[0.11] bg-[#050814]/80 backdrop-blur-2xl p-2 shadow-[0_18px_48px_rgba(0,0,0,0.58)]">
          <div className="flex items-center justify-between px-2 pt-1 pb-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-sky-200/85">
              <Layers className="size-3 text-sky-300" />
              Tema Globe
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleTilt3D}
                title={tilt3D ? 'Sudut Jalan 3D Miring (aktif)' : 'Tampilan 2D Datar'}
                className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9px] font-mono transition ${
                  tilt3D
                    ? 'border-sky-300/45 bg-sky-400/15 text-sky-200'
                    : 'border-white/10 bg-white/[0.05] text-white/55 hover:text-white'
                }`}
              >
                {tilt3D ? '3D' : '2D'}
              </button>
              <button
                type="button"
                onClick={() => setMonoCamera((v) => !v)}
                title={monoCamera ? 'Kamera: Monokrom AR' : 'Kamera: Warna Asli'}
                className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[9px] font-mono text-white/65 hover:text-white transition"
              >
                <Eye className="size-2.5" />
                {monoCamera ? 'B&W' : 'RGB'}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            {LAYER_OPTIONS.map((opt) => {
              const Icon = opt.icon
              const selected = activeLayer === opt.id
              const airHover = airHoverTargetId === `layer:${opt.id}`
              return (
                <button
                  key={opt.id}
                  ref={(el) => {
                    layerBtnRefs.current[opt.id] = el
                  }}
                  type="button"
                  onClick={() => selectLayer(opt.id, true)}
                  className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-all duration-200 border ${
                    selected
                      ? 'border-sky-300/50 bg-white/[0.09] text-white shadow-[0_0_20px_rgba(125,211,252,0.18)]'
                      : airHover
                      ? 'border-emerald-300/75 bg-emerald-400/15 text-white scale-[1.03]'
                      : 'border-transparent text-white/60 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <span
                    className={`flex size-7 shrink-0 items-center justify-center rounded-lg border ${
                      selected
                        ? 'border-sky-300/40 bg-sky-300/15 text-sky-200'
                        : 'border-white/10 bg-white/[0.04] text-white/55'
                    }`}
                  >
                    <Icon className="size-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium leading-tight">{opt.label}</div>
                    <div className="text-[10px] text-white/45 leading-tight truncate">{opt.sub}</div>
                  </div>
                  {selected && (
                    <span
                      className="size-1.5 rounded-full"
                      style={{
                        backgroundColor: opt.accent,
                        boxShadow: `0 0 8px ${opt.accent}`,
                      }}
                    />
                  )}
                </button>
              )
            })}
          </div>

          <div className="mt-2 pt-1.5 border-t border-white/[0.08] px-2 flex items-center justify-between text-[9.5px] font-mono text-white/45">
            <span>Arahkan jari &amp; cubit</span>
            <span className="text-sky-300/80">atau klik</span>
          </div>
        </div>

        {/* Live Global Region Search */}
        <div className="relative rounded-2xl border border-white/[0.11] bg-[#050814]/80 backdrop-blur-2xl p-2 shadow-[0_14px_38px_rgba(0,0,0,0.48)]">
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5">
            {searching ? (
              <Loader2 className="size-3.5 shrink-0 animate-spin text-sky-300" />
            ) : (
              <Search className="size-3.5 shrink-0 text-white/45" />
            )}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kota / negara…"
              className="w-full bg-transparent text-xs text-white placeholder:text-white/35 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setSearchResults([])
                }}
                className="text-white/40 hover:text-white"
                aria-label="Hapus pencarian"
              >
                <X className="size-3" />
              </button>
            )}
          </div>

          {searchResults.length > 0 && (
            <ul className="mt-1.5 flex flex-col gap-0.5 max-h-44 overflow-y-auto cosmos-scroll">
              {searchResults.map((hit) => (
                <li key={hit.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeLayerRef.current === 'terrain') selectLayer('streets', true)
                      flyToPlace(hit.longitude, hit.latitude, 15.8, hit.name)
                      setSearchQuery('')
                      setSearchResults([])
                    }}
                    className="w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10 transition"
                  >
                    <div className="text-xs font-medium text-white truncate">{hit.name}</div>
                    <div className="text-[10px] text-white/45 truncate">
                      {[hit.admin1, hit.country].filter(Boolean).join(' · ')}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      {/* ============================================================ TOP CENTER: STATUS / THEME TOAST */}
      {!cameraActive && (
        <div className="pointer-events-auto absolute top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 rounded-full border border-sky-300/35 bg-[#050814]/85 backdrop-blur-2xl pl-4 pr-2 py-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.5)]">
          <span className="text-xs text-white/80">
            {cameraError ? 'Kamera tidak tersedia — gunakan mouse/trackpad' : 'Nyalakan kamera untuk kendali tangan'}
          </span>
          {onStartCamera && (
            <button
              type="button"
              onClick={onStartCamera}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#05060c] hover:bg-sky-200 transition"
            >
              <Camera className="size-3" />
              Kamera
            </button>
          )}
        </div>
      )}

      {cameraActive && trackingStatus === 'LOADING_MODEL' && (
        <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-30 rounded-full border border-white/12 bg-[#050814]/78 backdrop-blur-xl px-4 py-1.5 text-[11px] text-white/75">
          Memuat pelacak tangan…
        </div>
      )}

      {statusNotice ? (
        <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-30 rounded-full border border-amber-300/40 bg-[#050814]/88 backdrop-blur-2xl px-4 py-1.5 text-xs text-amber-100 shadow-[0_12px_36px_rgba(0,0,0,0.6)] animate-in fade-in duration-200">
          {statusNotice}
        </div>
      ) : themeToast ? (
        <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 rounded-full border border-white/25 bg-[#050814]/88 backdrop-blur-2xl px-4 py-1.5 text-xs text-white shadow-[0_12px_36px_rgba(0,0,0,0.6)] animate-in fade-in zoom-in-95 duration-200">
          <Sparkles className="size-3.5" style={{ color: themeToast.accent }} />
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/55">
            Tema Globe
          </span>
          <span className="font-display font-semibold tracking-wide">{themeToast.label}</span>
        </div>
      ) : (
        gestureBadge && (
          <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-30 rounded-full border border-sky-300/40 bg-[#050814]/84 backdrop-blur-2xl px-4 py-1.5 font-mono text-[10px] tracking-[0.18em] text-sky-100 shadow-[0_0_24px_rgba(125,211,252,0.2)]">
            {gestureBadge}
          </div>
        )
      )}

      {/* ============================================================ RIGHT PANEL: TELEMETRY & SELECTED REGION */}
      <aside className="pointer-events-auto absolute top-20 right-4 sm:right-6 z-30 flex flex-col gap-2.5 w-60 sm:w-68">
        <div className="rounded-2xl border border-white/[0.11] bg-[#050814]/80 backdrop-blur-2xl px-3.5 py-2.5 shadow-[0_14px_38px_rgba(0,0,0,0.48)]">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em] text-white/45">
            <span className="inline-flex items-center gap-1.5 text-sky-300/90">
              <Compass className="size-3" />
              Telemetri Bumi
            </span>
            <span className="text-white/85 tabular-nums">Z {zoomDisplay.toFixed(1)}</span>
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-2 font-mono text-[11px] text-white/85 tabular-nums">
            <div>
              <div className="text-[9px] text-white/40 uppercase">Lintang</div>
              <div>{formatCoord(centerDisplay.lat, 'LU', 'LS')}</div>
            </div>
            <div>
              <div className="text-[9px] text-white/40 uppercase">Bujur</div>
              <div>{formatCoord(centerDisplay.lng, 'BT', 'BB')}</div>
            </div>
          </div>
          <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between font-mono text-[10px] text-white/50">
            <span>{zoomDisplay >= 15 ? 'Level Jalan · 3D' : 'Ketinggian Orbit'}</span>
            <span className="text-white/85 tabular-nums">{approxAltitudeLabel(zoomDisplay)}</span>
          </div>
        </div>

        {/* Selected Region Details (from 1-finger hold OR click) */}
        {selectedRegion && (
          <div className="rounded-2xl border border-sky-300/35 bg-[#050814]/88 backdrop-blur-2xl p-3.5 shadow-[0_20px_54px_rgba(0,0,0,0.62)] animate-in fade-in slide-in-from-right-2 duration-200">
            <div className="flex items-start justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-sky-300">
                <MapPin className="size-3" />
                Daerah Terpilih
              </div>
              <button
                type="button"
                onClick={clearSelection}
                aria-label="Tutup detail daerah"
                className="rounded-full p-1 text-white/45 hover:bg-white/10 hover:text-white transition"
              >
                <X className="size-3.5" />
              </button>
            </div>

            <div className="mt-2">
              {selectedRegion.loading ? (
                <div className="flex items-center gap-2 text-xs text-white/70 py-2">
                  <Loader2 className="size-3.5 animate-spin text-sky-300" />
                  Mengidentifikasi wilayah…
                </div>
              ) : (
                <>
                  <h3 className="font-display text-base font-semibold text-white leading-snug">
                    {selectedRegion.name}
                  </h3>
                  {(selectedRegion.subdivision || selectedRegion.country) && (
                    <p className="mt-0.5 text-xs text-white/65">
                      {[selectedRegion.subdivision, selectedRegion.country]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  )}
                  <div className="mt-2.5 pt-2.5 border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-white/55">
                    <span>{selectedRegion.continent}</span>
                    <span className="tabular-nums text-sky-200/85">
                      {selectedRegion.lat.toFixed(2)}, {selectedRegion.lng.toFixed(2)}
                    </span>
                  </div>
                  <button
                    ref={regionZoomBtnRef}
                    type="button"
                    onClick={() => {
                      if (activeLayerRef.current === 'terrain') selectLayer('streets', true)
                      flyToPlace(
                        selectedRegion.lng,
                        selectedRegion.lat,
                        Math.min(18.5, Math.max(zoomDisplay + 3.6, 17.2))
                      )
                    }}
                    className={`mt-2.5 w-full rounded-full border py-1.5 text-[11px] font-medium transition ${
                      airHoverTargetId === 'zoomRegion'
                        ? 'border-emerald-300 bg-emerald-400/20 text-white scale-[1.02]'
                        : 'border-sky-300/45 bg-white/[0.08] text-white hover:bg-white hover:text-[#05060c]'
                    }`}
                  >
                    Zoom ke Level Jalan
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </aside>

      {/* ============================================================ BOTTOM DOCK: QUICK TELEPORT + GESTURE GUIDE */}
      <div className="pointer-events-auto absolute bottom-5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 max-w-[94vw]">
        <div className="flex items-center gap-1 rounded-full border border-white/[0.11] bg-[#050814]/80 backdrop-blur-2xl p-1.5 shadow-[0_14px_42px_rgba(0,0,0,0.58)] overflow-x-auto max-w-full">
          <span className="hidden sm:inline-flex items-center gap-1 pl-2.5 pr-1 text-[10px] font-mono uppercase tracking-[0.18em] text-sky-300/85 whitespace-nowrap">
            <Globe2 className="size-3" />
            Jelajah
          </span>
          {QUICK_PLACES.map((p) => {
            const airHover = airHoverTargetId === `place:${p.id}`
            return (
              <button
                key={p.id}
                ref={(el) => {
                  placeBtnRefs.current[p.id] = el
                }}
                type="button"
                onClick={() => flyToPlace(p.lng, p.lat, p.zoom, p.label)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition whitespace-nowrap border ${
                  airHover
                    ? 'border-emerald-300/75 bg-emerald-400/20 text-white scale-105'
                    : 'border-transparent text-white/75 hover:bg-white/12 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            )
          })}
          <button
            ref={locateBtnRef}
            type="button"
            onClick={locateMe}
            disabled={locating}
            title="Terbang ke posisi GPS saya saat ini di level jalan"
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition whitespace-nowrap ${
              airHoverTargetId === 'locate'
                ? 'border-emerald-300/75 bg-emerald-400/20 text-white scale-105'
                : 'border-sky-300/40 bg-sky-400/15 text-sky-100 hover:bg-white hover:text-[#05080f]'
            }`}
          >
            {locating ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <LocateFixed className="size-3" />
            )}
            Posisi Saya
          </button>
          <button
            ref={resetBtnRef}
            type="button"
            onClick={resetGlobe}
            title="Reset tampilan bola bumi"
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] transition whitespace-nowrap ${
              airHoverTargetId === 'reset'
                ? 'border-emerald-300/75 bg-emerald-400/20 text-white scale-105'
                : 'border-white/12 bg-white/[0.06] text-white/80 hover:bg-white hover:text-[#05080f]'
            }`}
          >
            <RotateCcw className="size-3" />
            Reset
          </button>
        </div>

        <div className="pointer-events-none hidden sm:flex items-center gap-3 rounded-full bg-[#050814]/72 backdrop-blur-xl border border-white/10 px-4 py-1 text-[10px] font-mono text-white/65">
          <span>
            <strong className="text-emerald-300">Tangan Kiri 🤏 ↑/↓</strong> Khusus Zoom In / Out
          </span>
          <span className="text-white/25">·</span>
          <span>
            <strong className="text-sky-300">Tangan Kanan 🤏/✊ ↔</strong> Khusus Geser &amp; Putar
          </span>
          <span className="text-white/25">·</span>
          <span>
            <strong className="text-white/90">Lepas Cubitan / Buka ✋</strong> Berhenti
          </span>
        </div>
      </div>
    </div>
  )
}

export default AtlasCanvas
