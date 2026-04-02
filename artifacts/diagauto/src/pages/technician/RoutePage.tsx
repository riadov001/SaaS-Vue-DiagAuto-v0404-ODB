import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { formatDateTime, getStatusLabel, getStatusColor, cn } from "@/lib/utils";
import { MapPin, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface RouteAppointment {
  id: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: number;
  customerName: string;
  customerPhone?: string | null;
  customerAddress: string;
  scheduledAt?: string | null;
  status: string;
  lat?: number | null;
  lng?: number | null;
  distanceKm?: number | null;
}

export default function TechnicianRoutePage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  const today = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(today);

  const { data: appointments, isLoading } = useQuery({
    queryKey: ["technician-route", selectedDate],
    queryFn: () =>
      api.get<{ appointments: RouteAppointment[] }>(`/technician/route?date=${selectedDate}`),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.put(`/appointments/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["technician-route"] });
      toast({ title: "Statut mis a jour" });
    },
    onError: (err: any) => toast({ title: err.message, variant: "destructive" }),
  });

  useEffect(() => {
    const apts = appointments?.appointments || [];
    const validApts = apts.filter((a) => a.lat && a.lng);
    if (validApts.length === 0 || !mapRef.current) return;

    const initMap = async () => {
      try {
        const L = (await import("leaflet")).default;
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        }
        if (!mapRef.current) return;
        const map = L.map(mapRef.current).setView([46.6, 2.3], 6);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "© OpenStreetMap contributors",
        }).addTo(map);
        mapInstanceRef.current = map;

        const bounds: [number, number][] = [];
        validApts.forEach((apt, i) => {
          if (!apt.lat || !apt.lng) return;
          const icon = L.divIcon({
            html: `<div style="background:#1e40af;color:white;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:bold;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.3)">${i + 1}</div>`,
            className: "",
            iconSize: [26, 26],
            iconAnchor: [13, 13],
          });
          const marker = L.marker([apt.lat, apt.lng], { icon });
          marker.bindPopup(
            `<div style="min-width:180px"><strong>${apt.vehicleYear} ${apt.vehicleMake} ${apt.vehicleModel}</strong><br/>${apt.customerName}<br/><small>${apt.customerAddress}</small></div>`,
          );
          marker.addTo(map);
          bounds.push([apt.lat, apt.lng]);
        });
        if (bounds.length > 0) map.fitBounds(bounds, { padding: [40, 40] });
      } catch (_) {
        // Leaflet unavailable in this env
      }
    };

    initMap();
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [appointments]);

  if (!user || user.role !== "technician") {
    navigate("/connexion");
    return null;
  }

  const aptsList = appointments?.appointments || [];

  return (
    <AppLayout title="Ma tournee">
      <div className="space-y-4">
        {/* Date selector */}
        <div className="flex items-center gap-3">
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
        {aptsList.some((a) => a.lat && a.lng) && (
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div ref={mapRef} style={{ height: 300 }} />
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
                    <div className="w-8 h-8 bg-primary/10 text-primary rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">
                      {i + 1}
                    </div>
                    <div>
                      <p className="font-semibold text-sm">
                        {apt.vehicleYear} {apt.vehicleMake} {apt.vehicleModel}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {apt.customerName}
                      </p>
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
                              status: "in_progress",
                            })
                          }
                          className="text-xs bg-primary text-white px-2.5 py-1 rounded-lg hover:bg-primary/90"
                        >
                          Demarrer
                        </button>
                      )}
                      {apt.status === "in_progress" && (
                        <button
                          onClick={() =>
                            updateStatusMutation.mutate({
                              id: apt.id,
                              status: "completed",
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
