// Fictitious-city map with MapLibre GL and a 100% local style: no tiles, sprites or glyph
// URLs are requested. Zones are a choropleth (single-hue ramp); properties are circles colored by
// days on market. Everything shown is synthetic.
import * as React from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import './intelligence.css';
import { useApp } from '@/state/store';
import { DOM_BUCKETS, PRICE_RAMP, PRICE_MIN, PRICE_MAX, PROPERTIES, ZONES, ZONE_BY_ID, type PropType, type Property } from './data';

maplibregl.setWorkerUrl(workerUrl);

export type MapMetric = 'price' | 'demand';

export interface MapViewProps {
  metric: MapMetric;
  types: PropType[];
  selectedZone: string | null;
  onSelectZone: (id: string | null) => void;
  onSelectProperty: (p: Property) => void;
  popupHtml: (p: Property) => string;
}

// Minimal local GeoJSON types (no @types/geojson dependency).
interface Feature {
  type: 'Feature';
  id?: number;
  properties: Record<string, unknown>;
  geometry: { type: 'Polygon' | 'Point' | 'LineString'; coordinates: unknown };
}
interface FeatureCollection {
  type: 'FeatureCollection';
  features: Feature[];
}
type SourceData = maplibregl.GeoJSONSourceSpecification['data'];
const asData = (fc: FeatureCollection) => fc as unknown as SourceData;

const cssVar = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

function zonesGeoJSON(): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: ZONES.map((z) => ({
      type: 'Feature',
      id: ZONES.indexOf(z) + 1,
      properties: { id: z.id, name: z.name, price: z.pricePerM2, demand: z.demandIndex },
      geometry: { type: 'Polygon', coordinates: [z.ring] },
    })),
  };
}

function propsGeoJSON(types: PropType[]): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: PROPERTIES.filter((p) => types.includes(p.type)).map((p) => ({
      type: 'Feature',
      properties: { id: p.id, dom: p.daysOnMarket, type: p.type },
      geometry: { type: 'Point', coordinates: p.coord },
    })),
  };
}

/** Synthetic street grid + avenues + a river line, drawn as plain line layers. */
function streetsGeoJSON(): FeatureCollection {
  const features: Feature[] = [];
  for (let x = -0.07; x <= 0.1; x += 0.01) features.push({ type: 'Feature', properties: { kind: 'street' }, geometry: { type: 'LineString', coordinates: [[x, -0.06], [x + 0.004, 0.065]] } });
  for (let y = -0.06; y <= 0.065; y += 0.01) features.push({ type: 'Feature', properties: { kind: 'street' }, geometry: { type: 'LineString', coordinates: [[-0.07, y], [0.1, y + 0.003]] } });
  features.push({ type: 'Feature', properties: { kind: 'avenue' }, geometry: { type: 'LineString', coordinates: [[-0.07, -0.05], [0.0, 0.0], [0.1, 0.05]] } });
  features.push({ type: 'Feature', properties: { kind: 'avenue' }, geometry: { type: 'LineString', coordinates: [[-0.06, 0.05], [0.0, 0.0], [0.09, -0.045]] } });
  features.push({ type: 'Feature', properties: { kind: 'river' }, geometry: { type: 'LineString', coordinates: [[-0.075, -0.04], [-0.05, -0.03], [-0.02, -0.022], [0.02, -0.006], [0.055, -0.004], [0.1, -0.02]] } });
  return { type: 'FeatureCollection', features };
}

function priceExpr(): maplibregl.ExpressionSpecification {
  const stops: (number | string)[] = [];
  PRICE_RAMP.forEach((c, i) => {
    stops.push(PRICE_MIN + ((PRICE_MAX - PRICE_MIN) * i) / (PRICE_RAMP.length - 1), c);
  });
  return ['interpolate', ['linear'], ['get', 'price'], ...stops] as maplibregl.ExpressionSpecification;
}
function demandExpr(): maplibregl.ExpressionSpecification {
  const stops: (number | string)[] = [];
  PRICE_RAMP.forEach((c, i) => stops.push(35 + (50 * i) / (PRICE_RAMP.length - 1), c));
  return ['interpolate', ['linear'], ['get', 'demand'], ...stops] as maplibregl.ExpressionSpecification;
}
function domExpr(): maplibregl.ExpressionSpecification {
  return ['step', ['get', 'dom'], DOM_BUCKETS[0].color, DOM_BUCKETS[0].max, DOM_BUCKETS[1].color, DOM_BUCKETS[1].max, DOM_BUCKETS[2].color, DOM_BUCKETS[2].max, DOM_BUCKETS[3].color] as maplibregl.ExpressionSpecification;
}

const ALL_BOUNDS = (() => {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const z of ZONES) for (const [x, y] of z.ring) {
    minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
  }
  return [[minX, minY], [maxX, maxY]] as [[number, number], [number, number]];
})();
function fitAll(map: maplibregl.Map, animate: boolean) {
  map.fitBounds(ALL_BOUNDS, { padding: 24, duration: animate ? 600 : 0 });
}
const fitZoom = { current: 12.5 };

export default function MapView({ metric, types, selectedZone, onSelectZone, onSelectProperty, popupHtml }: MapViewProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<maplibregl.Map | null>(null);
  const popupRef = React.useRef<maplibregl.Popup | null>(null);
  const [ready, setReady] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const theme = useApp((s) => s.ui.theme);
  const cb = React.useRef({ onSelectZone, onSelectProperty, popupHtml, zoneSelected: !!selectedZone });
  cb.current = { onSelectZone, onSelectProperty, popupHtml, zoneSelected: !!selectedZone };

  React.useEffect(() => {
    if (!ref.current) return;
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: ref.current,
        style: {
          version: 8,
          sources: {},
          layers: [{ id: 'bg', type: 'background', paint: { 'background-color': cssVar('--surface-2', '#151519') } }],
        },
        bounds: ALL_BOUNDS,
        fitBoundsOptions: { padding: 24 },
        minZoom: 10,
        maxZoom: 16,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        cooperativeGestures: false,
      });
    } catch {
      setFailed(true);
      return;
    }
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.touchZoomRotate.disableRotation();
    map.on('error', () => undefined);
    map.on('load', () => {
      map.addSource('streets', { type: 'geojson', data: asData(streetsGeoJSON()) });
      map.addSource('zones', { type: 'geojson', data: asData(zonesGeoJSON()) });
      map.addSource('props', { type: 'geojson', data: asData(propsGeoJSON(['apartment', 'house', 'land', 'retail'])) });
      map.addLayer({ id: 'streets', type: 'line', source: 'streets', filter: ['==', ['get', 'kind'], 'street'], paint: { 'line-color': cssVar('--border-strong', '#333'), 'line-width': 0.6 } });
      map.addLayer({ id: 'avenues', type: 'line', source: 'streets', filter: ['==', ['get', 'kind'], 'avenue'], paint: { 'line-color': cssVar('--border-strong', '#444'), 'line-width': 2.2 } });
      map.addLayer({ id: 'river', type: 'line', source: 'streets', filter: ['==', ['get', 'kind'], 'river'], paint: { 'line-color': '#338ced', 'line-opacity': 0.35, 'line-width': 7, 'line-blur': 1 } });
      map.addLayer({ id: 'zones-fill', type: 'fill', source: 'zones', paint: { 'fill-color': priceExpr(), 'fill-opacity': 0.8 } });
      map.addLayer({ id: 'zones-line', type: 'line', source: 'zones', paint: { 'line-color': cssVar('--surface', '#0e0e11'), 'line-width': 2 } });
      map.addLayer({
        id: 'zones-selected',
        type: 'line',
        source: 'zones',
        filter: ['==', ['get', 'id'], ''],
        paint: { 'line-color': cssVar('--fg', '#ededef'), 'line-width': 3 },
      });
      map.addLayer({
        id: 'props',
        type: 'circle',
        source: 'props',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 4, 15, 9],
          'circle-color': domExpr(),
          'circle-stroke-color': cssVar('--surface', '#0e0e11'),
          'circle-stroke-width': 2,
        },
      });
      map.on('mouseenter', 'props', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'props', () => (map.getCanvas().style.cursor = ''));
      map.on('mouseenter', 'zones-fill', () => (map.getCanvas().style.cursor = map.getCanvas().style.cursor || 'pointer'));
      map.on('click', (e) => {
        const hit = map.queryRenderedFeatures(e.point, { layers: ['props'] })[0];
        if (hit) {
          const p = PROPERTIES.find((x) => x.id === hit.properties?.id);
          if (!p) return;
          popupRef.current?.remove();
          popupRef.current = new maplibregl.Popup({ closeButton: true, maxWidth: '280px', className: 'rei-popup', offset: 10 })
            .setLngLat(p.coord)
            .setHTML(cb.current.popupHtml(p))
            .addTo(map);
          cb.current.onSelectProperty(p);
          return;
        }
        const z = map.queryRenderedFeatures(e.point, { layers: ['zones-fill'] })[0];
        cb.current.onSelectZone(z ? String(z.properties?.id) : null);
      });
      fitAll(map, false);
      fitZoom.current = map.getZoom();
      setReady(true);
    });
    const ro = new ResizeObserver(() => {
      map.resize();
      if (!cb.current.zoneSelected) {
        fitAll(map, false);
        fitZoom.current = map.getZoom();
      }
    });
    ro.observe(ref.current);
    return () => {
      ro.disconnect();
      popupRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Metric switch.
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.setPaintProperty('zones-fill', 'fill-color', metric === 'price' ? priceExpr() : demandExpr());
  }, [metric, ready]);

  // Type filter.
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    (map.getSource('props') as maplibregl.GeoJSONSource | undefined)?.setData(asData(propsGeoJSON(types)) as never);
  }, [types, ready]);

  // Zone selection.
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.setFilter('zones-selected', ['==', ['get', 'id'], selectedZone ?? '']);
    if (selectedZone && ZONE_BY_ID[selectedZone]) map.easeTo({ center: ZONE_BY_ID[selectedZone].center, zoom: Math.min(15, fitZoom.current + 0.9), duration: 600 });
    else fitAll(map, true);
  }, [selectedZone, ready]);

  // Theme colors (MapLibre needs concrete colors, not CSS variables).
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    requestAnimationFrame(() => {
      map.setPaintProperty('bg', 'background-color', cssVar('--surface-2', '#151519'));
      map.setPaintProperty('streets', 'line-color', cssVar('--border-strong', '#333'));
      map.setPaintProperty('avenues', 'line-color', cssVar('--border-strong', '#444'));
      map.setPaintProperty('zones-line', 'line-color', cssVar('--surface', '#0e0e11'));
      map.setPaintProperty('zones-selected', 'line-color', cssVar('--fg', '#ededef'));
      map.setPaintProperty('props', 'circle-stroke-color', cssVar('--surface', '#0e0e11'));
    });
  }, [theme, ready]);

  if (failed)
    return (
      <div className="flex h-full items-center justify-center rounded-xl bg-surface-2 p-6 text-center text-sm text-fg-muted">
        WebGL no disponible en este dispositivo / WebGL unavailable on this device
      </div>
    );
  return <div ref={ref} data-no-swipe className="rei-map h-full w-full overflow-hidden rounded-xl" role="application" aria-label="Mapa sintético / Synthetic map" />;
}
