import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import mapboxgl, {
  type GeoJSONSource,
  type Map as MapboxMap,
} from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import type { IncidentPin, WatchFootprint } from "./types";

export type { IncidentPin, WatchFootprint } from "./types";

interface GlobeMapBoxProps {
  /** data-testid hook for the map container (kept as "globe-map"). */
  testId?: string;
  style?: CSSProperties;
  className?: string;
  token: string;
  pins: IncidentPin[];
  footprints: WatchFootprint[];
  selectedId: string | null;
  onSelect?: (id: string | null) => void;
  /** Slow idle drift; pauses while the reader interacts. */
  autoRotate?: boolean;
  onReady?: (map: MapboxMap) => void;
  fallback?: ReactNode;
}

const GIBS_BLUE_MARBLE =
  "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/2025-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg";
const GIBS_BLACK_MARBLE =
  "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2025-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg";

/** Degrees per second of idle drift. */
const SPIN_DEG_PER_S = 2.2;
/** Quiet period after user interaction before the drift resumes. */
const SPIN_RESUME_MS = 4000;

function pinsCollection(pins: IncidentPin[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: pins.map((p) => ({
      type: "Feature" as const,
      properties: {
        id: p.id,
        title: p.title,
        confidence: p.confidence,
        status: p.status,
        fresh: p.fresh,
        color: statusColor(p.status),
      },
      geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] },
    })),
  };
}

function footprintsCollection(
  footprints: WatchFootprint[],
): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: footprints.map((f) => ({
      type: "Feature" as const,
      properties: { id: f.id, label: f.label },
      geometry: { type: "Polygon" as const, coordinates: f.polygon },
    })),
  };
}

function statusColor(status: string): string {
  if (status === "queued") return "#f0a832";
  if (status === "approved") return "#3ddc84";
  if (status === "rejected") return "#8b93a3";
  return "#58c4e8";
}

/**
 * Mapbox night globe: Standard basemap in the night preset, NASA Blue Marble
 * relief plus recolored VIIRS city lights, watch footprints, and alert pins
 * drawn as halo/core/pulse circle layers with confidence sizing. Decorative
 * layers install defensively so a tile or style hiccup never breaks pins.
 */
export default function GlobeMapBox({
  testId,
  style,
  className,
  token,
  pins,
  footprints,
  selectedId,
  onSelect,
  autoRotate = true,
  onReady,
  fallback,
}: GlobeMapBoxProps) {
  const divRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapboxMap | null>(null);
  const loadedRef = useRef(false);
  const [failed, setFailed] = useState(false);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  useEffect(() => {
    const el = divRef.current;
    if (!el) return;
    let map: MapboxMap | null = null;
    try {
      mapboxgl.accessToken = token;
      map = new mapboxgl.Map({
        container: el,
        style: "mapbox://styles/mapbox/standard",
        projection: "globe",
        center: [-30, 20],
        zoom: 1.35,
        minZoom: 0.6,
        maxZoom: 16,
      });
    } catch {
      setFailed(true);
      return;
    }
    mapRef.current = map;
    loadedRef.current = false;
    // Dev/e2e handle so probes can reach the live map.
    const known = (window as unknown as { __argusMaps?: unknown[] }).__argusMaps ?? [];
    (window as unknown as { __argusMaps?: unknown[] }).__argusMaps = [...known, map];

    map.on("load", () => {
      if (!map) return;
      loadedRef.current = true;
      try {
        map.setConfigProperty("basemap", "lightPreset", "night");
      } catch {
        /* standard-style config unsupported: keep the default preset */
      }
      try {
        map.setFog({
          color: "rgb(5, 5, 5)",
          "space-color": "#050505",
          "star-intensity": 0.12,
        });
      } catch {
        /* fog unsupported on this style: the atmosphere still paints */
      }
      installImagery(map);
      installPinLayers(map, (id) => selectRef.current?.(id));
      paintData(map, pinsRef.current, footprintsRef.current, selectedRef.current);
      readyRef.current?.(map);
    });
    return () => {
      try {
        map?.remove();
      } catch {
        /* noop */
      }
      if (mapRef.current === map) mapRef.current = null;
      loadedRef.current = false;
    };
    // Rebuild only when the token changes; pins stream through refs below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const pinsRef = useRef(pins);
  pinsRef.current = pins;
  const footprintsRef = useRef(footprints);
  footprintsRef.current = footprints;
  const selectedRef = useRef(selectedId);
  selectedRef.current = selectedId;

  // Stream pin, footprint, and selection state into the live sources.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    paintData(map, pins, footprints, selectedId);
  }, [pins, footprints, selectedId]);

  // Idle drift: slow spin while zoomed out, paused on interaction.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !autoRotate || failed) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = performance.now();
    let lastInteract = -Infinity;
    const mark = () => {
      lastInteract = performance.now();
    };
    const canvas = map.getCanvas();
    canvas.addEventListener("pointerdown", mark);
    canvas.addEventListener("wheel", mark);
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      try {
        if (now - lastInteract > SPIN_RESUME_MS && map.getZoom() < 3) {
          const c = map.getCenter();
          const wrapped = ((((c.lng + SPIN_DEG_PER_S * dt) % 360) + 540) % 360) - 180;
          map.setCenter([wrapped, c.lat]);
        }
      } catch {
        /* map torn down mid-frame */
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", mark);
      canvas.removeEventListener("wheel", mark);
    };
  }, [autoRotate, failed, token]);

  // Gentle pulse for fresh pins: the ring breathes on a shared timer.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || failed) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const step = () => {
      try {
        if (map.getLayer("incident-pulse")) {
          const t = (Date.now() % 2400) / 2400;
          map.setPaintProperty("incident-pulse", "circle-stroke-opacity", 0.55 * (1 - t));
          map.setPaintProperty("incident-pulse", "circle-radius", 6 + 14 * t);
        }
      } catch {
        /* layer not installed yet */
      }
      raf = requestAnimationFrame(step);
    };
    const start = window.setTimeout(() => {
      raf = requestAnimationFrame(step);
    }, 1500);
    return () => {
      window.clearTimeout(start);
      cancelAnimationFrame(raf);
    };
  }, [failed, token]);

  return (
    <div ref={divRef} data-testid={testId} style={style} className={className}>
      {failed && fallback}
    </div>
  );
}

function installImagery(map: MapboxMap) {
  try {
    if (!map.getSource("blue-marble")) {
      map.addSource("blue-marble", {
        type: "raster",
        tiles: [GIBS_BLUE_MARBLE],
        tileSize: 256,
        maxzoom: 8,
        attribution: "NASA GIBS Blue Marble",
      });
      map.addLayer({
        id: "blue-marble",
        type: "raster",
        source: "blue-marble",
        paint: {
          "raster-saturation": -1,
          "raster-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.9, 7.6, 0],
        },
      });
    }
  } catch {
    /* relief is decorative */
  }
  try {
    if (!map.getSource("black-marble")) {
      map.addSource("black-marble", {
        type: "raster",
        tiles: [GIBS_BLACK_MARBLE],
        tileSize: 256,
        maxzoom: 8,
        attribution: "NASA GIBS Black Marble",
      });
      map.addLayer({
        id: "black-marble",
        type: "raster",
        source: "black-marble",
        paint: {
          "raster-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.85, 7.6, 0],
        },
      });
    }
  } catch {
    /* city lights are decorative */
  }
}

function installPinLayers(map: MapboxMap, onSelect: (id: string | null) => void) {
  try {
    if (!map.getSource("footprints")) {
      map.addSource("footprints", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "footprint-fill",
        type: "fill",
        source: "footprints",
        paint: { "fill-color": "#58c4e8", "fill-opacity": 0.08 },
      });
      map.addLayer({
        id: "footprint-line",
        type: "line",
        source: "footprints",
        paint: { "line-color": "#58c4e8", "line-width": 1.5 },
      });
    }
  } catch {
    /* footprints are decorative */
  }
  try {
    if (map.getSource("incidents")) return;
    map.addSource("incidents", {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
    map.addLayer({
      id: "incident-halo",
      type: "circle",
      source: "incidents",
      paint: {
        "circle-color": ["get", "color"],
        "circle-blur": 1,
        "circle-opacity": 0.35,
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 10, 6, 22],
      },
    });
    map.addLayer({
      id: "incident-core",
      type: "circle",
      source: "incidents",
      paint: {
        "circle-color": ["get", "color"],
        "circle-stroke-color": "#04070d",
        "circle-stroke-width": 1,
        "circle-radius": [
          "interpolate",
          ["linear"],
          ["zoom"],
          0,
          ["+", 3, ["*", ["get", "confidence"], 4]],
          6,
          ["+", 5, ["*", ["get", "confidence"], 8]],
        ],
      },
    });
    map.addLayer({
      id: "incident-pulse",
      type: "circle",
      source: "incidents",
      filter: ["==", ["get", "fresh"], true],
      paint: {
        "circle-color": "transparent",
        "circle-stroke-color": ["get", "color"],
        "circle-stroke-width": 1.5,
        "circle-stroke-opacity": 0.5,
        "circle-radius": 8,
      },
    });
    map.addLayer({
      id: "incident-selected",
      type: "circle",
      source: "incidents",
      paint: {
        "circle-color": "transparent",
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 2,
        "circle-radius": 12,
      },
    });
    map.addLayer({
      id: "incident-labels",
      type: "symbol",
      source: "incidents",
      minzoom: 2.6,
      layout: {
        "text-field": ["get", "title"],
        "text-size": 11,
        "text-offset": [0, 1.4],
        "text-anchor": "top",
      },
      paint: {
        "text-color": "#dfe9f2",
        "text-halo-color": "#04070d",
        "text-halo-width": 1.5,
      },
    });
  } catch {
    /* pins install on the next load */
  }

  try {
    map.on("click", "incident-core", (e) => {
      const id = e.features?.[0]?.properties?.["id"];
      onSelect(typeof id === "string" ? id : null);
    });
    map.on("click", (e) => {
      const hits = map.queryRenderedFeatures(e.point, {
        layers: ["incident-core"],
      });
      if (hits.length === 0) onSelect(null);
    });
    map.getCanvas().style.cursor = "pointer";
  } catch {
    /* click wiring is additive */
  }
}

function paintData(
  map: MapboxMap,
  pins: IncidentPin[],
  footprints: WatchFootprint[],
  selectedId: string | null,
) {
  try {
    (map.getSource("incidents") as GeoJSONSource | undefined)?.setData(
      pinsCollection(pins),
    );
  } catch {
    /* style not ready; the next paint retries */
  }
  try {
    (map.getSource("footprints") as GeoJSONSource | undefined)?.setData(
      footprintsCollection(footprints),
    );
  } catch {
    /* style not ready; the next paint retries */
  }
  try {
    if (map.getLayer("incident-selected")) {
      map.setFilter("incident-selected", [
        "==",
        ["get", "id"],
        selectedId ?? "__none__",
      ]);
    }
  } catch {
    /* selection filter is decorative */
  }
}
