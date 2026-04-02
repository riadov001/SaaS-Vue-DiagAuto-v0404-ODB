import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import {
  formatPrice,
  formatDateTime,
  getStatusLabel,
  getStatusColor,
  cn,
} from "@/lib/utils";
import { Search, Filter, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Appointment {
  id: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: number;
  vehiclePlate?: string | null;
  customerName: string;
  customerEmail: string;
  customerAddress: string;
  priceEuroCents: number;
  status: string;
  createdAt: string;
  scheduledAt?: string | null;
  technicianId?: string | null;
}

interface User {
  id: string;
  name: string;
  email: string;
}

export default function AppointmentsPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["appointments", statusFilter, page],
    queryFn: () => {
      const params = new URLSearchParams({ page: page.toString(), limit: "20" });
      if (statusFilter) params.set("status", statusFilter);
      return api.get<{ data: Appointment[]; total: number; page: number; limit: number }>(
        `/appointments?${params}`,
      );
    },
  });

  const { data: technicians } = useQuery({
    queryKey: ["technicians"],
    queryFn: () => api.get<{ data: User[] }>("/users/technicians"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      api.put(`/appointments/${id}`, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      toast({ title: "Mis a jour avec succes" });
    },
    onError: (err: any) => {
      toast({ title: err.message, variant: "destructive" });
    },
  });

  if (!user || !["admin", "superadmin"].includes(user.role)) {
    navigate("/connexion");
    return null;
  }

  const filtered = data?.data?.filter((a) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      a.customerName.toLowerCase().includes(s) ||
      a.customerEmail.toLowerCase().includes(s) ||
      a.vehicleMake.toLowerCase().includes(s) ||
      a.vehicleModel.toLowerCase().includes(s)
    );
  });

  return (
    <AppLayout title="Rendez-vous">
      <div className="space-y-4">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="search"
              placeholder="Rechercher par client, vehicule..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-input rounded-lg text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">Tous les statuts</option>
            <option value="pending">En attente</option>
            <option value="paid">Paye</option>
            <option value="confirmed">Confirme</option>
            <option value="in_progress">En cours</option>
            <option value="completed">Termine</option>
            <option value="cancelled">Annule</option>
          </select>
          <Link
            href="/reserver"
            className="flex items-center gap-2 bg-primary text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nouveau
          </Link>
        </div>

        {/* Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  {["Vehicule", "Client", "Adresse", "Date", "Montant", "Technicien", "Statut", "Actions"].map(
                    (h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-t border-border">
                      {Array.from({ length: 8 }).map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <div className="h-4 bg-muted rounded animate-pulse" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : filtered && filtered.length > 0 ? (
                  filtered.map((apt) => (
                    <tr
                      key={apt.id}
                      className="border-t border-border hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-3 text-sm font-medium whitespace-nowrap">
                        {apt.vehicleYear} {apt.vehicleMake} {apt.vehicleModel}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="font-medium">{apt.customerName}</div>
                        <div className="text-xs text-muted-foreground">{apt.customerEmail}</div>
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground max-w-32 truncate">
                        {apt.customerAddress}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                        {apt.scheduledAt ? formatDateTime(apt.scheduledAt) : "—"}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium whitespace-nowrap">
                        {formatPrice(apt.priceEuroCents)}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <select
                          value={apt.technicianId || ""}
                          onChange={(e) =>
                            updateMutation.mutate({
                              id: apt.id,
                              body: { technicianId: e.target.value || null },
                            })
                          }
                          className="text-xs border border-input rounded px-2 py-1 bg-background max-w-32"
                        >
                          <option value="">Non assigne</option>
                          {technicians?.data?.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={apt.status}
                          onChange={(e) =>
                            updateMutation.mutate({
                              id: apt.id,
                              body: { status: e.target.value },
                            })
                          }
                          className={cn(
                            "text-xs px-2 py-1 rounded-full font-medium border-0 cursor-pointer",
                            getStatusColor(apt.status),
                          )}
                        >
                          {["pending", "paid", "confirmed", "in_progress", "completed", "cancelled"].map(
                            (s) => (
                              <option key={s} value={s}>
                                {getStatusLabel(s)}
                              </option>
                            ),
                          )}
                        </select>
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
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-12 text-center text-sm text-muted-foreground"
                    >
                      Aucun rendez-vous trouve
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {data && data.total > 20 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border">
              <span className="text-sm text-muted-foreground">
                {data.total} rendez-vous au total
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1 border border-border rounded text-sm disabled:opacity-50"
                >
                  Precedent
                </button>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page * 20 >= data.total}
                  className="px-3 py-1 border border-border rounded text-sm disabled:opacity-50"
                >
                  Suivant
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
