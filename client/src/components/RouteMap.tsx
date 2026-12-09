import React, { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { RoutePoint } from "../types";
import { useTheme } from "../context/ThemeContext";

interface RouteMapProps {
  center: { lat: number; lng: number };
  points: RoutePoint[];
  heightClass?: string;
  interactive?: boolean;
  fitBoundsToRoute?: boolean;
}

function buildRasterStyle(isDark: boolean): maplibregl.StyleSpecification {
  const tileUrl = isDark
    ? "https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png"
    : "https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png";

  return {
    version: 8,
    sources: {
      basemap: {
        type: "raster",
        tiles: [tileUrl],
        tileSize: 256,
        attribution: "&copy; OpenStreetMap contributors &copy; CARTO"
      }
    },
    layers: [
      {
        id: "basemap-layer",
        type: "raster",
        source: "basemap",
        minzoom: 0,
        maxzoom: 19
      }
    ]
  };
}

export const RouteMap: React.FC<RouteMapProps> = ({
  center,
  points,
  heightClass = "h-72 sm:h-96",
  interactive = true,
  fitBoundsToRoute = false
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const { isDark } = useTheme();
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;

    try {
      const map = new maplibregl.Map({
        container: containerRef.current,
        style: buildRasterStyle(isDark),
        center: [center.lng, center.lat],
        zoom: 15,
        interactive,
        attributionControl: { compact: true }
      });

      map.on("load", () => {
        map.addSource("run-route", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: points.map((p) => [p.longitude, p.latitude])
            }
          }
        });

        map.addLayer({
          id: "run-route-line",
          type: "line",
          source: "run-route",
          layout: {
            "line-join": "round",
            "line-cap": "round"
          },
          paint: {
            "line-color": "#FF7A45",
            "line-width": 4
          }
        });
      });

      const dotEl = document.createElement("div");
      dotEl.style.width = "14px";
      dotEl.style.height = "14px";
      dotEl.style.borderRadius = "9999px";
      dotEl.style.background = "#FF7A45";
      dotEl.style.border = "2.5px solid #FFFFFF";

      markerRef.current = new maplibregl.Marker({ element: dotEl })
        .setLngLat([center.lng, center.lat])
        .addTo(map);

      mapRef.current = map;

      return () => {
        map.remove();
        mapRef.current = null;
        markerRef.current = null;
      };
    } catch {
      setWebglFailed(true);
    }
  }, [isDark]);

  // Update route source & center dynamically
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const coords = points.map((p) => [p.longitude, p.latitude] as [number, number]);
    const src = map.getSource("run-route") as maplibregl.GeoJSONSource | undefined;
    if (src) {
      src.setData({
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: coords
        }
      });
    }

    const latest = points[points.length - 1];
    const targetLng = latest ? latest.longitude : center.lng;
    const targetLat = latest ? latest.latitude : center.lat;

    if (markerRef.current) {
      markerRef.current.setLngLat([targetLng, targetLat]);
    }

    if (fitBoundsToRoute && coords.length >= 2) {
      const bounds = coords.reduce(
        (b, c) => b.extend(c),
        new maplibregl.LngLatBounds(coords[0], coords[0])
      );
      map.fitBounds(bounds, { padding: 36, duration: 300 });
    } else {
      map.panTo([targetLng, targetLat], { duration: 250 });
    }
  }, [points, center.lat, center.lng, fitBoundsToRoute]);

  if (webglFailed) {
    // Crisp SVG fallback when WebGL is unavailable (e.g. restricted environments)
    const lats = points.map((p) => p.latitude);
    const lngs = points.map((p) => p.longitude);
    const minLat = lats.length ? Math.min(...lats) : center.lat - 0.005;
    const maxLat = lats.length ? Math.max(...lats) : center.lat + 0.005;
    const minLng = lngs.length ? Math.min(...lngs) : center.lng - 0.005;
    const maxLng = lngs.length ? Math.max(...lngs) : center.lng + 0.005;
    const d =
      points.length >= 2
        ? points
            .map((p, idx) => {
              const x = 24 + ((p.longitude - minLng) / (maxLng - minLng || 0.001)) * 352;
              const y = 176 - ((p.latitude - minLat) / (maxLat - minLat || 0.001)) * 152;
              return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(" ")
        : "";

    return (
      <div
        className={`w-full ${heightClass} rounded-[12px] bg-[var(--bg-base)] border border-[var(--border-default)] flex items-center justify-center relative overflow-hidden`}
      >
        <svg viewBox="0 0 400 200" className="w-full h-full" role="img" aria-label="GPS route preview">
          {d && <path d={d} fill="none" stroke="var(--run)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
          <circle cx={points.length ? 200 : 200} cy={100} r="5" fill="var(--run)" />
        </svg>
        <span className="absolute bottom-2 left-3 text-[11px] text-[var(--text-tertiary)] tabular">
          {center.lat.toFixed(4)}, {center.lng.toFixed(4)}
        </span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-[12px] border border-[var(--border-default)] overflow-hidden bg-[var(--bg-base)]`}
    />
  );
};
