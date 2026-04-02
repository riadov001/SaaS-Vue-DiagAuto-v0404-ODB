import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { formatPrice, formatDate } from "@/lib/utils";
import { Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Invoice {
  id: string;
  appointmentId: string;
  customerName: string;
  customerEmail: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: number;
  amountCents: number;
  issuedAt: string;
}

export default function InvoicesPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["invoices", page],
    queryFn: () =>
      api.get<{ data: Invoice[]; total: number }>(`/invoices?page=${page}&limit=20`),
  });

  if (!user || !["admin", "superadmin"].includes(user.role)) {
    navigate("/connexion");
    return null;
  }

  const handleDownloadPdf = async (invoiceId: string) => {
    try {
      const result = await api.get<{ html: string; invoice: Invoice }>(
        `/invoices/${invoiceId}/pdf`,
      );
      const w = window.open("", "_blank");
      if (w) {
        w.document.write(result.html);
        w.document.close();
        w.print();
      }
    } catch (err: any) {
      toast({ title: err.message, variant: "destructive" });
    }
  };

  return (
    <AppLayout title="Factures">
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          {data?.total ?? 0} factures au total
        </p>

        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                {["N° Facture", "Client", "Vehicule", "Montant", "Date", "Actions"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-t border-border">
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-muted rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : data?.data && data.data.length > 0 ? (
                data.data.map((inv) => (
                  <tr key={inv.id} className="border-t border-border hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 text-sm font-mono font-medium">
                      {inv.id.slice(0, 8).toUpperCase()}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <div className="font-medium">{inv.customerName}</div>
                      <div className="text-xs text-muted-foreground">{inv.customerEmail}</div>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {inv.vehicleYear} {inv.vehicleMake} {inv.vehicleModel}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-primary">
                      {formatPrice(inv.amountCents)}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {formatDate(inv.issuedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleDownloadPdf(inv.id)}
                        className="flex items-center gap-1 text-xs text-primary hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Imprimer
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">
                    Aucune facture
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {data && data.total > 20 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border">
              <span className="text-sm text-muted-foreground">
                {data.total} factures au total
              </span>
              <div className="flex gap-2">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 border border-border rounded text-sm disabled:opacity-50">
                  Precedent
                </button>
                <button onClick={() => setPage((p) => p + 1)} disabled={page * 20 >= data.total} className="px-3 py-1 border border-border rounded text-sm disabled:opacity-50">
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
