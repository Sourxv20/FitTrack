import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Map as Street, Satellite, Mountain, LocateFixed } from "lucide-react";
import type { RoutePoint } from "../../types";

const esri =
  'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noreferrer">Esri</a> &amp; contributors';
const layers = [
  {
    name: "Street",
    icon: Street,
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
  },
  {
    name: "Satellite",
    icon: Satellite,
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?blankTile=false",
    attribution: esri,
  },
  {
    name: "Topo",
    icon: Mountain,
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}?blankTile=false",
    attribution: esri,
  },
];

type Props = {
  points: RoutePoint[];
  center?: L.LatLngLiteral;
  accuracy?: number | null;
  simulated?: boolean;
  locate?: () => void;
};

export function RunMap({ points, center, accuracy, simulated, locate }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const follow = useRef(true);
  const source = useRef<string>("");
  const [layer, setLayer] = useState(layers[0]);
  const [nativeZoom, setNativeZoom] = useState(19);
  const [retry, setRetry] = useState(0);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const lat = center?.lat,
    lng = center?.lng;
  const history = !center;

  useEffect(() => {
    const el = container.current!;
    const map = L.map(el, { minZoom: 2, maxZoom: 19, zoomAnimation: false });
    mapRef.current = map;
    map.on("dragstart", () => {
      follow.current = false;
    });
    const observer = new ResizeObserver(() => {
      if (el.clientWidth && el.clientHeight) map.invalidateSize({ animate: false });
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current!;
    if (lat == null || lng == null) return;
    const type = points.length ? "route" : accuracy ? (accuracy > 30 ? "approximate" : "live") : "preview";
    const changed = source.current !== type;
    if (changed) follow.current = true;
    source.current = type;
    if (follow.current) {
      const zoom =
        changed && accuracy
          ? Math.min(17, Math.max(3, Math.floor(20 - Math.log2(accuracy))))
          : (map.getZoom() ?? 15);
      map.setView([lat, lng], zoom, { animate: false });
    }
  }, [lat, lng, points.length, accuracy]);

  useEffect(() => {
    const map = mapRef.current!;
    map.setMaxZoom(nativeZoom);
    const tiles = L.tileLayer(layer.url, {
      maxZoom: 19,
      maxNativeZoom: nativeZoom,
      attribution: layer.attribution,
      referrerPolicy: "strict-origin-when-cross-origin",
    });
    let timeout: number;
    const loading = () => {
      clearTimeout(timeout);
      setStatus("loading");
      timeout = window.setTimeout(() => setStatus("error"), 12000);
    };
    const failed = new Set<HTMLElement>();
    tiles.on("loading", loading);
    tiles.on("tileerror", (e) => {
      failed.add(e.tile);
    });
    tiles.on("tileunload", (e) => {
      failed.delete(e.tile);
    });
    tiles.on("load", () => {
      clearTimeout(timeout);
      // Some areas have imagery only at coarser levels. Never show a blank Esri placeholder.
      const zoom = map.getZoom();
      if (failed.size && layer.name !== "Street" && zoom > 15) {
        setNativeZoom(zoom - 1);
        return;
      }
      setStatus(failed.size ? "error" : "ready");
    });
    tiles.addTo(map);
    return () => {
      clearTimeout(timeout);
      tiles.remove();
      tiles.off();
    };
  }, [layer, retry, nativeZoom]);

  useEffect(() => {
    const map = mapRef.current!;
    const group = L.layerGroup().addTo(map);
    const segments: L.LatLngTuple[][] = [];
    points.forEach((point, index) => {
      if (!index || point.segment !== points[index - 1].segment) segments.push([]);
      segments[segments.length - 1].push([point.latitude, point.longitude]);
    });
    if (segments.length) {
      L.polyline(segments, { color: "#fff", weight: 8, opacity: 0.85 }).addTo(group);
      const line = L.polyline(segments, { color: "#ea4828", weight: 5 }).addTo(group);
      if (history) map.fitBounds(line.getBounds(), { padding: [35, 35], maxZoom: 17, animate: false });
      L.circleMarker(segments[0][0], { radius: 6, color: "white", fillColor: "#059669", fillOpacity: 1 })
        .addTo(group)
        .bindTooltip("Start");
    }
    const last = points.at(-1);
    const position: L.LatLngTuple | null =
      history && last
        ? [last.latitude, last.longitude]
        : lat != null && lng != null && (accuracy || last)
          ? [lat, lng]
          : null;
    if (position) {
      if (accuracy)
        L.circle(position, { radius: accuracy, color: "#2563eb", weight: 1, fillOpacity: 0.14 }).addTo(group);
      L.circleMarker(position, {
        radius: 8,
        color: "white",
        fillColor: simulated ? "#ea4828" : "#2563eb",
        fillOpacity: 1,
      })
        .addTo(group)
        .bindTooltip(history ? "Finish" : simulated ? "Simulation" : "Last GPS fix");
    }
    return () => {
      group.remove();
    };
  }, [points, history, lat, lng, accuracy, simulated]);

  return (
    <div className="space-y-3">
      <div
        role="group"
        aria-label="Map view"
        className="flex items-stretch gap-1 rounded-2xl bg-slate-100 dark:bg-slate-800 p-1"
      >
        {layers.map((option) => (
          <button
            key={option.name}
            type="button"
            title={"Switch to " + option.name + " View"}
            aria-pressed={layer === option}
            onClick={() => {
              setNativeZoom(19);
              setLayer(option);
            }}
            className={
              "flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition " +
              (layer === option
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700")
            }
          >
            <option.icon size={16} className="hidden sm:block" />
            {option.name}
          </button>
        ))}
      </div>
      <div
        className={"relative isolate overflow-hidden rounded-3xl " + (history ? "h-72" : "h-80 sm:h-[420px]")}
      >
        <div ref={container} aria-label={history ? "Saved route map" : "Running map"} />
        {center && (
          <button
            type="button"
            aria-label={locate ? "Show my live location" : "Recenter map"}
            title={locate ? "Show my live location" : "Recenter map"}
            onClick={() => {
              follow.current = true;
              if (locate) locate();
              mapRef.current?.setView(center, mapRef.current.getZoom(), { animate: false });
            }}
            className="absolute right-3 top-3 z-20 rounded-xl bg-white p-3 text-slate-900 shadow-md"
          >
            <LocateFixed size={19} />
          </button>
        )}
        {status !== "ready" && (
          <div
            role="status"
            className="absolute z-20 inset-x-3 bottom-7 mx-auto w-fit rounded-xl bg-slate-950/90 text-white px-3 py-2 text-xs shadow"
          >
            {status === "loading" ? (
              "Loading " + layer.name + "…"
            ) : (
              <>
                Some {layer.name} tiles failed to load.{" "}
                <button
                  className="underline font-bold p-1"
                  onClick={() => {
                    setNativeZoom(19);
                    setRetry((n) => n + 1);
                  }}
                >
                  Retry
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
