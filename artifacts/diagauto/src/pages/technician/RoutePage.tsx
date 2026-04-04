import { useState, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/lib/auth";
import {
  useGetTechnicianRoute,
  useUpdateAppointment,
  getGetTechnicianRouteQueryKey,
} from "@workspace/api-client-react";
import { formatDateTime, getStatusLabel, getStatusColor, cn } from "@/lib/utils";
import { MapPin, Clock, ExternalLink, Navigation } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface OsrmWaypoint {
  location: [number, number];
}
interface OsrmRoute {
  geometry: {
    coordinates: [number, number][];
  };
  duration: number;
  distance: number;
}
interface OsrmResponse {
  code: string;
  waypoints: OsrmWaypoint[];
  routes: OsrmRoute[];
}

async function fetchRoute(
  coords: [number, number][],
): Promise<OsrmRoute | null> {
  if (coords.length < 2) return null;
  try {
    const coordStr = coords.map(([lng, lat]) => `${lng},${lat}`).join(";");
    const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as OsrmResponse;
    if (data.code !== "Ok" || !data.routes.length) return null;
    return data.routes[0];
  } catch {
    return null;
  }
}

function buildGoogleMapsUrl(
  stops: Array<{ lat: number; lng: number; label: string }>,
): string {
  if (stops.length === 0) return "https://maps.google.com";
  if (stops.length === 1) {
    return `https://www.google.com/maps/dir/?api=1&destination=${stops[0].lat},${stops[0].lng}&travelmode=driving`;
  }
  const origin = stops[0];
  const destination = stops[stops.length - 1];
  const waypoints = stops
    .slice(1, -1)
    .map((s) => `${s.lat},${s.lng}`)
    .join("|");
  let url = `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&travelmode=driving`;
  if (waypoints) url += `&waypoints=${encodeURIComponent(waypoints)}`;
  return url;
}

export default function TechnicianRoutePage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<unknown>(null);
  const routeLayerRef = useRef<unknown>(null);

  const today = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(today);
  const [routeInfo, setRouteInfo] = useState<{
    durationMin: number;
    distanceKm: number;
    googleMapsUrl: string;
  } | null>(null);

  const { data: route, isLoading } = useGetTechnicianRoute();

  const updateStatusMutation = useUpdateAppointment({
    mutation: {
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: getGetTechnicianRouteQueryKey(),
        });
        toast({ title: "Statut mis à jour" });
      },
      onError: (err) => {
        toast({
          title: err instanceof Error ? err.message : "Erreur",
          variant: "destructive",
        });
      },
    },
  });

  useEffect(() => {
    const appointments = route?.appointments || [];
    if (!mapRef.current) return;

    const initMap = async () => {
      try {
        const L = (await import("leaflet")).default;

        // Destroy previous map instance
        if (mapInstanceRef.current) {
          (mapInstanceRef.current as { remove: () => void }).remove();
          mapInstanceRef.current = null;
          routeLayerRef.current = null;
        }
        if (!mapRef.current) return;

        // Default center: France
        const map = L.map(mapRef.current).setView([46.6, 2.3], 6);

        // Tile layer — OpenStreetMap
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "© OpenStreetMap contributors",
          maxZoom: 19,
        }).addTo(map);

        mapInstanceRef.current = map;

        if (appointments.length === 0) return;

        const validApts = appointments.filter(
          (a) => a.customerLat && a.customerLng,
        );
        if (validApts.length === 0) return;

        // Create numbered markers
        const markers: ReturnType<typeof L.marker>[] = [];
        validApts.forEach((apt, i) => {
          const icon = L.divIcon({
            className: "",
            html: `<div style="
              width:32px;height:32px;border-radius:50%;
              background:linear-gradient(135deg,#CE1126,#F5A623);
              color:white;font-weight:700;font-size:14px;
              display:flex;align-items:center;justify-content:center;
              box-shadow:0 2px 8px rgba(206,17,38,0.4);
              border:2px solid white;
            ">${i + 1}</div>`,
            iconSize: [32, 32],
            iconAnchor: [16, 16],
          });

          const marker = L.marker([apt.customerLat!, apt.customerLng!], {
            icon,
          });

          const popupContent = `
            <div style="font-family:system-ui,sans-serif;min-width:200px;">
              <div style="font-weight:700;margin-bottom:4px;">${apt.vehicleYear} ${apt.vehicleMake} ${apt.vehicleModel}</div>
              <div style="color:#666;font-size:13px;margin-bottom:2px;">${apt.customerName}</div>
              <div style="color:#666;font-size:12px;margin-bottom:6px;">${apt.customerAddress}</div>
              <a href="https://www.google.com/maps/dir/?api=1&destination=${apt.customerLat},${apt.customerLng}&travelmode=driving"
                target="_blank" rel="noopener noreferrer"
                style="color:#CE1126;font-size:12px;text-decoration:none;font-weight:600;">
                Ouvrir dans Google Maps →
              </a>
            </div>`;

          marker.bindPopup(popupContent).addTo(map);
          markers.push(marker);
        });

        // Fit map to markers
        if (markers.length > 0) {
          const group = L.featureGroup(markers);
          map.fitBounds(group.getBounds().pad(0.2));
        }

        // Fetch and draw route via OSRM
        const coords: [number, number][] = validApts.map((a) => [
          a.customerLng!,
          a.customerLat!,
        ]);
        const routeData = await fetchRoute(coords);

        if (routeData) {
          const latlngs = routeData.geometry.coordinates.map(
            ([lng, lat]: [number, number]) => [lat, lng] as [number, number],
          );

          const polyline = L.polyline(latlngs, {
            color: "#CE1126",
            weight: 4,
            opacity: 0.85,
          }).addTo(map);

          routeLayerRef.current = polyline;

          const durationMin = Math.round(routeData.duration / 60);
          const distanceKm = Math.round(routeData.distance / 100) / 10;

          const googleMapsUrl = buildGoogleMapsUrl(
            validApts.map((a, i) => ({
              lat: a.customerLat!,
              lng: a.customerLng!,
              label: String(i + 1),
            })),
          );

          setRouteInfo({ durationMin, distanceKm, googleMapsUrl });
        }
      } catch {
        // Leaflet unavailable
      }
    };

    setRouteInfo(null);
    void initMap();

    return () => {
      if (mapInstanceRef.current) {
        (mapInstanceRef.current as { remove: () => void }).remove();
        mapInstanceRef.current = null;
        routeLayerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  if (!user || user.role !== "technician") {
    navigate("/connexion");
    return null;
  }

  const aptsList = route?.appointments || [];

  return (
    <AppLayout title="Ma tournée">
      <div className="space-y-4">
        <div className="flex items-center gap-3 flex-wrap">
          <label className="text-sm font-medium text-muted-foreground">Date</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-1.5 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
          />
          <span className="text-sm text-muted-foreground">
            {aptsList.length} intervention{aptsList.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Map */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div ref={mapRef} style={{ height: aptsList.length > 0 ? 360 : 200 }} />
        </div>

        {/* Route summary bar */}
        {routeInfo && (
          <div className="bg-card border border-border rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5 text-sm">
                <Navigation className="w-4 h-4 text-[#CE1126]" />
                <span className="font-semibold">{routeInfo.distanceKm} km</span>
                <span className="text-muted-foreground">au total</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm">
                <Clock className="w-4 h-4 text-[#F5A623]" />
                <span className="font-semibold">{routeInfo.durationMin} min</span>
                <span className="text-muted-foreground">estimés</span>
              </div>
            </div>
            <a
              href={routeInfo.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-sm text-primary border border-primary/30 px-3 py-1.5 rounded-lg hover:bg-primary/5 transition-colors font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Voir avec le trafic (Google Maps)
            </a>
          </div>
        )}

        {/* Appointments list */}
        <div className="space-y-3">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="bg-card border border-border rounded-xl p-4 animate-pulse"
              >
                <div className="h-4 bg-muted rounded w-48 mb-2" />
                <div className="h-3 bg-muted rounded w-32" />
              </div>
            ))
          ) : aptsList.length > 0 ? (
            aptsList.map((apt, i) => (
              <div
                key={apt.id}
                className="bg-card border border-border rounded-xl p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-[#CE1126]/20 to-[#F5A623]/20 text-[#CE1126] rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">
                      {i + 1}
                    </div>
                    <div>
                      <p className="font-semibold text-sm">
                        {apt.vehicleYear} {apt.vehicleMake} {apt.vehicleModel}
                      </p>
                      <p className="text-sm text-muted-foreground">{apt.customerName}</p>
                      {apt.customerPhone && (
                        <a
                          href={`tel:${apt.customerPhone}`}
                          className="text-sm text-primary hover:underline"
                        >
                          {apt.customerPhone}
                        </a>
                      )}
                      <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        <span>{apt.customerAddress}</span>
                      </div>
                      {apt.scheduledAt && (
                        <div className="flex items-center gap-1 mt-0.5 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3 flex-shrink-0" />
                          <span>{formatDateTime(apt.scheduledAt)}</span>
                        </div>
                      )}
                      {/* Navigate to this address */}
                      {apt.customerLat && apt.customerLng && (
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${apt.customerLat},${apt.customerLng}&travelmode=driving`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 mt-1 text-xs text-[#CE1126] hover:underline"
                        >
                          <Navigation className="w-3 h-3" />
                          Itinéraire
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <span
                      className={cn(
                        "text-xs px-2 py-0.5 rounded-full font-medium",
                        getStatusColor(apt.status),
                      )}
                    >
                      {getStatusLabel(apt.status)}
                    </span>
                    <div className="flex gap-2">
                      {apt.status === "confirmed" && (
                        <button
                          onClick={() =>
                            updateStatusMutation.mutate({
                              id: apt.id,
                              data: { status: "in_progress" },
                            })
                          }
                          className="text-xs bg-primary text-white px-2.5 py-1 rounded-lg hover:bg-primary/90"
                        >
                          Démarrer
                        </button>
                      )}
                      {apt.status === "in_progress" && (
                        <button
                          onClick={() =>
                            updateStatusMutation.mutate({
                              id: apt.id,
                              data: { status: "completed" },
                            })
                          }
                          className="text-xs bg-green-600 text-white px-2.5 py-1 rounded-lg hover:bg-green-700"
                        >
                          Terminer
                        </button>
                      )}
                      <Link
                        href={`/intervention/${apt.id}`}
                        className="text-xs border border-border px-2.5 py-1 rounded-lg hover:bg-muted bg-background"
                      >
                        Fiche
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="bg-card border border-border rounded-xl p-12 text-center text-sm text-muted-foreground">
              Aucun rendez-vous pour cette date
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
