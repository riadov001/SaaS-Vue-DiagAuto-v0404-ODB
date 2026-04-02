import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import {
  formatPrice,
  formatDateTime,
  getStatusLabel,
  getStatusColor,
  cn,
} from "@/lib/utils";
import { Wrench, Plus, Calendar, CheckCircle } from "lucide-react";

interface Appointment {
  id: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: number;
  vehiclePlate?: string | null;
  customerAddress: string;
  priceEuroCents: number;
  status: string;
  createdAt: string;
  scheduledAt?: string | null;
}

export default function CustomerAppointmentsPage() {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();

  const { data, isLoading } = useQuery({
    queryKey: ["my-appointments"],
    queryFn: () => api.get<{ data: Appointment[] }>("/appointments/my"),
    enabled: !!user,
  });

  if (!user && !isLoading) {
    navigate("/connexion");
    return null;
  }

  const appointments = data?.data || [];

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="border-b border-border bg-white sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Wrench className="w-4 h-4 text-white" />
            </div>
            <span className="text-xl font-bold text-foreground">DiagAuto</span>
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground hidden sm:block">{user?.name}</span>
            <button onClick={handleLogout} className="text-sm text-muted-foreground hover:text-foreground">
              Deconnexion
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Mes rendez-vous</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Suivez l'historique de vos diagnostics
            </p>
          </div>
          <Link
            href="/reserver"
            className="flex items-center gap-2 bg-primary text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nouveau rendez-vous
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-white border border-border rounded-xl p-5 animate-pulse">
                <div className="h-4 bg-muted rounded w-48 mb-2" />
                <div className="h-3 bg-muted rounded w-32" />
              </div>
            ))}
          </div>
        ) : appointments.length > 0 ? (
          <div className="space-y-3">
            {appointments.map((apt) => (
              <div key={apt.id} className="bg-white border border-border rounded-xl p-5 hover:border-primary/30 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-foreground">
                        {apt.vehicleYear} {apt.vehicleMake} {apt.vehicleModel}
                      </h3>
                      {apt.vehiclePlate && (
                        <span className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded">
                          {apt.vehiclePlate}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {apt.scheduledAt
                          ? formatDateTime(apt.scheduledAt)
                          : formatDateTime(apt.createdAt)}
                      </span>
                      <span>{apt.customerAddress}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", getStatusColor(apt.status))}>
                      {getStatusLabel(apt.status)}
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      {formatPrice(apt.priceEuroCents)}
                    </span>
                  </div>
                </div>
                {apt.status === "completed" && (
                  <div className="mt-3 pt-3 border-t border-border flex items-center gap-2 text-sm text-green-700">
                    <CheckCircle className="w-4 h-4" />
                    Diagnostic effectue — consultez votre email pour le rapport
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-border rounded-2xl p-12 text-center">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <Calendar className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-foreground mb-2">Aucun rendez-vous</h3>
            <p className="text-muted-foreground text-sm mb-6">
              Prenez votre premier rendez-vous de diagnostic
            </p>
            <Link
              href="/reserver"
              className="bg-primary text-white text-sm font-semibold px-6 py-2.5 rounded-lg hover:bg-primary/90 transition-colors inline-block"
            >
              Prendre rendez-vous
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
