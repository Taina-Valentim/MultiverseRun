import { useEffect } from "react";
import { MapContainer, TileLayer, Polyline, useMap } from "react-leaflet";

function MapCenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

export default function RunMap({ coords, currentPos }) {
  const center = currentPos || (coords.length > 0 ? [coords[0].lat, coords[0].lng] : [-23.55, -46.63]);
  const polyline = coords.map((c) => [c.lat, c.lng]);

  return (
    <div className="w-full rounded-xl overflow-hidden border border-border" style={{ height: 200 }}>
      <MapContainer center={center} zoom={16} style={{ height: "100%", width: "100%" }} zoomControl={false} attributionControl={false}>
        <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
        {polyline.length > 1 && (
          <Polyline positions={polyline} color="#39FF14" weight={4} opacity={0.9} />
        )}
        {currentPos && (
          <MapCenter center={currentPos} />
        )}
      </MapContainer>
    </div>
  );
}