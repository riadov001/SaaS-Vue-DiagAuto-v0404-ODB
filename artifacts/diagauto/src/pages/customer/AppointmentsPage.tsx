import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { useGetMyAppointments } from "@workspace/api-client-react";
import {
  formatPrice,
  formatDateTime,
  getStatusLabel,
  getStatusColor,
  cn,
} from "@/lib/utils";
import { LogoLight } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Plus, Calendar, CheckCircle } from "lucide-react";
import { Link } from "wouter";

export default function CustomerAppointmentsPage() {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();

  const { data, isLoading } = useGetMyAppointments();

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
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-1/4 w-72 h-72 bg-[#CE1126]/6 rounded-full blur-[100px]" />
        <div className="absolute bottom-1/4 left-1/4 w-56 h-56 bg-[#F5A623]/5 rounded-full blur-[80px]" />
      </div>

      <header className="glass sticky top-0 z-10 border-b border-border/50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <LogoLight />
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="text-sm text-muted-foreground hidden sm:block">{user?.name}</span>
            <ThemeToggle />
            <button onClick={handleLogout} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Deconnexion
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8 relative z-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold">Mes rendez-vous</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Suivez l'historique de vos diagnostics
            </p>
          </div>
          <Link
            href="/reserver"
            className="flex items-center gap-2 btn-gradient text-sm px-5 py-2.5 rounded-xl"
          >
            <Plus className="w-4 h-4" />
            Nouveau rendez-vous
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="glass rounded-xl p-5 animate-pulse">
                <div className="h-4 bg-muted rounded w-48 mb-2" />
                <div className="h-3 bg-muted rounded w-32" />
              </div>
            ))}
          </div>
        ) : appointments.length > 0 ? (
          <div className="space-y-3">
            {appointments.map((apt) => (
              <div key={apt.id} className="glass rounded-xl p-5 hover:glow-red transition-all duration-300">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-bold">
                        {apt.vehicleYear} {apt.vehicleMake} {apt.vehicleModel}
                      </h3>
                      {apt.vehiclePlate && (
                        <span className="text-xs font-mono bg-muted/50 px-2 py-0.5 rounded-lg">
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
                      <span className="truncate">{apt.customerAddress}</span>
                    </div>
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end gap-2">
                    <span className={cn("text-xs px-2.5 py-1 rounded-full font-medium", getStatusColor(apt.status))}>
                      {getStatusLabel(apt.status)}
                    </span>
                    <span className="text-sm font-bold text-gradient">
                      {formatPrice(apt.priceEuroCents)}
                    </span>
                  </div>
                </div>
                {apt.status === "completed" && (
                  <div className="mt-3 pt-3 border-t border-border/50 flex items-center gap-2 text-sm text-green-500">
                    <CheckCircle className="w-4 h-4" />
                    Diagnostic effectue — consultez votre email pour le rapport
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="glass rounded-2xl p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#CE1126]/20 to-[#F5A623]/20 flex items-center justify-center mx-auto mb-4">
              <Calendar className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-bold mb-2">Aucun rendez-vous</h3>
            <p className="text-muted-foreground text-sm mb-6">
              Prenez votre premier rendez-vous de diagnostic
            </p>
            <Link
              href="/reserver"
              className="btn-gradient text-sm px-6 py-3 rounded-xl inline-block"
            >
              Prendre rendez-vous
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
