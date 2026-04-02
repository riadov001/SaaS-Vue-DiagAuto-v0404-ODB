import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { formatPrice, formatDateTime, getStatusLabel, getStatusColor } from "@/lib/utils";
import {
  Calendar,
  Users,
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardStats {
  totalAppointments: number;
  pendingAppointments: number;
  confirmedAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  revenueThisMonthCents: number;
  totalRevenueCents: number;
  totalCustomers: number;
  activeTechnicians: number;
}

interface Appointment {
  id: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: number;
  customerName: string;
  customerEmail: string;
  priceEuroCents: number;
  status: string;
  createdAt: string;
  scheduledAt?: string | null;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: () => api.get<DashboardStats>("/dashboard/stats"),
  });

  const { data: recent } = useQuery({
    queryKey: ["recent-appointments"],
    queryFn: () => api.get<{ data: Appointment[] }>("/dashboard/recent-appointments?limit=8"),
  });

  if (!user || !["admin", "superadmin"].includes(user.role)) {
    navigate("/connexion");
    return null;
  }

  const statCards = [
    {
      label: "Total rendez-vous",
      value: stats?.totalAppointments ?? 0,
      icon: Calendar,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "En attente",
      value: stats?.pendingAppointments ?? 0,
      icon: Clock,
      color: "text-yellow-600",
      bg: "bg-yellow-50",
    },
    {
      label: "Termines",
      value: stats?.completedAppointments ?? 0,
      icon: CheckCircle,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      label: "Clients",
      value: stats?.totalCustomers ?? 0,
      icon: Users,
      color: "text-purple-600",
      bg: "bg-purple-50",
    },
    {
      label: "CA ce mois",
      value: formatPrice(stats?.revenueThisMonthCents ?? 0),
      icon: TrendingUp,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "CA total",
      value: formatPrice(stats?.totalRevenueCents ?? 0),
      icon: TrendingUp,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
    },
  ];

  return (
    <AppLayout title="Tableau de bord">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground">
            Bonjour, {user.name}
          </h2>
          <p className="text-muted-foreground text-sm mt-1">
            Voici un apercu de l'activite DiagAuto
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {statCards.map(({ label, value, icon: Icon, color, bg }) => (
            <div
              key={label}
              className="bg-card border border-border rounded-xl p-4 flex flex-col gap-2"
            >
              <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", bg)}>
                <Icon className={cn("w-4 h-4", color)} />
              </div>
              <div className={cn("text-xl font-bold", color)}>
                {statsLoading ? (
                  <div className="h-7 w-12 bg-muted rounded animate-pulse" />
                ) : (
                  value
                )}
              </div>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>

        {/* Recent appointments */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h3 className="font-semibold">Derniers rendez-vous</h3>
            <Link href="/rendez-vous" className="text-sm text-primary hover:underline">
              Voir tout
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  {["Vehicule", "Client", "Date", "Montant", "Statut", ""].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recent?.data?.map((apt) => (
                  <tr key={apt.id} className="border-t border-border hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 text-sm font-medium">
                      {apt.vehicleYear} {apt.vehicleMake} {apt.vehicleModel}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <div>{apt.customerName}</div>
                      <div className="text-xs text-muted-foreground">{apt.customerEmail}</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {apt.scheduledAt
                        ? formatDateTime(apt.scheduledAt)
                        : formatDateTime(apt.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium">
                      {formatPrice(apt.priceEuroCents)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", getStatusColor(apt.status))}>
                        {getStatusLabel(apt.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/rendez-vous/${apt.id}`}
                        className="text-xs text-primary hover:underline"
                      >
                        Voir
                      </Link>
                    </td>
                  </tr>
                ))}
                {(!recent?.data || recent.data.length === 0) && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted-foreground">
                      Aucun rendez-vous pour le moment
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { href: "/rendez-vous", label: "Gerer les rendez-vous", icon: Calendar },
            { href: "/factures", label: "Voir les factures", icon: TrendingUp },
            ...(user.role === "superadmin"
              ? [
                  { href: "/utilisateurs", label: "Gerer les utilisateurs", icon: Users },
                  { href: "/configuration-obd", label: "Config. OBD", icon: Clock },
                ]
              : []),
          ].map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="bg-card border border-border rounded-xl p-4 flex flex-col gap-2 hover:bg-muted/30 transition-colors"
            >
              <Icon className="w-5 h-5 text-primary" />
              <span className="text-sm font-medium text-foreground">{label}</span>
            </Link>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
