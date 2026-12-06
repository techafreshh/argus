import { useCallback, useEffect, useMemo, useState } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import GlobeMapBox from "../components/map/GlobeMapBox";
import GlobeMap from "../components/map/GlobeMap";
import type { IncidentPin, WatchFootprint } from "../components/map/types";
import { AlertDetail } from "@/components/alerts/alert-detail";
import {
  approveAlert,
  isAuthError,
  listAlerts,
  listWatches,
  rejectAlert,
  type AlertItem,
  type Watch,
} from "../api";

/** The camera calls both renderers share; keeps the selection logic typed. */
type CameraMap = {
  flyTo(options: { center: [number, number]; zoom: number }): unknown;
  getZoom(): number;
};

/** Build-time Mapbox token; empty means the MapLibre fallback renders. */
const MAPBOX_TOKEN = (import.meta.env.VITE_MAPBOX_TOKEN as string | undefined)?.trim() ?? "";

/** Freshness window for the pulse ring, in hours. */
const FRESH_HOURS = 36;

type StatusFilter = "all" | "queued" | "approved" | "rejected";

function bboxOf(region: unknown): [number, number, number, number] | null {
  if (typeof region !== "object" || region === null) return null;
  const coords = (region as { coords?: unknown }).coords;
  if (!Array.isArray(coords) || coords.length !== 4) return null;
  const nums = coords.map(Number);
  if (nums.some((n) => !Number.isFinite(n))) return null;
  const [minLon, minLat, maxLon, maxLat] = nums as [number, number, number, number];
  if (minLon >= maxLon || minLat >= maxLat) return null;
  return [minLon, minLat, maxLon, maxLat];
}

function centroid(bbox: [number, number, number, number]): [number, number] {
  return [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2];
}

function isFresh(createdAt: string): boolean {
  const t = new Date(createdAt).getTime();
  if (Number.isNaN(t)) return false;
  return Date.now() - t < FRESH_HOURS * 3600 * 1000;
}

function fmtConfidence(v: number): string {
  return `${Math.round(v <= 1 ? v * 100 : v)}%`;
}

function errText(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/**
 * Live incident globe: every alert becomes a severity-colored pin at its
 * watch centroid, with a ticker, status filters, and an evidence card that
 * approves or rejects in place. Renders the Mapbox night globe when a token
 * is configured, otherwise the MapLibre globe with the same dashboard around
 * it so offline and tokenless builds keep working.
 */
export default function IncidentGlobe() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [watches, setWatches] = useState<Watch[]>([]);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [map, setMap] = useState<CameraMap | null>(null);

  const fitWatches = useCallback(() => {
    if (!map) return;
    try {
      map.flyTo({ center: [5, 8], zoom: 1.45 });
    } catch {
      /* camera move is decorative */
    }
  }, [map]);

  const refresh = useCallback(async () => {
    try {
      const [a, w] = await Promise.all([listAlerts(), listWatches()]);
      setAlerts(a);
      setWatches(w);
      setNote("");
    } catch (err) {
      setNote(`Incident feed unavailable — ${errText(err)}`);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const watchById = useMemo(() => {
    const out = new Map<string, Watch>();
    for (const w of watches) out.set(w.id, w);
    return out;
  }, [watches]);

  const footprints: WatchFootprint[] = useMemo(
    () =>
      watches.flatMap((w) => {
        const bbox = bboxOf(w.region);
        if (!bbox) return [];
        const [minLon, minLat, maxLon, maxLat] = bbox;
        return [
          {
            id: w.id,
            label: w.name,
            polygon: [
              [
                [minLon, minLat],
                [maxLon, minLat],
                [maxLon, maxLat],
                [minLon, maxLat],
                [minLon, minLat],
              ],
            ],
          },
        ];
      }),
    [watches],
  );

  const pins: IncidentPin[] = useMemo(
    () =>
      alerts.flatMap((a) => {
        const watch = watchById.get(a.watch_id);
        const bbox = watch ? bboxOf(watch.region) : null;
        if (!bbox) return [];
        const [lng, lat] = centroid(bbox);
        return [
          {
            id: a.id,
            title: a.title,
            confidence: Number(a.confidence) || 0,
            status: a.status,
            fresh: isFresh(a.created_at),
            lng,
            lat,
          },
        ];
      }),
    [alerts, watchById],
  );

  const counts = useMemo(() => {
    const out: Record<StatusFilter, number> = {
      all: alerts.length,
      queued: 0,
      approved: 0,
      rejected: 0,
    };
    for (const a of alerts) {
      if (a.status === "queued") out.queued += 1;
      else if (a.status === "approved") out.approved += 1;
      else if (a.status === "rejected") out.rejected += 1;
    }
    return out;
  }, [alerts]);

  const visible = useMemo(
    () => (filter === "all" ? pins : pins.filter((p) => p.status === filter)),
    [pins, filter],
  );

  const ticker = useMemo(() => {
    const byId = new Map(pins.map((p) => [p.id, p]));
    return alerts
      .filter((a) => filter === "all" || a.status === filter)
      .filter((a) => byId.has(a.id))
      .slice(0, 8);
  }, [alerts, filter, pins]);

  const selected = selectedId ? (alerts.find((a) => a.id === selectedId) ?? null) : null;
  const selectedWatch = selected ? (watchById.get(selected.watch_id) ?? null) : null;

  const select = useCallback(
    (id: string | null) => {
      setSelectedId(id);
      if (id && map) {
        const pin = pins.find((p) => p.id === id);
        if (pin) {
          try {
            map.flyTo({ center: [pin.lng, pin.lat], zoom: Math.max(map.getZoom(), 2.5) });
          } catch {
            /* camera move is decorative */
          }
        }
      }
    },
    [map, pins],
  );

  const decide = useCallback(
    async (kind: "approve" | "reject") => {
      if (!selected) return;
      try {
        if (kind === "approve") await approveAlert(selected.id);
        else await rejectAlert(selected.id);
        setSelectedId(null);
        await refresh();
      } catch (err) {
        setNote(
          isAuthError(err)
            ? "Sign in with GitHub to decide alerts."
            : `Decision failed — ${errText(err)}`,
        );
      }
    },
    [selected, refresh],
  );

  return (
    <div className="incident-globe">
      <div className="incident-chips" role="group" aria-label="alert status filter">
        {(["all", "queued", "approved", "rejected"] as StatusFilter[]).map((s) => (
          <button
            key={s}
            type="button"
            className={filter === s ? "beui-chip beui-chip--active" : "beui-chip"}
            data-testid={`filter-${s}`}
            aria-pressed={filter === s}
            onClick={() => setFilter(s)}
          >
            {s} · {counts[s]}
          </button>
        ))}
        <button type="button" className="beui-chip" onClick={fitWatches}>
          recenter
        </button>
      </div>

      {MAPBOX_TOKEN ? (
        <GlobeMapBox
          testId="globe-map"
          style={{ height: "clamp(460px, calc(100vh - 330px), 860px)" }}
          token={MAPBOX_TOKEN}
          pins={visible}
          footprints={footprints}
          selectedId={selectedId}
          onSelect={select}
          autoRotate
          onReady={setMap}
        />
      ) : (
        <GlobeMap
          testId="globe-map"
          style={{ height: "clamp(460px, calc(100vh - 330px), 860px)" }}
          basemap="dark"
          initialCenter={[5, 8]}
          initialZoom={1.45}
          pins={visible}
          footprints={footprints}
          selectedId={selectedId}
          onSelect={select}
          autoRotate
          onReady={setMap}
        />
      )}

      <div className="globe-legend" aria-label="globe legend">
        <span className="globe-legend__item">
          <span className="ticker-dot ticker-dot--queued" aria-hidden="true" /> queued
        </span>
        <span className="globe-legend__item">
          <span className="ticker-dot ticker-dot--approved" aria-hidden="true" /> approved
        </span>
        <span className="globe-legend__item">
          <span className="ticker-dot ticker-dot--rejected" aria-hidden="true" /> rejected
        </span>
        <span className="globe-legend__item globe-legend__hint">
          pin size = confidence · dashed outline = watch footprint
          {MAPBOX_TOKEN ? " · night render" : " · token-free dark render"}
        </span>
      </div>

      {!MAPBOX_TOKEN && (
        <p className="note" data-testid="mapbox-note">
          Dark canvas render. Set VITE_MAPBOX_TOKEN for the city-lights night globe;
          every pin and footprint already works without it.
        </p>
      )}

      {ticker.length > 0 && (
        <div className="incident-ticker" aria-label="latest alerts">
          {ticker.map((a) => (
            <button
              key={a.id}
              type="button"
              data-testid={`ticker-${a.id}`}
              className={a.id === selectedId ? "ticker-card ticker-card--active" : "ticker-card"}
              onClick={() => select(a.id === selectedId ? null : a.id)}
            >
              <span className={`ticker-dot ticker-dot--${a.status}`} aria-hidden="true" />
              <span className="ticker-title">{a.title}</span>
              <span className="ticker-conf">{fmtConfidence(a.confidence)}</span>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <AlertDetail
          alert={selected}
          watch={selectedWatch ?? undefined}
          onApprove={() => decide("approve")}
          onReject={() => decide("reject")}
          onClose={() => setSelectedId(null)}
        />
      )}

      {note && <p className="note note--warn">{note}</p>}
    </div>
  );
}
