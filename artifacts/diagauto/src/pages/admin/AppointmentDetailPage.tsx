import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useLocation } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/lib/auth";
import {
  useGetAppointment,
  useUpdateAppointment,
  useUpdateInterventionSheet,
  analyzeObd,
  getGetAppointmentQueryKey,
} from "@workspace/api-client-react";
import type { ObdAnalysisResponse, UpdateAppointmentBodyStatus } from "@workspace/api-client-react";
import {
  formatPrice,
  formatDateTime,
  getStatusLabel,
  getStatusColor,
  cn,
} from "@/lib/utils";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AppointmentDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [obdCodes, setObdCodes] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<ObdAnalysisResponse | null>(null);

  const { data: appointment, isLoading } = useGetAppointment(id ?? "");

  const updateMutation = useUpdateAppointment({
    mutation: {
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: getGetAppointmentQueryKey(id ?? "") });
        toast({ title: "Mis a jour" });
      },
      onError: (err) => {
        toast({ title: err instanceof Error ? err.message : "Erreur", variant: "destructive" });
      },
    },
  });

  const sheetMutation = useUpdateInterventionSheet({
    mutation: {
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: getGetAppointmentQueryKey(id ?? "") });
      },
    },
  });

  const runAnalyzeObd = async () => {
    if (!obdCodes || !appointment) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzeObd({
        obdCodes,
        vehicleMake: appointment.vehicleMake,
        vehicleModel: appointment.vehicleModel,
        vehicleYear: appointment.vehicleYear,
      });
      setAiResult(result);
      if (appointment.interventionSheet?.id) {
        sheetMutation.mutate({
          id: appointment.interventionSheet.id,
          data: {
            obdCodes,
            technicianNotes: result.analysis,
            recommendations: result.recommendations?.join("\n"),
          },
        });
      }
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : "Erreur analyse", variant: "destructive" });
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (!user || !["admin", "superadmin", "technician"].includes(user.role)) {
    navigate("/connexion");
    return null;
  }

  if (isLoading) {
    return (
      <AppLayout title="Rendez-vous">
        <div className="flex items-center justify-center h-48">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  if (!appointment) {
    return (
      <AppLayout title="Rendez-vous">
        <div className="text-center py-12 text-muted-foreground">
          Rendez-vous introuvable
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Detail du rendez-vous">
      <div className="max-w-4xl space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/rendez-vous" className="text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h2 className="text-xl font-bold">
            {appointment.vehicleYear} {appointment.vehicleMake} {appointment.vehicleModel}
          </h2>
          <span className={cn("text-sm px-2.5 py-0.5 rounded-full font-medium", getStatusColor(appointment.status))}>
            {getStatusLabel(appointment.status)}
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-card border border-border rounded-xl p-5">
            <h3 className="font-semibold mb-3 text-sm uppercase tracking-wide text-muted-foreground">
              Informations
            </h3>
            <dl className="space-y-2">
              {[
                ["Vehicule", `${appointment.vehicleYear} ${appointment.vehicleMake} ${appointment.vehicleModel}`],
                ["Immatriculation", appointment.vehiclePlate || "—"],
                ["Date", appointment.scheduledAt ? formatDateTime(appointment.scheduledAt) : "A confirmer"],
                ["Adresse", appointment.customerAddress],
                ["Distance", appointment.distanceKm ? `${appointment.distanceKm} km` : "—"],
                ["Montant", formatPrice(appointment.priceEuroCents)],
                ["Cree le", formatDateTime(appointment.createdAt)],
              ].map(([label, value]) => (
                <div key={label as string} className="flex justify-between gap-4">
                  <dt className="text-sm text-muted-foreground flex-shrink-0">{label}</dt>
                  <dd className="text-sm font-medium text-right">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="bg-card border border-border rounded-xl p-5">
            <h3 className="font-semibold mb-3 text-sm uppercase tracking-wide text-muted-foreground">
              Client
            </h3>
            <dl className="space-y-2">
              {[
                ["Nom", appointment.customerName],
                ["Email", appointment.customerEmail],
                ["Telephone", appointment.customerPhone || "—"],
                ["Notes", appointment.notes || "—"],
              ].map(([label, value]) => (
                <div key={label as string} className="flex justify-between gap-4">
                  <dt className="text-sm text-muted-foreground flex-shrink-0">{label}</dt>
                  <dd className="text-sm font-medium text-right break-all">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="font-semibold mb-3 text-sm uppercase tracking-wide text-muted-foreground">
            Mise a jour du statut
          </h3>
          <div className="flex flex-wrap gap-2">
            {["pending", "confirmed", "in_progress", "completed", "cancelled"].map((s) => (
              <button
                key={s}
                onClick={() => updateMutation.mutate({ id: id ?? "", data: { status: s as UpdateAppointmentBodyStatus } })}
                disabled={appointment.status === s}
                className={cn(
                  "text-sm px-3 py-1.5 rounded-lg border transition-colors font-medium",
                  appointment.status === s
                    ? "bg-primary text-white border-primary"
                    : "border-border hover:bg-muted",
                )}
              >
                {getStatusLabel(s)}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="font-semibold mb-3 text-sm uppercase tracking-wide text-muted-foreground">
            Diagnostic OBD & Analyse IA
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1.5">Codes OBD detectes</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={obdCodes || appointment.interventionSheet?.obdCodes || ""}
                  onChange={(e) => setObdCodes(e.target.value)}
                  placeholder="P0300, P0420, ..."
                  className="flex-1 px-3 py-2 border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <button
                  onClick={runAnalyzeObd}
                  disabled={isAnalyzing || !obdCodes}
                  className="flex items-center gap-2 bg-primary text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
                >
                  {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Analyser
                </button>
              </div>
            </div>

            {(aiResult || appointment.interventionSheet?.aiAnalysis) && (
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
                <h4 className="font-semibold text-sm mb-2 text-primary">Analyse IA</h4>
                <p className="text-sm text-foreground whitespace-pre-line">
                  {aiResult?.analysis || appointment.interventionSheet?.aiAnalysis}
                </p>
                {aiResult?.severity && (
                  <div className="mt-2">
                    <span className="text-xs font-medium text-muted-foreground">Severite : </span>
                    <span className="text-xs font-semibold capitalize">{aiResult.severity}</span>
                  </div>
                )}
                {aiResult?.recommendations && aiResult.recommendations.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold text-muted-foreground mb-1">Recommandations :</p>
                    <ul className="list-disc pl-4 space-y-1">
                      {aiResult.recommendations.map((r, i) => (
                        <li key={i} className="text-xs text-foreground">{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {appointment.invoice && (
          <div className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">
                Facture
              </h3>
              <Link href="/factures" className="text-sm text-primary hover:underline">
                Voir les factures
              </Link>
            </div>
            <p className="text-sm mt-2">
              Facture {appointment.invoice.id.slice(0, 8).toUpperCase()} —{" "}
              {formatPrice(appointment.invoice.amountCents)}
            </p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
